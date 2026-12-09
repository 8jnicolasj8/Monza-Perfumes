// Ficha de producto: modal en desktop, panel inferior en mobile.
import { formatoPrecio, precioProducto, valorCuota } from '../formato.js';

const PLACEHOLDER = 'assets/placeholder-frasco.svg';
const COLORES_DEFECTO = ['#C9A063', '#8C6239', '#6A7F9C'];

function crear(tag, clase, texto) {
  const nodo = document.createElement(tag);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

export function crearFicha(app) {
  const dialogo = document.getElementById('ficha');
  const cuerpo = document.getElementById('ficha-cuerpo');
  let actual = null;

  function render(producto) {
    cuerpo.textContent = '';

    const cerrar = crear('button', 'ficha__cerrar', '×');
    cerrar.type = 'button';
    cerrar.setAttribute('aria-label', 'Cerrar ficha');
    cerrar.addEventListener('click', () => dialogo.close());

    const grilla = crear('div', 'ficha__grilla');

    const foto = crear('div', 'ficha__foto');
    const img = crear('img');
    img.src = producto.imagen_url || PLACEHOLDER;
    img.alt = `Frasco ${producto.marca} ${producto.nombre}`;
    img.width = 300;
    img.height = 300;
    foto.append(img);

    const info = crear('div', 'ficha__info');
    info.append(crear('p', 'ficha__marca', producto.marca));
    const titulo = crear('h2', 'ficha__nombre', producto.nombre);
    titulo.id = 'ficha-titulo';
    info.append(titulo);
    if (producto.ml) info.append(crear('p', 'ficha__ml', `${producto.ml} ml`));
    if (producto.es_tester) info.append(crear('span', 'ficha__sello', 'Tester'));

    const monto = precioProducto(producto, app.ajustes?.cotizacion || 1, app.moneda);
    info.append(crear('p', 'ficha__precio', formatoPrecio(monto, app.moneda)));
    if (app.ajustes?.cuotas_activas && Number(app.ajustes?.cuotas_cantidad) >= 2) {
      const cantidad = Number(app.ajustes.cuotas_cantidad);
      info.append(
        crear(
          'p',
          'ficha__cuotas',
          `${cantidad} x ${formatoPrecio(valorCuota(monto, cantidad, app.moneda), app.moneda)} sin interés`
        )
      );
    }
    if (producto.descripcion) info.append(crear('p', 'ficha__desc', producto.descripcion));

    const acordes = Array.isArray(producto.acordes) ? producto.acordes : [];
    if (acordes.length) {
      const lista = crear('ul', 'acordes');
      lista.append(crear('li', 'acordes__titulo', 'Acordes'));
      [...acordes]
        .sort((a, b) => (Number(b?.intensidad) || 0) - (Number(a?.intensidad) || 0))
        .forEach((acorde, i) => {
          const fila = crear('li', 'acorde');
          fila.append(crear('span', 'acorde__nombre', acorde?.nombre || '—'));
          const barra = crear('span', 'acorde__barra');
          const relleno = crear('i');
          const intensidad = Math.min(100, Math.max(1, Number(acorde?.intensidad) || 50)) / 100;
          relleno.style.setProperty('--intensidad', String(intensidad));
          relleno.style.setProperty('--color-acorde', acorde?.color || COLORES_DEFECTO[i % COLORES_DEFECTO.length]);
          barra.append(relleno);
          fila.append(barra);
          lista.append(fila);
        });
      info.append(lista);
    }

    const acciones = crear('div', 'ficha__acciones');
    const agregar = crear('button', 'btn btn--lleno', producto.stock === 0 ? 'Sin stock' : 'Agregar al carrito');
    agregar.type = 'button';
    agregar.disabled = producto.stock === 0;
    agregar.addEventListener('click', () => {
      app.agregarAlCarrito(producto);
    });
    acciones.append(agregar);
    info.append(acciones);

    grilla.append(foto, info);
    cuerpo.append(cerrar, grilla);
  }

  function abrir(producto) {
    actual = producto;
    render(producto);
    if (typeof dialogo.showModal === 'function') {
      dialogo.showModal();
    } else {
      dialogo.setAttribute('open', '');
    }
    requestAnimationFrame(() => dialogo.classList.add('abierta'));
    const cerrar = cuerpo.querySelector('.ficha__cerrar');
    if (cerrar) cerrar.focus({ preventScroll: true });
  }

  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
  dialogo.addEventListener('close', () => {
    dialogo.classList.remove('abierta');
    actual = null;
  });

  app.suscribir(() => {
    if (dialogo.open && actual) {
      render(actual);
      dialogo.classList.add('abierta');
    }
  });

  return { abrir };
}
