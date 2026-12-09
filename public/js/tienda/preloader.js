// Preloader: se va apenas llegan los productos. Tope de 2,5 s.
const CLAVE = 'monzas_visto';
const LIMITE_MS = 2500;
let temporizador = null;

function elemento() {
  return document.getElementById('preloader');
}

export function ocultarPreloader() {
  if (temporizador) {
    clearTimeout(temporizador);
    temporizador = null;
  }
  const el = elemento();
  if (!el) return;
  if (el.classList.contains('preloader--fuera')) return;

  el.classList.add('preloader--fuera');
  try {
    sessionStorage.setItem(CLAVE, '1');
  } catch (e) {
    /* sessionStorage bloqueado: no es crítico */
  }
  window.setTimeout(() => el.remove(), 380);
}

export function iniciarPreloader() {
  const el = elemento();
  if (!el) return;
  if (document.documentElement.classList.contains('sin-preloader')) {
    ocultarPreloader();
    return;
  }
  temporizador = window.setTimeout(ocultarPreloader, LIMITE_MS);
}
