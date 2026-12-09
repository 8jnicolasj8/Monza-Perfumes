// Cuotas: agrupadas por venta, con pago y deshacer.
import { supabase } from '../supabase.js';
import { abrirModal, avisar, boton, campo, cerrarModal, crear, estadoBadge, mensajeError } from './ui.js';
import { fechaLegible, formatoPrecio, hoyISO } from '../formato.js';

function sumaCuotas(cuotas) {
  return cuotas.reduce((suma, cuota) => suma + (Number(cuota.monto) || 0), 0);
}

function estaAtrasada(cuota, hoy) {
  return !cuota.pagada_el && cuota.vence < hoy;
}

export default {
  async render(contenedor, ctx) {
    contenedor.textContent = '';
    let ventas = [];
    let filtro = 'todas';
    const hoy = hoyISO();

    const cab = crear('div', 'vista__cab');
    cab.append(crear('h1', null, 'Cuotas'));
    cab.append(crear('p', 'vista__sub', 'Vencimientos mensuales. Una cuota está atrasada si no se pagó y venció antes de hoy.'));
    contenedor.append(cab);

    const chips = crear('div', 'chips');
    [
      { id: 'todas', nombre: 'Todas' },
      { id: 'atrasadas', nombre: 'Atrasadas' },
      { id: 'pendientes', nombre: 'Pendientes' },
      { id: 'saldadas', nombre: 'Saldadas' }
    ].forEach((opcion) => {
      const chip = crear('button', 'chip' + (opcion.id === 'todas' ? ' chip--activo' : ''), opcion.nombre);
      chip.type = 'button';
      chip.dataset.filtro = opcion.id;
      chip.setAttribute('aria-pressed', String(opcion.id === 'todas'));
      chips.append(chip);
    });
    contenedor.append(chips);

    const listaCaja = crear('div');
    listaCaja.style.marginTop = '16px';
    contenedor.append(listaCaja);

    chips.addEventListener('click', (evento) => {
      const chip = evento.target.closest('[data-filtro]');
      if (!chip) return;
      filtro = chip.dataset.filtro;
      chips.querySelectorAll('[data-filtro]').forEach((otro) => {
        const activo = otro.dataset.filtro === filtro;
        otro.classList.toggle('chip--activo', activo);
        otro.setAttribute('aria-pressed', String(activo));
      });
      dibujar();
    });

    function cuotasOrdenadas(cuotas) {
      return [...(cuotas || [])].sort((a, b) => a.numero - b.numero);
    }

    function estadoVenta(cuotas) {
      const pendientes = cuotas.filter((cuota) => !cuota.pagada_el);
      if (!pendientes.length) return 'saldada';
      if (pendientes.some((cuota) => estaAtrasada(cuota, hoy))) return 'atrasada';
      return 'pendiente';
    }

    function dibujar() {
      listaCaja.textContent = '';
      const visibles = ventas.filter((venta) => {
        const estado = estadoVenta(cuotasOrdenadas(venta.cuotas));
        if (filtro === 'todas') return true;
        if (filtro === 'saldadas') return estado === 'saldada';
        if (filtro === 'atrasadas') return estado === 'atrasada';
        return estado === 'pendiente' || estado === 'atrasada';
      });

      if (!visibles.length) {
        listaCaja.append(crear('p', 'tabla-vacia', 'No hay cuotas en esta categoría.'));
        return;
      }

      visibles
        .slice()
        .sort((a, b) => {
          const proximaA = cuotasOrdenadas(a.cuotas).find((c) => !c.pagada_el)?.vence || '9999-12-31';
          const proximaB = cuotasOrdenadas(b.cuotas).find((c) => !c.pagada_el)?.vence || '9999-12-31';
          return proximaA.localeCompare(proximaB);
        })
        .forEach((venta) => {
          const cuotas = cuotasOrdenadas(venta.cuotas);
          const pagadas = cuotas.filter((c) => c.pagada_el).length;
          const pendientes = cuotas.filter((c) => !c.pagada_el);
          const saldo = sumaCuotas(pendientes);
          const proxima = pendientes[0];

          const caja = crear('article', 'venta-cuotas');
          const cabVenta = crear('div', 'venta-cuotas__cab');
          const izquierda = crear('div');
          izquierda.append(crear('p', 'venta-cuotas__cliente', venta.cliente));
          const productos = (venta.venta_items || [])
            .map((item) => `${item.nombre} x${item.cantidad}`)
            .join(' · ');
          izquierda.append(crear('p', 'venta-cuotas__productos', productos));
          cabVenta.append(izquierda);

          const meta = crear('div');
          meta.append(crear('p', 'venta-cuotas__meta', `Total ${formatoPrecio(venta.total, venta.moneda)} · ${venta.moneda}`));
          meta.append(
            crear(
              'p',
              'venta-cuotas__meta',
              `${pagadas} de ${cuotas.length} pagadas · Saldo ${formatoPrecio(saldo, venta.moneda)}`
            )
          );
          if (proxima) {
            meta.append(crear('p', 'venta-cuotas__meta', `Próximo vencimiento: ${fechaLegible(proxima.vence)}`));
          }
          cabVenta.append(meta);
          caja.append(cabVenta);

          const lista = crear('div', 'cuotas-lista');
          cuotas.forEach((cuota) => {
            const atrasada = estaAtrasada(cuota, hoy);
            const fila = crear(
              'div',
              'cuota-fila' + (cuota.pagada_el ? ' cuota-fila--pagada' : '') + (atrasada ? ' cuota-fila--atrasada' : '')
            );
            fila.append(crear('span', 'cuota-fila__numero', `Cuota ${cuota.numero}`));
            fila.append(crear('span', 'cuota-fila__monto', formatoPrecio(cuota.monto, venta.moneda)));
            fila.append(crear('span', 'cuota-fila__vence', `Vence ${fechaLegible(cuota.vence)}`));

            const estado = crear('div', 'cuota-fila__estado');
            if (cuota.pagada_el) {
              estado.append(estadoBadge(`Pagada ${fechaLegible(cuota.pagada_el)}`, 'estado-badge--ok'));
              estado.append(
                boton('Deshacer', 'btn btn--chico', async () => {
                  if (!window.confirm(`¿Deshacer el pago de la cuota ${cuota.numero}?`)) return;
                  try {
                    const { error } = await supabase
                      .from('cuotas')
                      .update({ pagada_el: null })
                      .eq('id', cuota.id);
                    if (error) throw error;
                    avisar('Pago deshecho.');
                    await cargar();
                  } catch (error) {
                    avisar(mensajeError(error), true);
                  }
                })
              );
            } else {
              estado.append(
                atrasada ? estadoBadge('Atrasada', 'estado-badge--error') : estadoBadge('Pendiente')
              );
              estado.append(
                boton('Registrar pago', 'btn btn--chico', () => {
                  abrirPago(venta, cuota);
                })
              );
            }
            fila.append(estado);
            lista.append(fila);
          });
          caja.append(lista);
          listaCaja.append(caja);
        });
    }

    function abrirPago(venta, cuota) {
      const form = crear('form', 'form-grilla');
      const fecha = crear('input');
      fecha.type = 'date';
      fecha.value = hoyISO();
      fecha.required = true;
      const error = crear('p', 'aviso-error');
      const guardar = crear('button', 'btn btn--lleno', 'Registrar pago');
      guardar.type = 'submit';
      const acciones = crear('div', 'form-acciones');
      acciones.append(boton('Cancelar', 'btn btn--texto', cerrarModal), guardar);

      form.append(
        crear(
          'p',
          'nota',
          `${venta.cliente} · Cuota ${cuota.numero} de ${venta.cuotas?.length || '?'} · ${formatoPrecio(cuota.monto, venta.moneda)}`
        ),
        campo('Fecha de pago', fecha),
        error,
        acciones
      );
      abrirModal('Registrar pago', form);

      form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        if (!fecha.value) {
          error.textContent = 'Elegí la fecha del pago.';
          return;
        }
        if (
          !window.confirm(
            `¿Registrar el pago de la cuota ${cuota.numero} por ${formatoPrecio(cuota.monto, venta.moneda)}?`
          )
        ) {
          return;
        }
        guardar.disabled = true;
        guardar.setAttribute('aria-busy', 'true');
        try {
          const { error: errorPago } = await supabase
            .from('cuotas')
            .update({ pagada_el: fecha.value })
            .eq('id', cuota.id);
          if (errorPago) throw errorPago;
          cerrarModal();
          avisar('Pago registrado.');
          await cargar();
        } catch (err) {
          error.textContent = mensajeError(err);
          guardar.disabled = false;
          guardar.removeAttribute('aria-busy');
        }
      });
    }

    async function cargar() {
      const { data, error } = await supabase
        .from('ventas')
        .select('id, fecha, cliente, moneda, total, cuotas(id, numero, monto, vence, pagada_el), venta_items(nombre, cantidad)')
        .eq('anulada', false)
        .order('fecha', { ascending: false });
      if (error) throw error;
      ventas = (data || []).filter((venta) => Array.isArray(venta.cuotas) && venta.cuotas.length > 0);
      dibujar();
    }

    await cargar();
  }
};
