// Panel: sesión, navegación y carga de ajustes.
import { supabase, configurado } from '../supabase.js';
import { avisar, mensajeError } from './ui.js';
import * as auth from './auth.js';
import inicio from './inicio.js';
import productos from './productos.js';
import ventas from './ventas.js';
import cuotas from './cuotas.js';
import comparaciones from './comparaciones.js';
import ajustes from './ajustes.js';
import cuenta from './cuenta.js';

const vistas = { inicio, productos, ventas, cuotas, comparaciones, ajustes, cuenta };

const loginVista = document.getElementById('login-vista');
const appVista = document.getElementById('app-vista');
const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const loginBoton = document.getElementById('login-boton');
const contenedor = document.getElementById('vista');
const nav = document.getElementById('admin-nav');
const emailVista = document.getElementById('admin-email');
const botonSalir = document.getElementById('cerrar-sesion');

const ctx = {
  supabase,
  ajustes: null,
  usuario: null,
  async recargarAjustes() {
    const { data, error } = await supabase.from('ajustes').select('*').eq('id', 1).maybeSingle();
    if (error) throw error;
    ctx.ajustes = data;
    return data;
  }
};

let vistaActual = 'inicio';

function vistaValida(nombre) {
  return Object.prototype.hasOwnProperty.call(vistas, nombre);
}

async function mostrarVista(nombre) {
  if (!vistaValida(nombre)) nombre = 'inicio';
  vistaActual = nombre;
  nav.querySelectorAll('[data-vista]').forEach((boton) => {
    if (boton.dataset.vista === nombre) boton.setAttribute('aria-current', 'page');
    else boton.removeAttribute('aria-current');
  });
  contenedor.textContent = '';
  const cargando = document.createElement('p');
  cargando.className = 'nota';
  cargando.textContent = 'Cargando…';
  contenedor.append(cargando);
  try {
    if (!ctx.ajustes) await ctx.recargarAjustes();
    await vistas[nombre].render(contenedor, ctx);
  } catch (error) {
    console.error('[Panel]', error);
    contenedor.textContent = '';
    const caja = document.createElement('div');
    caja.className = 'panel';
    const titulo = document.createElement('p');
    titulo.className = 'aviso-error';
    titulo.textContent = mensajeError(error, 'No se pudo cargar esta sección.');
    const reintentar = document.createElement('button');
    reintentar.type = 'button';
    reintentar.className = 'btn btn--chico';
    reintentar.textContent = 'Reintentar';
    reintentar.addEventListener('click', () => mostrarVista(vistaActual));
    caja.append(titulo, reintentar);
    contenedor.append(caja);
  }
}

function mostrarApp(usuario) {
  ctx.usuario = usuario;
  loginVista.hidden = true;
  appVista.hidden = false;
  emailVista.textContent = usuario.email || '';
  const pedida = location.hash.replace('#', '');
  mostrarVista(vistaValida(pedida) ? pedida : 'inicio');
}

function mostrarLogin() {
  ctx.usuario = null;
  appVista.hidden = true;
  loginVista.hidden = false;
  loginPassword.value = '';
  loginEmail.focus();
}

loginForm.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  loginError.textContent = '';
  const email = loginEmail.value.trim();
  const password = loginPassword.value;
  if (!email || !password) {
    loginError.textContent = 'Completá email y contraseña.';
    return;
  }
  loginBoton.disabled = true;
  loginBoton.setAttribute('aria-busy', 'true');
  loginBoton.textContent = 'Entrando…';
  try {
    const usuario = await auth.iniciarSesion(email, password);
    loginPassword.value = '';
    mostrarApp(usuario);
  } catch (error) {
    loginError.textContent = mensajeError(error, 'No se pudo iniciar sesión.');
  } finally {
    loginBoton.disabled = false;
    loginBoton.removeAttribute('aria-busy');
    loginBoton.textContent = 'Entrar';
  }
});

nav.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-vista]');
  if (!boton) return;
  const nombre = boton.dataset.vista;
  if (location.hash !== '#' + nombre) {
    history.replaceState(null, '', '#' + nombre);
  }
  mostrarVista(nombre);
});

window.addEventListener('hashchange', () => {
  if (appVista.hidden) return;
  const nombre = location.hash.replace('#', '');
  if (vistaValida(nombre) && nombre !== vistaActual) mostrarVista(nombre);
});

botonSalir.addEventListener('click', async () => {
  botonSalir.disabled = true;
  try {
    await auth.cerrarSesion();
    avisar('Sesión cerrada.');
    mostrarLogin();
  } catch (error) {
    avisar(mensajeError(error, 'No se pudo cerrar la sesión.'), true);
  } finally {
    botonSalir.disabled = false;
  }
});

async function iniciar() {
  if (!configurado) {
    loginError.textContent = 'Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en js/config.js.';
    loginBoton.disabled = true;
    return;
  }
  try {
    const usuario = await auth.sesionActual();
    if (usuario) mostrarApp(usuario);
    else mostrarLogin();
  } catch (error) {
    console.error('[Panel] sesión:', error);
    mostrarLogin();
    loginError.textContent = mensajeError(error, 'No se pudo comprobar la sesión.');
  }
}

iniciar();
