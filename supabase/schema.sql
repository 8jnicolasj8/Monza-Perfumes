create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create table public.ajustes (
  id int primary key default 1 check (id = 1),
  cotizacion numeric(12,2) not null check (cotizacion > 0),
  whatsapp text not null default '',
  cuotas_activas boolean not null default true,
  cuotas_cantidad int not null default 3 check (cuotas_cantidad between 2 and 24),
  texto_nosotros text not null default 'Somos dos hermanos apasionados por las fragancias.',
  hermano1_nombre text not null default '',
  hermano1_instagram text not null default '',
  hermano2_nombre text not null default '',
  hermano2_instagram text not null default '',
  -- Copia de la foto de perfil, atada al usuario de Instagram vigente.
  hermano1_foto_url text,
  hermano1_foto_usuario text,
  hermano2_foto_url text,
  hermano2_foto_usuario text
);

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  marca text not null,
  nombre text not null,
  ml int check (ml > 0),
  precio_usd numeric(10,2) not null check (precio_usd >= 0),
  precio_ars_fijo numeric(14,2) check (precio_ars_fijo >= 0),
  stock int check (stock >= 0),
  es_tester boolean not null default false,
  destacado boolean not null default false,
  activo boolean not null default true,
  ocasiones text[] not null default '{}'
    check (ocasiones <@ array['noche','diario','dulces','frescos']),
  acordes jsonb not null default '[]'::jsonb check (jsonb_typeof(acordes) = 'array'),
  descripcion text not null default '',
  imagen_url text,
  creado_en timestamptz not null default now()
);

create table public.comparaciones (
  id uuid primary key default gen_random_uuid(),
  si_te_gusta text not null,
  producto_id uuid not null references public.productos(id) on delete cascade,
  orden int not null default 0
);

create table public.ventas (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default (now() at time zone 'America/Argentina/Buenos_Aires')::date,
  cliente text not null,
  telefono text,
  moneda text not null check (moneda in ('ARS','USD')),
  cotizacion numeric(12,2) not null,
  forma_pago text not null check (forma_pago in ('efectivo','transferencia','tarjeta','cuotas_propias')),
  total numeric(14,2) not null default 0 check (total >= 0),
  nota text,
  anulada boolean not null default false,
  creado_en timestamptz not null default now()
);

create table public.venta_items (
  id uuid primary key default gen_random_uuid(),
  venta_id uuid not null references public.ventas(id) on delete cascade,
  producto_id uuid references public.productos(id),
  nombre text not null,
  cantidad int not null check (cantidad > 0),
  precio_unitario numeric(14,2) not null check (precio_unitario >= 0),
  descontado boolean not null default false
);

create table public.cuotas (
  id uuid primary key default gen_random_uuid(),
  venta_id uuid not null references public.ventas(id) on delete cascade,
  numero int not null,
  monto numeric(14,2) not null check (monto >= 0),
  vence date not null,
  pagada_el date,
  unique (venta_id, numero)
);

-- Registra venta, items, stock y cuotas en una sola transacción.
-- p_items: [{"producto_id": "...", "cantidad": 1, "precio_unitario": 69660}]
create or replace function public.registrar_venta(
  p_fecha date,
  p_cliente text,
  p_telefono text,
  p_moneda text,
  p_forma_pago text,
  p_nota text,
  p_items jsonb,
  p_cuotas int default null,
  p_primer_vencimiento date default null,
  p_primera_pagada boolean default false
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_id uuid;
  v_item jsonb;
  v_prod public.productos%rowtype;
  v_cant int;
  v_precio numeric(14,2);
  v_total numeric(14,2) := 0;
  v_cuota numeric(14,2);
  i int;
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  if coalesce(trim(p_cliente), '') = '' then raise exception 'Falta el cliente'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene productos';
  end if;

  insert into public.ventas (fecha, cliente, telefono, moneda, cotizacion, forma_pago, nota)
  select p_fecha, trim(p_cliente), p_telefono, p_moneda, a.cotizacion, p_forma_pago, p_nota
  from public.ajustes a where a.id = 1
  returning id into v_id;

  if v_id is null then raise exception 'Faltan los ajustes'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_cant := (v_item->>'cantidad')::int;
    v_precio := (v_item->>'precio_unitario')::numeric;

    select * into v_prod from public.productos
    where id = (v_item->>'producto_id')::uuid for update;
    if not found then raise exception 'Producto inexistente'; end if;

    if v_prod.stock is not null then
      if v_prod.stock < v_cant then
        raise exception 'Stock insuficiente: %', v_prod.nombre;
      end if;
      update public.productos set stock = stock - v_cant where id = v_prod.id;
    end if;

    insert into public.venta_items
      (venta_id, producto_id, nombre, cantidad, precio_unitario, descontado)
    values
      (v_id, v_prod.id, v_prod.marca || ' ' || v_prod.nombre, v_cant, v_precio,
       v_prod.stock is not null);

    v_total := v_total + v_precio * v_cant;
  end loop;

  update public.ventas set total = v_total where id = v_id;

  if p_forma_pago = 'cuotas_propias' then
    if p_cuotas is null or p_cuotas < 2 or p_primer_vencimiento is null then
      raise exception 'Faltan datos de las cuotas';
    end if;
    v_cuota := trunc(v_total / p_cuotas, 2);
    for i in 1..p_cuotas loop
      insert into public.cuotas (venta_id, numero, monto, vence, pagada_el)
      values (
        v_id,
        i,
        case when i = p_cuotas then v_total - v_cuota * (p_cuotas - 1) else v_cuota end,
        (p_primer_vencimiento + make_interval(months => i - 1))::date,
        case when i = 1 and p_primera_pagada then p_fecha end
      );
    end loop;
  end if;

  return v_id;
end $$;

create or replace function public.anular_venta(p_venta uuid)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;

  update public.ventas set anulada = true where id = p_venta and not anulada;
  if not found then raise exception 'La venta no existe o ya está anulada'; end if;

  update public.productos p set stock = p.stock + s.cant
  from (
    select producto_id, sum(cantidad)::int as cant
    from public.venta_items
    where venta_id = p_venta and descontado
    group by producto_id
  ) s
  where p.id = s.producto_id and p.stock is not null;
end $$;

-- Seguridad
alter table public.admins        enable row level security;
alter table public.ajustes       enable row level security;
alter table public.productos     enable row level security;
alter table public.comparaciones enable row level security;
alter table public.ventas        enable row level security;
alter table public.venta_items   enable row level security;
alter table public.cuotas        enable row level security;

create policy "ver mi admin" on public.admins for select to authenticated
  using (user_id = auth.uid());

create policy "ajustes publicos" on public.ajustes for select using (true);
create policy "ajustes admin" on public.ajustes for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create policy "productos publicos" on public.productos for select using (activo);
create policy "productos admin" on public.productos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create policy "comparaciones publicas" on public.comparaciones for select using (true);
create policy "comparaciones admin" on public.comparaciones for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create policy "ventas admin" on public.ventas for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
create policy "items admin" on public.venta_items for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
create policy "cuotas admin" on public.cuotas for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

grant select on public.ajustes, public.productos, public.comparaciones to anon;
grant select, insert, update, delete on
  public.ajustes, public.productos, public.comparaciones,
  public.ventas, public.venta_items, public.cuotas to authenticated;
grant select on public.admins to authenticated;

revoke execute on function public.registrar_venta from public, anon;
revoke execute on function public.anular_venta from public, anon;
grant execute on function public.registrar_venta to authenticated;
grant execute on function public.anular_venta to authenticated;

-- Fotos
insert into storage.buckets (id, name, public) values ('productos', 'productos', true)
on conflict (id) do nothing;

create policy "fotos admin ver" on storage.objects for select to authenticated
  using (bucket_id = 'productos' and public.es_admin());
create policy "fotos admin subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'productos' and public.es_admin());
create policy "fotos admin editar" on storage.objects for update to authenticated
  using (bucket_id = 'productos' and public.es_admin());
create policy "fotos admin borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'productos' and public.es_admin());

-- Avatares de los hermanos (Quiénes somos)
insert into storage.buckets (id, name, public) values ('avatares', 'avatares', true)
on conflict (id) do nothing;

create policy "avatares admin ver" on storage.objects for select to authenticated
  using (bucket_id = 'avatares' and public.es_admin());
create policy "avatares admin subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and public.es_admin());
create policy "avatares admin editar" on storage.objects for update to authenticated
  using (bucket_id = 'avatares' and public.es_admin());
create policy "avatares admin borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and public.es_admin());
