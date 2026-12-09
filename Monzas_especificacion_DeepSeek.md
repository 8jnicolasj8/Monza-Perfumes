# Especificación técnica: Monza's Collection Fragrances

## 0. Instrucciones para el agente

Programá el sitio completo descripto acá: web pública + panel de administración, listo para Netlify y Supabase.

- Leé todo el documento antes de escribir código.
- Mirá las imágenes de `referencias/` (`mockup-desktop.png`, `mockup-mobile.png`). Mandan en composición y clima. **Este documento manda en textos, precios, datos y comportamiento.** Los mockups pueden tener textos mal escritos o inventados: no los copies.
- Si no podés ver imágenes, seguí la sección 3 y avisalo en el reporte.
- No inventes datos del negocio (nombres, teléfono, Instagram, acordes, ocasiones). Usá los placeholders indicados.
- Trabajá por fases (sección 12) y verificá cada una antes de seguir.
- Al terminar, entregá el reporte de la sección 14.

## 1. Negocio

- Marca: **Monza's Collection Fragrances** (Instagram `@monzas_collections`).
- Perfumes importados 100% originales, árabes y de diseñador. También **testers**.
- Junín y Germania (Buenos Aires, Argentina) + envíos.
- Atendido por dos hermanos, que administran todo desde el panel.
- Precios en ARS y USD. Pago: efectivo, transferencia, 3 cuotas sin interés.

## 2. Stack y estructura

- HTML, CSS y JavaScript vanilla con módulos ES. **Sin framework y sin paso de build.**
- `@supabase/supabase-js` v2 por CDN (ESM), con la versión mayor fijada.
- Supabase: base de datos, Auth y Storage. Hosting: Netlify.

```text
monzas-collection/
├── referencias/              # mockups, NO se publica
├── public/                   # único directorio publicado
│   ├── index.html
│   ├── admin/index.html
│   ├── css/  base.css  tienda.css  admin.css
│   ├── js/
│   │   ├── config.js         # SUPABASE_URL y SUPABASE_ANON_KEY
│   │   ├── supabase.js
│   │   ├── formato.js        # precios, cuotas, fechas
│   │   ├── tienda/  main.js  preloader.js  catalogo.js  ficha.js  carrito.js  whatsapp.js
│   │   └── admin/   main.js  auth.js  inicio.js  productos.js  ventas.js  cuotas.js  comparaciones.js  ajustes.js
│   └── assets/
│       ├── logo/  logo.png  monograma.png
│       └── placeholder-frasco.svg
├── supabase/  schema.sql  seed.sql
├── netlify.toml
└── README.md
```

El logo lo aporta el dueño del proyecto. **No lo redibujes.** Si falta el archivo, mostrá el texto "MC" y avisalo en el reporte.

`netlify.toml`: `publish = "public"`, sin comando de build, y cabeceras `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`. El panel lleva `<meta name="robots" content="noindex">`.

## 3. Diseño: "boutique de noche"

```css
:root {
  --fondo: #0A0A0A;
  --superficie: #121110;
  --oro-oscuro: #8C6239;
  --oro: #C9A063;
  --oro-claro: #F1D9A6;
  --marfil: #F2EDE3;
  --gris: #9C9488;
  --degradado-oro: linear-gradient(135deg, #8C6239, #C9A063 50%, #F1D9A6);
  --f-titulo: 'Cinzel', serif;
  --f-producto: 'Cormorant Garamond', serif;
  --f-ui: 'Jost', sans-serif;
}
```

- Google Fonts con `display=swap`.
- **Firma visual:** marco de doble línea dorada fina con un punto en cada esquina (clase reutilizable `.marco`). Va en hero, tarjetas en hover y carrito.
- Mucho aire, dorado con moderación. Prohibido: humo, partículas, cursor personalizado, parallax pesado.
- Mobile first. Probar en 360, 768 y 1280 px sin scroll horizontal.
- Respetar `prefers-reduced-motion`. Foco visible, áreas táctiles de 44 px, `alt` en imágenes.
- Animar solo `transform` y `opacity`.

## 4. Web pública (`index.html`)

### 4.1 Preloader
- Fondo negro, monograma centrado con latido suave (`scale` 1 → 1.06, 1,4 s, infinito) y halo dorado tenue.
- Está en el HTML con CSS inline, para verse antes de que cargue el JS.
- Se va con un fundido de 350 ms apenas llegan los productos. **Sin espera mínima artificial.** Tope: 2,5 s (si Supabase tarda, quedan esqueletos de tarjetas).
- Solo en la primera carga de la sesión (`sessionStorage` dentro de `try/catch`).

### 4.2 Secciones, en orden
1. **Header fijo:** logo, "Catálogo", "Testers", "Nosotros", selector `ARS | USD`, carrito con contador. En mobile, menú compacto.
2. **Hero:** "PERFUMES 100% ORIGINALES", "Árabes y de diseñador. Junín, Germania y envíos.", botón "VER CATÁLOGO", frasco destacado con halo.
3. **"ELEGÍ TU OCASIÓN":** cuatro portadas (Noche, Diario, Dulces, Frescos), cada una con un matiz de luz propio. Al tocar, filtran el catálogo y bajan hasta él.
4. **Catálogo** (4.3).
5. **"Si te gusta este / Amarás este":** pares desde la tabla `comparaciones`, dos frascos enfrentados con una línea dorada. Si no hay pares, la sección no se muestra.
6. **"¿QUÉ ES UN TESTER?":** comparación "Caja regular" / "Caja tester". Texto: "Mismo perfume, 100% original, caja simple y mejor precio."
7. **"QUIÉNES SOMOS":** texto desde Ajustes (por defecto "Somos dos hermanos apasionados por las fragancias.") y dos tarjetas con nombre e Instagram, también desde Ajustes. Sin datos cargados, mostrar el monograma y ocultar el enlace.
8. **Footer:** logo, "Junín · Germania · Envíos", Instagram de la marca, cuotas si están activas.

### 4.3 Catálogo
- Filtros combinables: ocasión (chips, fijos al hacer scroll), marca, solo testers, y búsqueda por nombre.
- Las marcas del filtro salen de los productos cargados.
- Un producto puede tener varias ocasiones.
- Grilla: 2 columnas en mobile, 4 en desktop.
- **Tarjeta:** foto (`loading="lazy"`, `object-fit: contain`), marca, nombre, ml (si existe), barra fina con los 3 acordes principales, precio, "3 x ...", sello `TESTER`, botón "Agregar".
- Hover (solo con `@media (hover: hover)`): se dibuja el marco, el frasco sube 4 px y cruza un brillo.
- Tocar la tarjeta abre la **ficha** (modal en desktop, panel inferior en mobile) con descripción y barras de todos los acordes, que se llenan al abrir. Se cierra con Escape, botón y fondo.
- `stock = 0`: etiqueta "Sin stock" y botón deshabilitado. `stock` vacío: disponible.
- Estados de cargando, error (con "Reintentar") y sin resultados.

### 4.4 Precios (`formato.js`)
- ARS = `precio_ars_fijo` si existe; si no, `Math.round(precio_usd * cotizacion)`. Formato `$69.660`.
- USD = `precio_usd`. Formato `es-AR`: `USD 45`, `USD 71,4`.
- Cuota mostrada = precio / `cuotas_cantidad`, redondeado (ARS sin decimales, USD con hasta 2). Solo si `cuotas_activas`.
- La moneda elegida se recuerda y actualiza catálogo, ficha y carrito con un fundido corto.

## 5. Carrito y WhatsApp

- Panel lateral en desktop, inferior en mobile, con estilo de comprobante.
- Sumar varios productos, cambiar cantidades, eliminar. No superar el stock cuando está definido.
- En `localStorage` guardar **solo** `{id, cantidad}`. Precios y stock se leen siempre de la base. Quitar productos que ya no existan o estén inactivos.
- Campos: nombre; entrega (Retiro en Junín / Retiro en Germania / Envío, y si es envío, localidad); pago (Efectivo / Transferencia / 3 cuotas, esta última solo si están activas).
- Validar antes de enviar. Enlace: `https://wa.me/<whatsapp>?text=<encodeURIComponent(mensaje)>`.
- Si no hay número cargado, deshabilitar el botón y mostrar "WhatsApp no configurado".

```text
Hola Monza's! Quiero hacer este pedido:

• 1 x Afnan 9PM: $69.660
• 1 x Lattafa Khamrah Qahwa: $75.901

Total: $145.561
Nombre: ...
Entrega: Retiro en Junín
Pago: 3 cuotas de $48.520
```

El mensaje usa la moneda elegida. Los testers llevan "(Tester)". Enviar el pedido **no** crea una venta ni toca el stock, y no vacía el carrito sin preguntar.

## 6. Panel de administración (`/admin`)

Misma identidad visual pero sobria y funcional. Usable desde el celular (las tablas pasan a tarjetas).

- **Login** con email y contraseña (Supabase Auth). Sin registro público. Si el usuario no está en `admins`, cerrar sesión y avisar. Botón de cerrar sesión.
- **Inicio:** cantidad y total de ventas del mes, cobrado en el mes, por cobrar, cuotas atrasadas y cuotas que vencen en 7 días. **ARS y USD siempre por separado, nunca sumados.**
  - Cobrado = ventas en efectivo, transferencia o tarjeta por fecha de venta + cuotas propias por fecha de pago. Excluir anuladas.
- **Productos:** crear, editar, activar/desactivar, buscar. Campos: marca, nombre, ml, precio USD, precio ARS fijo (opcional), stock (vacío = no se controla), tester, destacado (frasco del hero), ocasiones (casillas), acordes (nombre, color de una paleta, intensidad 1 a 100; máximo 6), descripción, foto.
  - Antes de subir la foto, redimensionar en el navegador a 1000 px de lado mayor y pasar a WebP. Subir al bucket `productos`.
  - No borrar productos: se desactivan.
- **Ventas:** formulario con fecha, cliente, teléfono (opcional), productos y cantidades, moneda, forma de pago (Efectivo, Transferencia, Tarjeta, Cuotas propias) y nota. Precio unitario precargado y editable.
  - Con **Cuotas propias:** cantidad de cuotas (por defecto la de Ajustes), fecha del primer vencimiento y opción "primera cuota ya pagada". Vencimientos mensuales. La última cuota absorbe la diferencia de redondeo.
  - Guardar **solo** con la función `registrar_venta` (transaccional). Anular **solo** con `anular_venta`, con confirmación.
  - Listado con filtros por mes, forma de pago y cliente.
  - **Tarjeta** no genera cuotas para seguir.
- **Cuotas:** agrupadas por venta: cliente, productos, "1 de 3 pagadas", saldo, próximo vencimiento. Filtros: Atrasadas, Pendientes, Saldadas. Botón **Registrar pago** (fecha, por defecto hoy) y opción de deshacer, ambos con confirmación. "Atrasada" = sin pagar y vencimiento anterior a hoy en `America/Argentina/Buenos_Aires`.
- **Comparaciones:** elegir "si te gusta" (texto libre) y "amarás" (producto del catálogo).
- **Ajustes:** cotización, WhatsApp (formato internacional sin `+`), cuotas activas y cantidad, texto de Quiénes Somos, nombre e Instagram de cada hermano.

Todo guardado muestra confirmación o un error entendible, y bloquea el botón mientras envía para no duplicar.

## 7. `supabase/schema.sql`

Copiar tal cual.

```sql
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
  hermano2_instagram text not null default ''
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
```

## 8. `supabase/seed.sql`

Catálogo real. Ocasiones, acordes, fotos y stock los cargan los dueños.

```sql
insert into public.ajustes (id, cotizacion) values (1, 1549);

insert into public.productos (marca, nombre, ml, precio_usd, precio_ars_fijo, es_tester) values
('Afnan','9PM Night Out',null,75,null,false),
('Afnan','9PM',null,45,null,false),
('Afnan','Supremacy Collector',null,75,null,false),
('Al Haramain','Aqua Dubai',null,66,null,false),
('Al Haramain','Dubai Night',null,71.4,null,false),
('Al Haramain','Amber Oud Gold Edition',120,66,null,false),
('Armaf','Club de Nuit Intense Man',105,45,null,false),
('Armaf','Club de Nuit Kit 3 piezas',null,64,null,false),
('Bharara','Bharara King',null,73.5,null,false),
('French Avenue','Liquid Brun',null,63,null,false),
('French Avenue','Liquid Limited',150,79,null,false),
('Giorgio Armani','Stronger With You Intensely',null,198,null,false),
('Jean Paul Gaultier','Le Beau Le Parfum',null,165,null,false),
('Jean Paul Gaultier','Le Male Elixir',null,148.5,null,true),
('Jean Paul Gaultier','Le Male Le Parfum',null,134,null,false),
('Jean Paul Gaultier','Scandal Le Parfum',null,140,null,false),
('Lattafa','Art of Universe',null,61.2,null,false),
('Lattafa','Asad Bourbon',null,46.5,null,false),
('Lattafa','Asad Elixir',null,49.4,null,false),
('Lattafa','Atlas',null,49,null,false),
('Lattafa','Fakhar Black',null,41,null,false),
('Lattafa','Honor and Glory',null,44,null,false),
('Lattafa','Khamrah Qahwa',null,49,null,false),
('Lattafa','The Kingdom',null,43.7,null,false),
('Maison Alhambra','Salvo Elixir',60,34,null,false),
('Paco Rabanne','Invictus Victory Elixir',null,149.6,null,false),
('Rasasi','Hawas Fire',null,47.5,null,false),
('Rasasi','Hawas for Him',null,40,null,false),
('Rasasi','Hawas Ice',null,48,null,false),
('Rasasi','Hawas Kobra',null,52,null,false),
('Rasasi','Hawas Verde',null,58.9,null,false),
('Riffs','Momento',null,59.2,82350,false);
```

Notas: los pesos calculados pueden diferir un poco del catálogo en PDF. **Riffs Momento** queda con precio fijo en ARS porque no coincide con la cotización del resto: hay que confirmarlo.

## 9. Configuración y seguridad

- `config.js` lleva la URL y la clave **anon/publishable**, que son públicas. **Nunca** la `service_role` ni una clave secreta.
- La protección real es RLS; ocultar botones no alcanza.
- Mostrar datos de la base con `textContent` o escapados, nunca con `innerHTML` sin escapar.
- Validar usuarios de Instagram antes de armar el enlace.

## 10. `README.md` (pasos para el dueño del proyecto)

1. Crear el proyecto en Supabase.
2. En SQL Editor, ejecutar `schema.sql` y después `seed.sql`.
3. En Authentication, **desactivar los registros nuevos** y crear los dos usuarios.
4. Habilitarlos como admin:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email in ('EMAIL1', 'EMAIL2');
   ```
5. Completar `public/js/config.js`.
6. Copiar el logo en `public/assets/logo/`.
7. Probar en local: `npx serve public`.
8. Subir a Netlify.
9. En `/admin` → Ajustes, cargar WhatsApp, cotización e Instagram.

## 11. SEO y rendimiento

`lang="es-AR"`, título y descripción, Open Graph, favicon con el monograma. Sin librerías de animación. Imágenes con dimensiones reservadas para evitar saltos.

## 12. Fases

1. Estructura, estilos base y `.marco`.
2. SQL y conexión.
3. Catálogo, filtros, moneda y ficha.
4. Carrito y WhatsApp.
5. Preloader y resto de las secciones.
6. Panel: login, productos, ajustes.
7. Panel: ventas, cuotas, inicio, comparaciones.
8. Pruebas.

## 13. Criterios de aceptación

- [ ] Sin sesión no se pueden leer `ventas`, `venta_items` ni `cuotas`, ni escribir en ninguna tabla.
- [ ] Un usuario autenticado que no es admin tampoco.
- [ ] Cambiar la cotización actualiza los precios en pesos y no modifica ventas ya registradas.
- [ ] Una venta de $100.000 en 3 cuotas genera 33.333,33 / 33.333,33 / 33.333,34.
- [ ] Vender descuenta stock; anular lo devuelve; vender sin stock falla sin guardar nada.
- [ ] El mensaje de WhatsApp llega con acentos y saltos de línea correctos.
- [ ] Los filtros combinados funcionan.
- [ ] Sin scroll horizontal a 360 px y sin errores en consola.

## 14. Reporte final

Entregá en Markdown: archivos creados; criterios cumplidos y **cuáles no pudiste probar**; desvíos de esta especificación y por qué; datos que faltan; errores conocidos.
