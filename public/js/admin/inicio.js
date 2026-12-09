// Inicio: números del mes, siempre ARS y USD por separado.
import { supabase } from '../supabase.js';
import { crear } from './ui.js';
import { formatoNumero, formatoPrecio, hoyISO, mesLegible, sumarDias } from '../formato.js';

const FORMAS_SIN_CUOTAS = ['efectivo', 'transferencia', 'tarjeta'];

function tarjetaDato(titulo, valor, detalle, alerta = false) {
  const caja = crear('article', 'tarjeta-dato' + (alerta ? ' tarjeta-dato--alerta' : ''));
  caja.append(crear('p', 'tarjeta-dato__titulo', titulo));
  caja.append(crear('p', 'tarjeta-dato__valor', valor));
  if (detalle) caja.append(crear('p', 'tarjeta-dato__detalle', detalle));
  return caja;
}

function bloque(moneda, resumen) {
  const seccion = crear('section', 'bloque-moneda');
  seccion.append(crear('h2', 'bloque-moneda__titulo', moneda));
  const grilla = crear('div', 'tarjetas');
  grilla.append(
    tarjetaDato(
      'Ventas del mes',
      formatoNumero(resumen.cantidad),
      resumen.cantidad === 1 ? '1 venta' : `${formatoNumero(resumen.cantidad)} ventas`
    ),
    tarjetaDato('Total vendido', formatoPrecio(resumen.total, moneda), 'Ventas no anuladas'),
    tarjetaDato('Cobrado en el mes', formatoPrecio(resumen.cobrado, moneda), 'Ventas + cuotas pagadas'),
    tarjetaDato('Por cobrar', formatoPrecio(resumen.porCobrar, moneda), 'Saldo de cuotas pendientes'),
    tarjetaDato(
      'Cuotas atrasadas',
      formatoNumero(resumen.atrasadas),
      resumen.atrasadas === 1 ? '1 cuota vencida' : `${formatoNumero(resumen.atrasadas)} cuotas vencidas`,
      resumen.atrasadas > 0
    ),
    tarjetaDato(
      'Vencen en 7 días',
      formatoNumero(resumen.porVencer),
      resumen.porVencer === 1 ? '1 cuota próxima' : `${formatoNumero(resumen.porVencer)} cuotas próximas`,
      false
    )
  );
  seccion.append(grilla);
  return seccion;
}

export default {
  async render(contenedor) {
    const { data: ventas, error } = await supabase
      .from('ventas')
      .select('id, fecha, total, moneda, forma_pago, anulada, cuotas(monto, pagada_el, vence)')
      .order('fecha', { ascending: false });
    if (error) throw error;

    const hoy = hoyISO();
    const mes = hoy.slice(0, 7);
    const limite = sumarDias(hoy, 7);
    const resumen = {
      ARS: { cantidad: 0, total: 0, cobrado: 0, porCobrar: 0, atrasadas: 0, porVencer: 0 },
      USD: { cantidad: 0, total: 0, cobrado: 0, porCobrar: 0, atrasadas: 0, porVencer: 0 }
    };

    (ventas || []).forEach((venta) => {
      if (venta.anulada) return;
      const fila = resumen[venta.moneda] || resumen.ARS;
      const total = Number(venta.total) || 0;
      const delMes = String(venta.fecha).slice(0, 7) === mes;
      if (delMes) {
        fila.cantidad += 1;
        fila.total += total;
        if (FORMAS_SIN_CUOTAS.includes(venta.forma_pago)) fila.cobrado += total;
      }
      (venta.cuotas || []).forEach((cuota) => {
        const monto = Number(cuota.monto) || 0;
        if (cuota.pagada_el) {
          if (String(cuota.pagada_el).slice(0, 7) === mes) fila.cobrado += monto;
        } else {
          fila.porCobrar += monto;
          if (cuota.vence < hoy) fila.atrasadas += 1;
          else if (cuota.vence <= limite) fila.porVencer += 1;
        }
      });
    });

    contenedor.textContent = '';

    const cab = crear('div', 'vista__cab');
    const titulo = crear('h1', null, 'Inicio');
    const sub = crear('p', 'vista__sub', `Resumen de ${mesLegible(mes)} · ARS y USD por separado`);
    cab.append(titulo, sub);
    contenedor.append(cab);

    contenedor.append(bloque('ARS', resumen.ARS), bloque('USD', resumen.USD));

    contenedor.append(
      crear(
        'p',
        'nota',
        'Cobrado = ventas en efectivo, transferencia o tarjeta del mes + cuotas pagadas en el mes. No incluye ventas anuladas.'
      )
    );
  }
};
