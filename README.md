# Monza's Collection Fragrances

Sitio público y panel de administración para la tienda de perfumes.
HTML, CSS y JavaScript sin framework ni paso de build. Datos, auth y fotos en Supabase. Hosting en Netlify.

## Estructura

```
public/            único directorio publicado
  index.html       web pública
  admin/           panel (noindex)
  css/             base, tienda, admin
  js/              config, supabase, formato, tienda/, admin/
  assets/          logo, monograma, fotos de ocasiones y placeholder
supabase/          schema.sql y seed.sql
netlify.toml
```

## Puesta en marcha

1. Crear el proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor**, ejecutar `supabase/schema.sql` y después `supabase/seed.sql`.
3. En **Authentication**, desactivar los registros nuevos y crear los dos usuarios.
4. Habilitarlos como admin (reemplazar los emails):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email in ('EMAIL1', 'EMAIL2');
   ```
5. Completar `public/js/config.js` con la URL y la clave **anon/publishable** del proyecto
   (Project Settings → API). Nunca usar la clave `service_role`.
6. El logo ya está en `public/assets/logo/` (`logo.png` y `monograma.png`).
7. Probar en local: `npx serve public` y abrir `http://localhost:3000`. No abras `public/index.html` con doble clic (file://): el navegador bloquea los módulos ES y el catálogo no carga.
8. Subir a Netlify (publicar la carpeta `public`, sin comando de build; `netlify.toml` ya lo define).
9. Entrar a `/admin` → **Ajustes** y cargar WhatsApp, cotización, cuotas e Instagram.
10. En **Productos**, completar ocasiones, acordes, descripciones, fotos y stock del catálogo.

## Notas

- Los precios en pesos se calculan con la cotización de Ajustes. `precio_ars_fijo` gana si está cargado.
- Las ventas se guardan solo con la función `registrar_venta`; la anulación, con `anular_venta`.
- El stock se descuenta al vender y se devuelve al anular. Si un producto no tiene stock cargado, no se controla.
- El carrito guarda solo `{id, cantidad}` en `localStorage`. Los precios y el stock siempre vienen de la base.
- Enviar el pedido por WhatsApp no crea una venta ni descuenta stock.
- Las fotos se redimensionan a 1000 px de lado mayor y se suben en WebP al bucket `productos`.
- Para publicar un cambio de `schema.sql`, ejecutarlo de nuevo en el SQL Editor del proyecto.
