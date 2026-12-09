# Tarea: PDF "Guía de uso" para los dueños de Monza's Collection

## Instrucciones para el agente

Creá `guia/Guia_Monzas.pdf` (fuente en `guia/guia.html`, exportada a PDF con Playwright, A4, con fondos impresos). Todo queda fuera de `public/`: no se publica.

- **Lectores:** dos hermanos que no programan. Español rioplatense, frases cortas, sin términos técnicos (no digas Supabase, RLS ni base de datos).
- **Estilo:** los colores, tipografías, logo y marco doble de la web. Portada negra. Páginas interiores con fondo marfil `#F2EDE3`, texto oscuro y detalles dorados, para que se lea bien e imprima sin gastar tinta.
- **Capturas:** tomalas de la web y el panel reales de este proyecto, en tamaño celular (390 px de ancho). Usá datos de ejemplo evidentes ("Cliente de Ejemplo"). Nunca muestres claves, contraseñas ni datos de clientes reales. No modifiques ventas ni productos reales para sacarlas.
- **Fidelidad:** el texto de abajo describe lo que se pidió programar. Verificá cada paso contra el código. Si un botón se llama distinto, usá el nombre real. Si algo no existe o no funciona, no lo incluyas y avisame.
- Numerá los pasos y marcá en las capturas dónde tocar. Ningún paso o captura debe quedar cortado entre páginas.
- Al terminar, convertí cada página a imagen, revisalas una por una y corregí cortes, superposiciones o textos ilegibles.

## Contenido

### Portada
Logo, "Guía de uso", "Tu tienda y tu panel".

### 1. Cómo compra un cliente
Elige una ocasión o usa los filtros, cambia entre pesos y dólares, abre un perfume, lo agrega al carrito, completa nombre, entrega y pago, y toca "Pedir por WhatsApp". El pedido les llega como mensaje.
**Importante:** un pedido por WhatsApp todavía no es una venta. No descuenta stock hasta que la anoten.

### 2. Entrar al panel
Dirección de la web terminada en `/admin`, con su email y contraseña. En un celular se puede guardar como acceso directo. Cerrar sesión si usan un equipo ajeno.

### 3. Primera configuración
En Ajustes: cotización del dólar, número de WhatsApp (con código de país, sin "+" ni espacios), cuotas, texto de Quiénes Somos e Instagram de cada uno.

### 4. Productos
- Cargar o editar: marca, nombre, ml, precio en dólares, stock, ocasiones, acordes, tester y foto.
- El precio en pesos se calcula solo. "Precio fijo en pesos" solo si quieren un valor distinto: ese no cambia con el dólar.
- Stock vacío: no se controla. Stock 0: aparece "Sin stock".
- Para sacar un perfume de la web se desactiva, no se borra.
- "Destacado": el frasco que aparece en la portada.

### 5. Cambiar el dólar
Ajustes → cotización → guardar. Cambia los precios en pesos de la web. Las ventas ya anotadas no cambian.

### 6. Anotar una venta
Fecha, cliente, productos, moneda, forma de pago y guardar. El stock se descuenta solo.
- **Tarjeta:** no se siguen cuotas acá.
- **Cuotas propias:** cuando les pagan a ustedes en partes. Elegir cantidad, primer vencimiento y si la primera ya está paga.
- Si se equivocaron: anular la venta (el stock vuelve) y cargarla de nuevo.

### 7. Cobrar una cuota
Cuotas → buscar al cliente → "Registrar pago" → confirmar. Revisar "Atrasadas". Si fue un error, deshacer.

### 8. Inicio y comparaciones
Qué significa cada número de Inicio (pesos y dólares van separados). Cómo armar un "Si te gusta este / Amarás este".

### 9. Fotos que resaltan
- **Luz:** al lado de una ventana, de día, con luz suave y de costado. Sin sol directo y sin flash. Un cartón blanco del otro lado aclara la sombra.
- **Fondo:** liso y claro para después quitarlo con una app y guardar como PNG transparente (queda mejor en la web). Si no, cartulina o tela negra mate.
- **Frasco:** limpio, sin huellas, de frente y con la etiqueta derecha.
- **Celular:** lente limpio, a la altura del frasco, usar zoom 2x en vez de acercarse, tocar el frasco para enfocar y bajar un poco el brillo si se quema.
- **Igualdad:** misma distancia, mismo lugar y mismo horario para todas. Vertical, frasco centrado, ocupando cerca del 80% del alto.
- **Testers:** fotografiar el frasco igual que los demás.
- Incluí un esquema simple (visto desde arriba) de ventana, frasco, cartón y celular, y dos ejemplos dibujados "así sí / así no".
- Antes de fotografiar todo: probar con un perfume, subirlo y mirarlo en la web.

### 10. Rutina corta
- Cada venta: anotarla en el momento.
- Cada semana: revisar cuotas atrasadas y stock.
- Cuando cambia el dólar: actualizar la cotización.

### Contratapa
"¿Algo no funciona?" Sacar captura y avisar a quien armó la página: ______.
