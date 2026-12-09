// Catálogo: filtros combinables y tarjetas.
import { formatoPrecio, precioProducto, valorCuota } from '../formato.js';

const PLACEHOLDER = 'assets/placeholder-frasco.svg';
const COLORES_DEFECTO = ['#C9A063', '#8C6239', '#6A7F9C'];

function crear(tag, clase, texto) {
  const nodo = document.createElement(tag);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

export function crearCatalogo(app, opciones) {
  const grilla = document.getElementById('grilla');
  const resumen = document.getElementById('catalogo-resumen');
  const chips = document.getElementById('chips-ocasion');
  const selectorMarca = document.getElementById('filtro-marca');
  const botonTester = document.getElementById('filtro-tester');
  const entradaBusqueda = document.getElementById('filtro-busqueda');
  const seccion = document.getElementById('catalogo');

  const estado = { ocasion: '', marca: '', soloTesters: false, busqueda: '' };
  let productos = [];
  let cargando = true;
  let error = null;
  let marcasCargadas = [];

  function precio(producto) {
    return precioProducto(producto, app.ajustes?.cotizacion || 1, app.moneda);
  }

  function cuotasActivas() {
    return Boolean(app.ajustes?.cuotas_activas) && Number(app.ajustes?.cuotas_cantidad) >= 2;
  }

  function filtrados() {
    const texto = estado.busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (estado.ocasion && !(p.ocasiones || []).includes(estado.ocasion)) return false;
      if (estado.marca && p.marca !== estado.marca) return false;
      if (estado.soloTesters && !p.es_tester) return false;
      if (texto && !`${p.marca} ${p.nombre}`.toLowerCase().includes(texto)) return false;
      return true;
    });
  }

  function tarjeta(producto) {
    const sinStock = producto.stock === 0;
    const nodo = crear('article', 'tarjeta');
    nodo.tabIndex = 0;
    nodo.setAttribute('role', 'button');
    nodo.setAttribute('aria-label', `Ver ${producto.marca} ${producto.nombre}`);

    const foto = crear('div', 'tarjeta__foto');
    const img = crear('img');
    img.src = producto.imagen_url || PLACEHOLDER;
    img.alt = `Frasco ${producto.marca} ${producto.nombre}`;
    img.loading = 'lazy';
    img.width = 300;
    img.height = 300;
    foto.append(img);

    if (producto.es_tester) foto.append(crear('span', 'tarjeta__sello', 'Tester'));
    if (sinStock) foto.append(crear('span', 'tarjeta__sin-stock', 'Sin stock'));

    const info = crear('div', 'tarjeta__info');
    info.append(crear('p', 'tarjeta__marca', producto.marca));
    info.append(crear('h3', 'tarjeta__nombre', producto.nombre));
    if (producto.ml) info.append(crear('p', 'tarjeta__ml', `${producto.ml} ml`));

    const acordes = Array.isArray(producto.acordes) ? producto.acordes : [];
    const barras = crear('div', 'tarjeta__acordes');
    barras.setAttribute('aria-hidden', 'true');
    const principales = [...acordes]
      .sort((a, b) => (Number(b?.intensidad) || 0) - (Number(a?.intensidad) || 0))
      .slice(0, 3);
    if (principales.length) {
      principales.forEach((a, i) => {
        const barra = crear('i');
        barra.style.background = a?.color || COLORES_DEFECTO[i % COLORES_DEFECTO.length];
        barras.append(barra);
      });
    } else {
      for (let i = 0; i < 3; i += 1) {
        const barra = crear('i');
        barra.style.background = COLORES_DEFECTO[i];
        barra.style.opacity = '.55';
        barras.append(barra);
      }
    }
    info.append(barras);

    const monto = precio(producto);
    info.append(crear('p', 'tarjeta__precio', formatoPrecio(monto, app.moneda)));
    if (cuotasActivas()) {
      const cantidad = Number(app.ajustes.cuotas_cantidad);
      info.append(
        crear(
          'p',
          'tarjeta__cuotas',
          `${cantidad} x ${formatoPrecio(valorCuota(monto, cantidad, app.moneda), app.moneda)}`
        )
      );
    }

    const agregar = crear('button', 'btn tarjeta__agregar', 'Agregar');
    agregar.type = 'button';
    agregar.disabled = sinStock;
    agregar.setAttribute('aria-label', `Agregar ${producto.marca} ${producto.nombre} al carrito`);
    agregar.addEventListener('click', (evento) => {
      evento.stopPropagation();
      opciones.alAgregar(producto);
    });
    info.append(agregar);

    nodo.append(foto, info);
    nodo.addEventListener('click', () => opciones.alAbrir(producto));
    nodo.addEventListener('keydown', (evento) => {
      if (evento.target !== nodo) return;
      if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        opciones.alAbrir(producto);
      }
    });
    return nodo;
  }

  function estadoVacio(titulo, texto, botonTexto, alTocar) {
    const caja = crear('div', 'catalogo__estado');
    caja.append(crear('strong', null, titulo));
    if (texto) caja.append(crear('p', null, texto));
    if (botonTexto) {
      const boton = crear('button', 'btn btn--chico', botonTexto);
      boton.type = 'button';
      boton.addEventListener('click', alTocar);
      caja.append(boton);
    }
    return caja;
  }

  function render() {
    grilla.textContent = '';
    grilla.setAttribute('aria-busy', cargando ? 'true' : 'false');

    if (cargando) {
      for (let i = 0; i < 8; i += 1) grilla.append(crear('div', 'esqueleto'));
      resumen.textContent = 'Cargando catálogo…';
      return;
    }
    if (error) {
      grilla.append(
        estadoVacio('No pudimos cargar el catálogo.', 'Revisá tu conexión y volvé a intentar.', 'Reintentar', () => {
          opciones.alReintentar();
        })
      );
      resumen.textContent = '';
      return;
    }

    const lista = filtrados();
    if (!lista.length) {
      grilla.append(
        estadoVacio('No encontramos perfumes con esos filtros.', 'Probá con otra búsqueda.', 'Ver todos', limpiarFiltros)
      );
      resumen.textContent = '';
      return;
    }
    lista.forEach((producto) => grilla.append(tarjeta(producto)));
    resumen.textContent = `${lista.length} ${lista.length === 1 ? 'perfume' : 'perfumes'}`;
    grilla.classList.remove('fundido');
    void grilla.offsetWidth;
    grilla.classList.add('fundido');
  }

  function cargarMarcas() {
    const marcas = [...new Set(productos.map((p) => p.marca))].sort((a, b) => a.localeCompare(b, 'es'));
    if (marcas.join('|') === marcasCargadas.join('|')) return;
    marcasCargadas = marcas;
    selectorMarca.textContent = '';
    const todas = crear('option', null, 'Todas las marcas');
    todas.value = '';
    selectorMarca.append(todas);
    marcas.forEach((marca) => {
      const opcion = crear('option', null, marca);
      opcion.value = marca;
      selectorMarca.append(opcion);
    });
  }

  function sincronizarChips() {
    chips.querySelectorAll('[data-ocasion]').forEach((chip) => {
      const activo = chip.dataset.ocasion === estado.ocasion;
      chip.classList.toggle('chip--activo', activo);
      chip.setAttribute('aria-pressed', String(activo));
    });
  }

  function limpiarFiltros() {
    estado.ocasion = '';
    estado.marca = '';
    estado.soloTesters = false;
    estado.busqueda = '';
    selectorMarca.value = '';
    entradaBusqueda.value = '';
    botonTester.setAttribute('aria-pressed', 'false');
    sincronizarChips();
    render();
  }

  function fijarOcasion(id) {
    estado.ocasion = id || '';
    sincronizarChips();
    render();
  }

  chips.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-ocasion]');
    if (!boton) return;
    fijarOcasion(boton.dataset.ocasion);
  });

  selectorMarca.addEventListener('change', () => {
    estado.marca = selectorMarca.value;
    render();
  });

  botonTester.addEventListener('click', () => {
    estado.soloTesters = !estado.soloTesters;
    botonTester.setAttribute('aria-pressed', String(estado.soloTesters));
    render();
  });

  let temporizadorBusqueda = null;
  entradaBusqueda.addEventListener('input', () => {
    window.clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = window.setTimeout(() => {
      estado.busqueda = entradaBusqueda.value;
      render();
    }, 160);
  });

  app.suscribir(() => {
    if (cargando) return;
    render();
  });

  return {
    renderEsqueletos() {
      cargando = true;
      render();
    },
    fijarProductos(lista) {
      productos = lista;
      cargando = false;
      error = null;
      cargarMarcas();
      render();
    },
    mostrarError() {
      cargando = false;
      error = true;
      render();
    },
    irAOcasion(id) {
      fijarOcasion(id);
      if (seccion) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    mostrarTesters() {
      estado.soloTesters = true;
      estado.ocasion = '';
      botonTester.setAttribute('aria-pressed', 'true');
      sincronizarChips();
      render();
      if (seccion) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
}
