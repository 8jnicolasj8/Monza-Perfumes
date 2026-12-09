// Armado del pedido y del enlace de WhatsApp.
import { formatoPrecio, valorCuota } from '../formato.js';

export function numeroWhatsApp(ajustes) {
  return String(ajustes?.whatsapp || '').replace(/\D/g, '');
}

export function entregaLegible(entrega, localidad) {
  if (entrega === 'junin') return 'Retiro en Junín';
  if (entrega === 'germania') return 'Retiro en Germania';
  if (entrega === 'envio') return 'Envío a ' + (localidad || '').trim();
  return '';
}

export function pagoLegible(pago, total, moneda, cantidadCuotas) {
  if (pago === 'efectivo') return 'Efectivo';
  if (pago === 'transferencia') return 'Transferencia';
  if (pago === 'cuotas') {
    const cantidad = Number(cantidadCuotas) || 1;
    return `${cantidad} cuotas de ${formatoPrecio(valorCuota(total, cantidad, moneda), moneda)}`;
  }
  return '';
}

/**
 * lineas: [{ cantidad, etiqueta, precio }] con el total de cada línea ya calculado.
 */
export function armarMensaje({ lineas, total, moneda, nombre, entrega, localidad, pago, cuotasCantidad }) {
  const partes = ["Hola Monza's! Quiero hacer este pedido:", ''];
  for (const linea of lineas) {
    partes.push(`• ${linea.cantidad} x ${linea.etiqueta}: ${formatoPrecio(linea.precio, moneda)}`);
  }
  partes.push('');
  partes.push(`Total: ${formatoPrecio(total, moneda)}`);
  partes.push(`Nombre: ${nombre}`);
  partes.push(`Entrega: ${entregaLegible(entrega, localidad)}`);
  partes.push(`Pago: ${pagoLegible(pago, total, moneda, cuotasCantidad)}`);
  return partes.join('\n');
}

export function armarEnlace(numero, mensaje) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
