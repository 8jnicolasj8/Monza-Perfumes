// Precios, cuotas y fechas. Toda la app pasa por acá.

const nfARS = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
const nfUSD = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});
const nfCantidad = new Intl.NumberFormat('es-AR');
const fFecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Argentina/Buenos_Aires'
});
const fISO = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'America/Argentina/Buenos_Aires'
});
const fMes = new Intl.DateTimeFormat('es-AR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Argentina/Buenos_Aires'
});

export const OCASIONES = [
  { id: 'noche', nombre: 'Noche' },
  { id: 'diario', nombre: 'Diario' },
  { id: 'dulces', nombre: 'Dulces' },
  { id: 'frescos', nombre: 'Frescos' }
];

/** Precio en pesos: usa el fijo si existe, si no convierte por cotización. */
export function precioARS(producto, cotizacion) {
  const fijo = producto.precio_ars_fijo;
  if (fijo !== null && fijo !== undefined && fijo !== '') return Math.round(Number(fijo));
  return Math.round(Number(producto.precio_usd) * Number(cotizacion));
}

export function precioUSD(producto) {
  return Number(producto.precio_usd);
}

export function precioProducto(producto, cotizacion, moneda) {
  return moneda === 'ARS' ? precioARS(producto, cotizacion) : precioUSD(producto);
}

export function formatoPrecio(valor, moneda) {
  const n = Number(valor) || 0;
  if (moneda === 'ARS') return '$' + nfARS.format(Math.round(n));
  return 'USD ' + nfUSD.format(n);
}

export function formatoNumero(valor) {
  return nfCantidad.format(Number(valor) || 0);
}

/** Valor de cada cuota mostrado al público. */
export function valorCuota(precio, cantidad, moneda) {
  const cuotas = Number(cantidad) || 1;
  const v = Number(precio) / cuotas;
  return moneda === 'ARS' ? Math.round(v) : Math.round(v * 100) / 100;
}

export function tipoCambio(valor) {
  return '$' + nfARS.format(Math.round(Number(valor) || 0));
}

/** Fecha de hoy en Argentina como 'YYYY-MM-DD'. */
export function hoyISO() {
  return fISO.format(new Date());
}

export function mesActualISO() {
  return hoyISO().slice(0, 7);
}

export function fechaLegible(iso) {
  if (!iso) return '—';
  return fFecha.format(new Date(iso + 'T12:00:00-03:00'));
}

export function mesLegible(isoMes) {
  if (!isoMes) return '—';
  return fMes.format(new Date(isoMes + '-15T12:00:00-03:00'));
}

export function sumarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d + dias));
  return fecha.toISOString().slice(0, 10);
}

/** Suma meses manteniendo el día, con tope en el último día del mes. */
export function sumarMeses(iso, meses) {
  const [a, m, d] = iso.split('-').map(Number);
  const fecha = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimoDia = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + 1, 0)).getUTCDate();
  fecha.setUTCDate(Math.min(d, ultimoDia));
  return fecha.toISOString().slice(0, 10);
}

export function validarInstagram(usuario) {
  const limpio = String(usuario || '').trim().replace(/^@/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(limpio) ? limpio : '';
}

export function escapar(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
