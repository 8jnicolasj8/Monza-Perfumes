// Carrito: guarda solo { id, cantidad }. Precios y stock salen de la base.
import { formatoPrecio, precioProducto } from '../formato.js';
import { armarEnlace, armarMensaje, numeroWhatsApp } from './whatsapp.js';

const CLAVE = 'monzas_carrito';
const PLACEHOLDER = 'assets/placeholder-frasco.svg';

function crear(tag, clase, texto) {
  const nodo = document.createElement(tag);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function leerGuardado() {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE) || '[]');
    if (!Array.isArray(crudo)) return [];
    return crudo
      .filter((item) => item && typeof item.id === 'string' && Number.isInteger(item.cantidad) && item.cantidad > 0)
      .map((item) => ({ id: item.id, cantidad: item.cantidad }));
  } catch (e) {
    return [];
  }
}

export function crearCarrito(app, opciones) {
  const panel = document.getElementById('carrito');
  const fondo = document.getElementById('carrito-fondo');
  const itemsCaja = document.getElementById('carrito-items');
  const totalCaja = document.getElementById('carrito-total');
  const contador = document.getElementById('contador-carrito');
  const form = document.getElementById('carrito-form');
  const errorCaja = document.getElementById('carrito-error');
  const campoLocalidad = document.getElementById('campo-localidad');
  const entradaLocalidad = document.getElementById('localidad');
  const entradaNombre = document.getElementById('nombre');
  const botonWhatsapp = document.getElementById('boton-whatsapp');
  const avisoWhatsapp = document.getElementById('whatsapp-no-config');
  const opcionCuotas = document.getElementById('opcion-cuotas');
  const textoCuotas = document.getElementById('texto-cuotas');
  const botonAbrir = document.getElementById('abrir-carrito');
  const botonCerrar = document.getElementById('cerrar-carrito');
  let items = leerGuardado();
  let abierto = false;
  let focoPrevio = null;

  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items.map((item) => ({ id: item.id, cantidad: item.cantidad }))));
    } catch (e) {
      /* almacenamiento bloqueado: seguimos en memoria */
    }
  }

  function mapaProductos() {
    return new Map(app.productos.map((producto) => [producto.id, producto]));
  }

  function calcular() {
    const mapa = mapaProductos();
    let total = 0;
    const lineas = [];
    for (const item of items) {
      const producto = mapa.get(item.id);
      if (!producto || producto.activo === false) continue;
      const unidad = precioProducto(producto, app.ajustes?.cotizacion || 1, app.moneda);
      total += unidad * item.cantidad;
      lineas.push({
        producto,
        cantidad: item.cantidad,
        precio: unidad * item.cantidad,
        etiqueta: `${producto.marca} ${producto.nombre}${producto.es_tester ? ' (Tester)' : ''}`
      });
    }
    return { total, lineas, mapa };
  }

  function actualizarCuotas() {
    const activas = Boolean(app.ajustes?.cuotas_activas) && Number(app.ajustes?.cuotas_cantidad) >= 2;
    opcionCuotas.hidden = !activas;
    if (!activas) {
      const elegido = form.querySelector('input[name="pago"][value="cuotas"]');
      if (elegido && elegido.checked) form.querySelector('input[name="pago"][value="efectivo"]').checked = true;
    } else {
      textoCuotas.textContent = `${Number(app.ajustes.cuotas_cantidad)} cuotas`;
    }
  }

  function actualizarContador() {
    const cantidad = items.reduce((suma, item) => suma + item.cantidad, 0);
    contador.textContent = String(cantidad);
    contador.hidden = cantidad === 0;
  }

  function dibujarItems() {
    itemsCaja.textContent = '';
    const { mapa } = calcular();
    if (!items.length) {
      itemsCaja.append(crear('p', 'carrito__vacio', 'Tu carrito está vacío.'));
      return;
    }
    items.forEach((item) => {
      const producto = mapa.get(item.id);
      if (!producto) return;

      const fila = crear('div', 'item-carrito');
      const foto = crear('img', 'item-carrito__foto');
      foto.src = producto.imagen_url || PLACEHOLDER;
      foto.alt = '';
      foto.width = 52;
      foto.height = 58;

      const info = crear('div', 'item-carrito__info');
      info.append(crear('p', 'item-carrito__marca', producto.marca));
      info.append(crear('p', 'item-carrito__nombre', producto.nombre));
      if (producto.es_tester) info.append(crear('span', 'item-carrito__tester', 'Tester'));
      const unidad = precioProducto(producto, app.ajustes?.cotizacion || 1, app.moneda);
      info.append(crear('p', 'item-carrito__precio', formatoPrecio(unidad * item.cantidad, app.moneda)));

      const acciones = crear('div', 'item-carrito__acciones');
      const cantidad = crear('div', 'cantidad');
      const menos = crear('button', null, '−');
      menos.type = 'button';
      menos.setAttribute('aria-label', `Quitar una unidad de ${producto.marca} ${producto.nombre}`);
      menos.addEventListener('click', () => cambiarCantidad(item.id, -1));
      const valor = crear('span', null, String(item.cantidad));
      valor.setAttribute('aria-live', 'polite');
      const mas = crear('button', null, '+');
      mas.type = 'button';
      mas.setAttribute('aria-label', `Agregar una unidad de ${producto.marca} ${producto.nombre}`);
      mas.disabled = producto.stock !== null && producto.stock !== undefined && item.cantidad >= producto.stock;
      mas.addEventListener('click', () => cambiarCantidad(item.id, 1));
      cantidad.append(menos, valor, mas);

      const quitar = crear('button', 'item-carrito__quitar', '✕');
      quitar.type = 'button';
      quitar.setAttribute('aria-label', `Eliminar ${producto.marca} ${producto.nombre}`);
      quitar.addEventListener('click', () => eliminar(item.id));

      acciones.append(cantidad, quitar);
      fila.append(foto, info, acciones);
      itemsCaja.append(fila);
    });
  }

  function actualizarTotales() {
    const { total } = calcular();
    totalCaja.textContent = formatoPrecio(total, app.moneda);
    const configurado = Boolean(numeroWhatsApp(app.ajustes));
    avisoWhatsapp.hidden = configurado;
    botonWhatsapp.disabled = !configurado || items.length === 0;
    actualizarContador();
  }

  function render() {
    items = items.filter((item) => {
      const producto = app.productos.find((p) => p.id === item.id);
      if (!producto || producto.activo === false) return false;
      if (producto.stock === 0) return false;
      if (producto.stock !== null && producto.stock !== undefined && item.cantidad > producto.stock) {
        item.cantidad = producto.stock;
      }
      return item.cantidad > 0;
    });
    guardar();
    actualizarCuotas();
    dibujarItems();
    actualizarTotales();
    if (abierto) {
      itemsCaja.classList.remove('fundido');
      void itemsCaja.offsetWidth;
      itemsCaja.classList.add('fundido');
    }
  }

  function agregar(producto) {
    if (!producto) return;
    if (producto.stock === 0) {
      opciones.avisar('No hay stock de este perfume.', true);
      return;
    }
    const existente = items.find((item) => item.id === producto.id);
    const actual = existente ? existente.cantidad : 0;
    if (producto.stock !== null && producto.stock !== undefined && actual >= producto.stock) {
      opciones.avisar('No hay más stock disponible.', true);
      return;
    }
    if (existente) {
      existente.cantidad += 1;
    } else {
      items.push({ id: producto.id, cantidad: 1 });
    }
    guardar();
    dibujarItems();
    actualizarTotales();
    opciones.avisar(`${producto.marca} ${producto.nombre} se agregó al carrito.`);
  }

  function cambiarCantidad(id, delta) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const producto = app.productos.find((p) => p.id === id);
    const nuevo = item.cantidad + delta;
    if (nuevo <= 0) {
      eliminar(id);
      return;
    }
    if (producto && producto.stock !== null && producto.stock !== undefined && nuevo > producto.stock) {
      opciones.avisar('No hay más stock disponible.', true);
      return;
    }
    item.cantidad = nuevo;
    guardar();
    dibujarItems();
    actualizarTotales();
  }

  function eliminar(id) {
    items = items.filter((item) => item.id !== id);
    guardar();
    dibujarItems();
    actualizarTotales();
  }

  function abrir() {
    if (abierto) return;
    focoPrevio = document.activeElement;
    abierto = true;
    render();
    fondo.hidden = false;
    panel.classList.add('carrito--abierto');
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('sin-scroll');
    requestAnimationFrame(() => fondo.classList.add('visible'));
    botonCerrar.focus({ preventScroll: true });
  }

  function cerrar() {
    if (!abierto) return;
    abierto = false;
    panel.classList.remove('carrito--abierto');
    panel.setAttribute('aria-hidden', 'true');
    fondo.classList.remove('visible');
    document.body.classList.remove('sin-scroll');
    window.setTimeout(() => {
      if (!abierto) fondo.hidden = true;
    }, 260);
    if (focoPrevio && typeof focoPrevio.focus === 'function') focoPrevio.focus({ preventScroll: true });
  }

  botonAbrir.addEventListener('click', abrir);
  botonCerrar.addEventListener('click', cerrar);
  fondo.addEventListener('click', cerrar);
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && abierto) cerrar();
  });

  form.addEventListener('change', (evento) => {
    if (evento.target.name === 'entrega') {
      const esEnvio = form.querySelector('input[name="entrega"]:checked')?.value === 'envio';
      campoLocalidad.hidden = !esEnvio;
      if (esEnvio) entradaLocalidad.focus({ preventScroll: true });
    }
    errorCaja.textContent = '';
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    errorCaja.textContent = '';

    if (!items.length) {
      errorCaja.textContent = 'Agregá al menos un perfume.';
      return;
    }
    const { lineas, total } = calcular();
    if (!lineas.length) {
      errorCaja.textContent = 'Los productos del carrito ya no están disponibles.';
      render();
      return;
    }
    const nombre = entradaNombre.value.trim();
    if (!nombre) {
      errorCaja.textContent = 'Escribí tu nombre.';
      entradaNombre.focus();
      return;
    }
    const entrega = form.querySelector('input[name="entrega"]:checked')?.value || '';
    if (!entrega) {
      errorCaja.textContent = 'Elegí la entrega.';
      return;
    }
    const localidad = entradaLocalidad.value.trim();
    if (entrega === 'envio' && !localidad) {
      errorCaja.textContent = 'Indicá la localidad del envío.';
      entradaLocalidad.focus();
      return;
    }
    const pago = form.querySelector('input[name="pago"]:checked')?.value || '';
    if (pago === 'cuotas' && !(app.ajustes?.cuotas_activas && Number(app.ajustes?.cuotas_cantidad) >= 2)) {
      errorCaja.textContent = 'Las cuotas no están disponibles.';
      return;
    }
    if (!pago) {
      errorCaja.textContent = 'Elegí la forma de pago.';
      return;
    }
    const numero = numeroWhatsApp(app.ajustes);
    if (!numero) {
      errorCaja.textContent = 'WhatsApp no configurado.';
      return;
    }

    const mensaje = armarMensaje({
      lineas,
      total,
      moneda: app.moneda,
      nombre,
      entrega,
      localidad,
      pago,
      cuotasCantidad: app.ajustes?.cuotas_cantidad
    });
    window.open(armarEnlace(numero, mensaje), '_blank', 'noopener');
  });

  app.suscribir(() => {
    actualizarCuotas();
    dibujarItems();
    actualizarTotales();
  });

  return { abrir, cerrar, agregar, render };
}
