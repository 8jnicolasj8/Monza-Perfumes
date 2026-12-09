// Piezas compartidas del panel: nodos, avisos, confirmaciones y modal.
export function crear(tag, clase, texto) {
  const nodo = document.createElement(tag);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

export function boton(texto, clase, alTocar) {
  const nodo = crear('button', clase || 'btn btn--chico', texto);
  nodo.type = 'button';
  if (alTocar) nodo.addEventListener('click', alTocar);
  return nodo;
}

export function opcion(valor, texto) {
  const nodo = crear('option', null, texto);
  nodo.value = valor;
  return nodo;
}

const toast = document.getElementById('toast');
let temporizador = null;
export function avisar(mensaje, esError = false) {
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.toggle('error', Boolean(esError));
  toast.classList.add('visible');
  window.clearTimeout(temporizador);
  temporizador = window.setTimeout(() => toast.classList.remove('visible'), 3800);
}

export function confirmar(mensaje) {
  return window.confirm(mensaje);
}

const modal = document.getElementById('modal');
const modalTitulo = document.getElementById('modal-titulo');
const modalCuerpo = document.getElementById('modal-cuerpo');
const modalBotonCerrar = document.getElementById('modal-cerrar');

if (modalBotonCerrar) {
  modalBotonCerrar.addEventListener('click', () => modal.close());
}
if (modal) {
  modal.addEventListener('click', (evento) => {
    if (evento.target === modal) modal.close();
  });
}

export function abrirModal(titulo, contenido, ancho = false) {
  modalTitulo.textContent = titulo;
  modalCuerpo.textContent = '';
  modalCuerpo.append(contenido);
  modal.classList.toggle('modal--ancho', ancho);
  if (!modal.open) modal.showModal();
}

export function cerrarModal() {
  if (modal?.open) modal.close();
}

export function mensajeError(error, porDefecto = 'No se pudo guardar. Intentá de nuevo.') {
  const texto = error?.message || '';
  if (!texto) return porDefecto;
  if (/stock insuficiente/i.test(texto)) return texto;
  if (/No autorizado/i.test(texto)) return 'No autorizado. Volvé a iniciar sesión.';
  if (/duplicate key/i.test(texto)) return 'Ese registro ya existe.';
  if (/row-level security|permission denied/i.test(texto)) return 'No tenés permiso para esta acción.';
  if (/Failed to fetch|network/i.test(texto)) return 'No hay conexión con el servidor.';
  return texto;
}

export function campo(etiqueta, entrada, clase = '') {
  const label = crear('label', `campo ${clase}`.trim());
  label.append(crear('span', null, etiqueta), entrada);
  return label;
}

export function estadoBadge(texto, tipo = '') {
  return crear('span', `estado-badge ${tipo}`.trim(), texto);
}

export function tablaVacia(texto) {
  return crear('p', 'tabla-vacia', texto);
}
