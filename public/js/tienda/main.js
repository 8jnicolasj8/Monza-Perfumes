// Entrada de la web pública: carga de datos, secciones y moneda.
import { supabase, configurado } from '../supabase.js';
import { formatoPrecio, precioProducto, validarInstagram } from '../formato.js';
import { iniciarPreloader, ocultarPreloader } from './preloader.js';
import { crearCatalogo } from './catalogo.js';
import { crearFicha } from './ficha.js';
import { crearCarrito } from './carrito.js';

const CLAVE_MONEDA = 'monzas_moneda';
const INSTAGRAM_MARCA = 'monzas_collections';
const MONOGRAMA_HERMANO = 'assets/logo/monograma.png';

const app = {
  productos: [],
  ajustes: null,
  comparaciones: [],
  moneda: 'ARS',
  oyentes: new Set(),
  suscribir(fn) {
    this.oyentes.add(fn);
  },
  notificar() {
    this.oyentes.forEach((fn) => fn());
  },
  agregarAlCarrito(producto) {
    carrito.agregar(producto);
  }
};

let catalogo;
let ficha;
let carrito;

const toast = document.getElementById('toast');
let temporizadorToast = null;
function avisar(mensaje, esError = false) {
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.toggle('error', Boolean(esError));
  toast.classList.add('visible');
  window.clearTimeout(temporizadorToast);
  temporizadorToast = window.setTimeout(() => toast.classList.remove('visible'), 3200);
}

function leerMoneda() {
  try {
    const guardada = localStorage.getItem(CLAVE_MONEDA);
    if (guardada === 'ARS' || guardada === 'USD') return guardada;
  } catch (e) {
    /* sin almacenamiento */
  }
  return 'ARS';
}

function guardarMoneda(moneda) {
  try {
    localStorage.setItem(CLAVE_MONEDA, moneda);
  } catch (e) {
    /* sin almacenamiento */
  }
}

function sincronizarBotonesMoneda() {
  document.querySelectorAll('[data-moneda]').forEach((boton) => {
    boton.setAttribute('aria-pressed', String(boton.dataset.moneda === app.moneda));
  });
}

function cambiarMoneda(moneda) {
  if (moneda !== 'ARS' && moneda !== 'USD') return;
  if (moneda === app.moneda) return;
  app.moneda = moneda;
  guardarMoneda(moneda);
  sincronizarBotonesMoneda();
  app.notificar();
  const total = document.getElementById('carrito-total');
  if (total) {
    total.classList.remove('fundido');
    void total.offsetWidth;
    total.classList.add('fundido');
  }
}

function renderHero() {
  const imagen = document.getElementById('hero-imagen');
  if (!imagen) return;
  const destacado = app.productos.find((producto) => producto.destacado && producto.activo !== false);
  if (destacado) {
    imagen.src = destacado.imagen_url || 'assets/placeholder-frasco.svg';
    imagen.alt = `Frasco ${destacado.marca} ${destacado.nombre}`;
  }
}

function crearLineaComparacion(etiqueta, contenido) {
  const lado = document.createElement('div');
  lado.className = 'comparacion__lado';
  const titulo = document.createElement('span');
  titulo.className = 'comparacion__etiqueta';
  titulo.textContent = etiqueta;
  lado.append(titulo, contenido);
  return lado;
}

function renderComparaciones() {
  const seccion = document.getElementById('comparaciones');
  const lista = document.getElementById('lista-comparaciones');
  if (!seccion || !lista) return;
  const pares = app.comparaciones.filter((par) => par.producto);
  if (!pares.length) {
    seccion.hidden = true;
    return;
  }

  lista.textContent = '';
  pares.forEach((par) => {
    const producto = par.producto;
    const caja = document.createElement('div');
    caja.className = 'comparacion';

    const texto = document.createElement('p');
    texto.className = 'comparacion__texto';
    texto.textContent = `“${par.si_te_gusta}”`;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'comparacion__producto';
    boton.setAttribute('aria-label', `Ver ${producto.marca} ${producto.nombre}`);
    const img = document.createElement('img');
    img.src = producto.imagen_url || 'assets/placeholder-frasco.svg';
    img.alt = `Frasco ${producto.marca} ${producto.nombre}`;
    img.width = 92;
    img.height = 92;
    img.loading = 'lazy';
    const nombre = document.createElement('span');
    nombre.className = 'comparacion__nombre';
    nombre.textContent = producto.nombre;
    const marca = document.createElement('span');
    marca.className = 'comparacion__marca';
    marca.textContent = producto.marca;
    const precio = document.createElement('span');
    precio.className = 'comparacion__marca';
    precio.textContent = formatoPrecio(
      precioProducto(producto, app.ajustes?.cotizacion || 1, app.moneda),
      app.moneda
    );
    boton.append(img, nombre, marca, precio);
    boton.addEventListener('click', () => ficha.abrir(producto));

    const linea = document.createElement('span');
    linea.className = 'comparacion__linea';
    linea.setAttribute('aria-hidden', 'true');

    caja.append(crearLineaComparacion('Si te gusta', texto), linea, crearLineaComparacion('Amarás', boton));
    lista.append(caja);
  });
  seccion.hidden = false;
}

function renderNosotros() {
  const texto = document.getElementById('nosotros-texto');
  if (texto) {
    texto.textContent = app.ajustes?.texto_nosotros || 'Somos dos hermanos apasionados por las fragancias.';
  }
  [1, 2].forEach((numero) => {
    const tarjeta = document.getElementById(`hermano-${numero}`);
    if (!tarjeta) return;
    const nombre = tarjeta.querySelector('.hermano__nombre');
    const enlace = tarjeta.querySelector('.hermano__instagram');
    const imagen = tarjeta.querySelector('.hermano__circulo img');
    const valorNombre = (app.ajustes?.[`hermano${numero}_nombre`] || '').trim();
    const usuario = validarInstagram(app.ajustes?.[`hermano${numero}_instagram`] || '');

    nombre.textContent = valorNombre;
    nombre.hidden = !valorNombre;

    if (imagen) {
      // La foto es una copia guardada en el sitio; si falta o falla, queda el monograma.
      const fotoUrl = (app.ajustes?.[`hermano${numero}_foto_url`] || '').trim();
      const fotoUsuario = (app.ajustes?.[`hermano${numero}_foto_usuario`] || '')
        .trim()
        .toLowerCase();
      const fotoGuardada =
        fotoUrl && usuario && fotoUsuario === usuario.toLowerCase() ? fotoUrl : '';
      const fuente = fotoGuardada;

      if (fuente) {
        imagen.onerror = () => {
          imagen.onerror = null;
          imagen.classList.remove('hermano__foto');
          imagen.alt = '';
          imagen.removeAttribute('referrerpolicy');
          imagen.src = MONOGRAMA_HERMANO;
        };
        imagen.classList.add('hermano__foto');
        imagen.alt = `Foto de perfil de @${usuario} en Instagram`;
        imagen.setAttribute('referrerpolicy', 'no-referrer');
        imagen.src = fuente;
      } else {
        imagen.onerror = null;
        imagen.classList.remove('hermano__foto');
        imagen.alt = '';
        imagen.removeAttribute('referrerpolicy');
        imagen.src = MONOGRAMA_HERMANO;
      }
    }

    if (usuario) {
      enlace.href = `https://www.instagram.com/${usuario}/`;
      enlace.textContent = `@${usuario}`;
      enlace.hidden = false;
    } else {
      enlace.removeAttribute('href');
      enlace.hidden = true;
    }
  });
}

function renderFooter() {
  const cuotas = document.getElementById('footer-cuotas');
  if (!cuotas) return;
  if (app.ajustes?.cuotas_activas && Number(app.ajustes?.cuotas_cantidad) >= 2) {
    cuotas.textContent = `${Number(app.ajustes.cuotas_cantidad)} cuotas sin interés`;
    cuotas.hidden = false;
  } else {
    cuotas.hidden = true;
  }
}

async function cargarDatos() {
  if (!configurado) {
    throw new Error('Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en js/config.js');
  }
  const [ajustes, productos, comparaciones] = await Promise.all([
    supabase.from('ajustes').select('*').eq('id', 1).maybeSingle(),
    supabase.from('productos').select('*').eq('activo', true).order('marca').order('nombre'),
    supabase
      .from('comparaciones')
      .select('id, si_te_gusta, orden, producto:productos(*)')
      .order('orden')
  ]);
  if (ajustes.error) throw ajustes.error;
  if (productos.error) throw productos.error;
  if (!ajustes.data) throw new Error('Faltan los ajustes del sitio');

  app.ajustes = ajustes.data;
  app.productos = productos.data || [];
  app.comparaciones = comparaciones.error ? [] : comparaciones.data || [];
}

async function iniciar() {
  app.moneda = leerMoneda();
  sincronizarBotonesMoneda();
  iniciarPreloader();

  ficha = crearFicha(app);
  carrito = crearCarrito(app, { avisar });
  catalogo = crearCatalogo(app, {
    alAbrir: (producto) => ficha.abrir(producto),
    alAgregar: (producto) => carrito.agregar(producto),
    alReintentar: () => cargar()
  });
  catalogo.renderEsqueletos();

  // Header y navegación
  const header = document.getElementById('header');
  const menuBoton = document.getElementById('menu-boton');
  menuBoton?.addEventListener('click', () => {
    const abierto = header.classList.toggle('menu-abierto');
    menuBoton.setAttribute('aria-expanded', String(abierto));
  });
  document.querySelectorAll('.header__nav a').forEach((enlace) => {
    enlace.addEventListener('click', () => {
      header.classList.remove('menu-abierto');
      menuBoton?.setAttribute('aria-expanded', 'false');
    });
  });

  document.querySelectorAll('[data-moneda]').forEach((boton) => {
    boton.addEventListener('click', () => cambiarMoneda(boton.dataset.moneda));
  });

  document.querySelectorAll('.ocasion[data-ocasion]').forEach((boton) => {
    boton.addEventListener('click', () => catalogo.irAOcasion(boton.dataset.ocasion));
  });

  const botonHero = document.querySelector('.hero__boton');
  botonHero?.addEventListener('click', () => {
    const seccion = document.getElementById('catalogo');
    if (seccion) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  cargar();
}

async function cargar() {
  catalogo.renderEsqueletos();
  try {
    await cargarDatos();
    catalogo.fijarProductos(app.productos);
    renderHero();
    renderComparaciones();
    renderNosotros();
    renderFooter();
    carrito.render();
    ocultarPreloader();
  } catch (error) {
    console.error('[Monza] No se pudo cargar el catálogo:', error);
    catalogo.mostrarError();
    ocultarPreloader();
  }
}

iniciar();
