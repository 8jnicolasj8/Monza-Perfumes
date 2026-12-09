// Ventas: alta transaccional con registrar_venta y anulación con anular_venta.
import { supabase } from '../supabase.js';
import { abrirModal, avisar, boton, campo, cerrarModal, crear, estadoBadge, mensajeError, tablaVacia } from './ui.js';
import { fechaLegible, formatoPrecio, hoyISO, mesActualISO, precioProducto, sumarMeses } from '../formato.js';

const FORMAS = [
  { id: 'efectivo', nombre: 'Efectivo' },
  { id: 'transferencia', nombre: 'Transferencia' },
  { id: 'tarjeta', nombre: 'Tarjeta' },
  { id: 'cuotas_propias', nombre: 'Cuotas propias' }
];

function nombreForma(id) {
  return FORMAS.find((forma) => forma.id === id)?.nombre || id;
}

function entrada(valor, tipo = 'text') {
  const input = crear('input');
  input.type = tipo;
  if (valor !== null && valor !== undefined) input.value = valor;
  return input;
}

function selectOpciones(opciones, valor, etiquetaVacia) {
  const select = crear('select');
  if (etiquetaVacia) {
    const vacia = crear('option', null, etiquetaVacia);
    vacia.value = '';
    select.append(vacia);
  }
  opciones.forEach((opcion) => {
    const nodo = crear('option', null, opcion.nombre);
    nodo.value = opcion.id;
    if (opcion.id === valor) nodo.selected = true;
    select.append(nodo);
  });
  return select;
}

async function abrirFormulario(ctx, alGuardar) {
  const { data: productos, error: errorProductos } = await supabase
    .from('productos')
    .select('*')
    .eq('activo', true)
    .order('marca')
    .order('nombre');
  if (errorProductos) throw errorProductos;
  if (!productos?.length) {
    avisar('No hay productos activos para vender.', true);
    return;
  }

  const form = crear('form', 'form-grilla');
  form.noValidate = true;

  const fecha = entrada(hoyISO(), 'date');
  fecha.required = true;
  const cliente = entrada('');
  cliente.required = true;
  cliente.maxLength = 100;
  const telefono = entrada('');
  telefono.inputMode = 'tel';
  const moneda = selectOpciones(
    [
      { id: 'ARS', nombre: 'ARS' },
      { id: 'USD', nombre: 'USD' }
    ],
    'ARS'
  );
  const formaPago = selectOpciones(FORMAS, 'efectivo');
  const nota = crear('textarea');
  nota.rows = 2;

  let monedaActual = 'ARS';

  const itemsCaja = crear('div', 'items-venta');
  const agregarItem = boton('Agregar producto', 'btn btn--chico', () => {
    if (!productos.length) return;
    agregarFila();
    recalcular();
  });

  function precioDe(producto) {
    return precioProducto(producto, ctx.ajustes?.cotizacion || 1, monedaActual);
  }

  function agregarFila() {
    const fila = crear('div', 'item-venta');

    const selector = crear('select');
    const vacia = crear('option', null, 'Elegí un perfume');
    vacia.value = '';
    selector.append(vacia);
    productos.forEach((producto) => {
      const opcion = crear('option', null, `${producto.marca} ${producto.nombre}${producto.es_tester ? ' (Tester)' : ''}`);
      opcion.value = producto.id;
      selector.append(opcion);
    });
    selector.setAttribute('aria-label', 'Producto');

    const cantidad = entrada('1', 'number');
    cantidad.min = '1';
    cantidad.step = '1';
    cantidad.setAttribute('aria-label', 'Cantidad');

    const precio = entrada('', 'number');
    precio.min = '0';
    precio.step = '0.01';
    precio.setAttribute('aria-label', 'Precio unitario');

    const quitar = crear('button', 'item-venta__quitar', '✕');
    quitar.type = 'button';
    quitar.setAttribute('aria-label', 'Quitar producto de la venta');
    quitar.addEventListener('click', () => {
      fila.remove();
      recalcular();
    });

    selector.addEventListener('change', () => {
      const producto = productos.find((p) => p.id === selector.value);
      if (producto) precio.value = String(precioDe(producto));
      recalcular();
    });
    cantidad.addEventListener('input', recalcular);
    precio.addEventListener('input', recalcular);

    fila.append(selector, cantidad, precio, quitar);
    itemsCaja.append(fila);
  }

  const totalVenta = crear('strong', null, formatoPrecio(0, 'ARS'));

  function recalcular() {
    let total = 0;
    itemsCaja.querySelectorAll('.item-venta').forEach((fila) => {
      const cantidad = Number(fila.querySelectorAll('input')[0].value);
      const precio = Number(fila.querySelectorAll('input')[1].value);
      if (Number.isFinite(cantidad) && Number.isFinite(precio)) total += cantidad * precio;
    });
    totalVenta.textContent = formatoPrecio(total, monedaActual);
  }

  moneda.addEventListener('change', () => {
    monedaActual = moneda.value;
    itemsCaja.querySelectorAll('.item-venta').forEach((fila) => {
      const selector = fila.querySelector('select');
      const producto = productos.find((p) => p.id === selector.value);
      if (producto) fila.querySelectorAll('input')[1].value = String(precioDe(producto));
    });
    recalcular();
  });

  // Cuotas propias
  const cajaCuotas = crear('div', 'form-grilla form-grilla--2');
  const cantidadCuotas = entrada(ctx.ajustes?.cuotas_cantidad || 3, 'number');
  cantidadCuotas.min = '2';
  cantidadCuotas.max = '24';
  cantidadCuotas.step = '1';
  const primerVencimiento = entrada(sumarMeses(hoyISO(), 1), 'date');
  const primeraPagada = crear('input');
  primeraPagada.type = 'checkbox';
  const lineaPrimeraPagada = crear('label', 'check-linea');
  lineaPrimeraPagada.append(primeraPagada, crear('span', null, 'La primera cuota ya está pagada'));
  cajaCuotas.append(
    campo('Cantidad de cuotas', cantidadCuotas),
    campo('Primer vencimiento', primerVencimiento),
    lineaPrimeraPagada
  );
  cajaCuotas.hidden = true;

  formaPago.addEventListener('change', () => {
    cajaCuotas.hidden = formaPago.value !== 'cuotas_propias';
  });

  const error = crear('p', 'aviso-error');
  const guardar = crear('button', 'btn btn--lleno', 'Registrar venta');
  guardar.type = 'submit';
  const acciones = crear('div', 'form-acciones');
  acciones.append(boton('Cancelar', 'btn btn--texto', cerrarModal), guardar);

  const grilla = crear('div', 'form-grilla form-grilla--2');
  grilla.append(
    campo('Fecha', fecha),
    campo('Cliente', cliente),
    campo('Teléfono (opcional)', telefono),
    campo('Moneda', moneda),
    campo('Forma de pago', formaPago),
    campo('Nota (opcional)', nota, 'campo--ancho')
  );

  const itemsCampo = crear('div', 'campo campo--ancho');
  itemsCampo.append(crear('span', null, 'Productos'), itemsCaja, agregarItem);

  const totalCaja = crear('div', 'total-venta');
  totalCaja.append(crear('span', 'etiqueta', 'Total'), totalVenta);

  form.append(grilla, itemsCampo, totalCaja, cajaCuotas, error, acciones);
  abrirModal('Nueva venta', form, true);
  agregarFila();

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    error.textContent = '';

    if (!fecha.value) {
      error.textContent = 'Elegí la fecha de la venta.';
      return;
    }
    if (!cliente.value.trim()) {
      error.textContent = 'Falta el cliente.';
      return;
    }

    const items = [];
    let invalido = false;
    itemsCaja.querySelectorAll('.item-venta').forEach((fila) => {
      const productoId = fila.querySelector('select').value;
      const cantidad = Number(fila.querySelectorAll('input')[0].value);
      const precio = Number(fila.querySelectorAll('input')[1].value);
      if (!productoId) return;
      if (!Number.isInteger(cantidad) || cantidad <= 0 || !Number.isFinite(precio) || precio < 0) {
        invalido = true;
        return;
      }
      items.push({ producto_id: productoId, cantidad, precio_unitario: precio });
    });
    if (invalido) {
      error.textContent = 'Revisá cantidades y precios de los productos.';
      return;
    }
    if (!items.length) {
      error.textContent = 'Agregá al menos un producto.';
      return;
    }

    const esCuotas = formaPago.value === 'cuotas_propias';
    if (esCuotas) {
      const cantidad = Number(cantidadCuotas.value);
      if (!Number.isInteger(cantidad) || cantidad < 2) {
        error.textContent = 'Indicá al menos 2 cuotas.';
        return;
      }
      if (!primerVencimiento.value) {
        error.textContent = 'Indicá el primer vencimiento.';
        return;
      }
    }

    guardar.disabled = true;
    guardar.setAttribute('aria-busy', 'true');
    guardar.textContent = 'Guardando…';
    try {
      const { error: errorRpc } = await supabase.rpc('registrar_venta', {
        p_fecha: fecha.value,
        p_cliente: cliente.value.trim(),
        p_telefono: telefono.value.trim() || null,
        p_moneda: moneda.value,
        p_forma_pago: formaPago.value,
        p_nota: nota.value.trim() || null,
        p_items: items,
        p_cuotas: esCuotas ? Number(cantidadCuotas.value) : null,
        p_primer_vencimiento: esCuotas ? primerVencimiento.value : null,
        p_primera_pagada: esCuotas ? primeraPagada.checked : false
      });
      if (errorRpc) throw errorRpc;
      cerrarModal();
      avisar('Venta registrada.');
      await alGuardar();
    } catch (err) {
      error.textContent = mensajeError(err);
      guardar.disabled = false;
      guardar.removeAttribute('aria-busy');
      guardar.textContent = 'Registrar venta';
    }
  });
}

export default {
  async render(contenedor, ctx) {
    contenedor.textContent = '';
    let ventas = [];
    let filtroMes = mesActualISO();
    let filtroForma = '';
    let filtroCliente = '';

    const cab = crear('div', 'vista__cab');
    cab.append(crear('h1', null, 'Ventas'));
    cab.append(
      boton('Nueva venta', 'btn btn--chico', async () => {
        try {
          await abrirFormulario(ctx, cargar);
        } catch (error) {
          avisar(mensajeError(error), true);
        }
      })
    );
    contenedor.append(cab);

    const filtros = crear('div', 'filtros-admin');
    const mes = crear('input');
    mes.type = 'month';
    mes.value = filtroMes;
    const forma = selectOpciones([{ id: '', nombre: 'Todas' }, ...FORMAS], '');
    const cliente = crear('input');
    cliente.type = 'search';
    cliente.placeholder = 'Cliente';

    filtros.append(campo('Mes', mes), campo('Forma de pago', forma), campo('Cliente', cliente));
    contenedor.append(filtros);

    const caja = crear('div');
    contenedor.append(caja);

    mes.addEventListener('change', () => {
      filtroMes = mes.value;
      dibujar();
    });
    forma.addEventListener('change', () => {
      filtroForma = forma.value;
      dibujar();
    });
    cliente.addEventListener('input', () => {
      filtroCliente = cliente.value.trim().toLowerCase();
      dibujar();
    });

    function dibujar() {
      caja.textContent = '';
      const lista = ventas.filter((venta) => {
        if (filtroMes && String(venta.fecha).slice(0, 7) !== filtroMes) return false;
        if (filtroForma && venta.forma_pago !== filtroForma) return false;
        if (filtroCliente && !String(venta.cliente).toLowerCase().includes(filtroCliente)) return false;
        return true;
      });

      if (!lista.length) {
        caja.append(tablaVacia('No hay ventas con esos filtros.'));
        return;
      }

      const tabla = crear('table', 'tabla');
      const thead = crear('thead');
      const filaCab = crear('tr');
      ['Fecha', 'Cliente', 'Total', 'Pago', 'Productos', 'Estado', ''].forEach((titulo) => {
        filaCab.append(crear('th', titulo === 'Total' ? 'num' : null, titulo));
      });
      thead.append(filaCab);
      tabla.append(thead);

      const tbody = crear('tbody');
      lista.forEach((venta) => {
        const fila = crear('tr');

        const celdaFecha = crear('td');
        celdaFecha.dataset.etiqueta = 'Fecha';
        celdaFecha.textContent = fechaLegible(venta.fecha);

        const celdaCliente = crear('td');
        celdaCliente.dataset.etiqueta = 'Cliente';
        celdaCliente.append(crear('div', null, venta.cliente));
        if (venta.telefono) celdaCliente.append(crear('p', 'tabla__marca', venta.telefono));

        const celdaTotal = crear('td', 'num');
        celdaTotal.dataset.etiqueta = 'Total';
        celdaTotal.textContent = formatoPrecio(venta.total, venta.moneda);

        const celdaPago = crear('td');
        celdaPago.dataset.etiqueta = 'Pago';
        celdaPago.textContent = nombreForma(venta.forma_pago);

        const celdaProductos = crear('td');
        celdaProductos.dataset.etiqueta = 'Productos';
        const cantidadItems = Array.isArray(venta.venta_items) ? venta.venta_items.length : 0;
        celdaProductos.textContent = cantidadItems === 1 ? '1 ítem' : `${cantidadItems} ítems`;

        const celdaEstado = crear('td');
        celdaEstado.dataset.etiqueta = 'Estado';
        celdaEstado.append(
          venta.anulada ? estadoBadge('Anulada', 'estado-badge--error') : estadoBadge('Registrada', 'estado-badge--ok')
        );

        const celdaAcciones = crear('td');
        celdaAcciones.dataset.etiqueta = 'Acciones';
        const acciones = crear('div', 'tabla__acciones');
        if (!venta.anulada) {
          acciones.append(
            boton('Anular', 'btn btn--chico btn--peligro', async () => {
              if (!confirmar(`¿Anular la venta de ${venta.cliente}? Se devuelve el stock.`)) return;
              try {
                const { error } = await supabase.rpc('anular_venta', { p_venta: venta.id });
                if (error) throw error;
                avisar('Venta anulada.');
                await cargar();
              } catch (err) {
                avisar(mensajeError(err), true);
              }
            })
          );
        }
        celdaAcciones.append(acciones);

        fila.append(celdaFecha, celdaCliente, celdaTotal, celdaPago, celdaProductos, celdaEstado, celdaAcciones);
        tbody.append(fila);
      });
      tabla.append(tbody);
      caja.append(tabla);
    }

    async function cargar() {
      const { data, error } = await supabase
        .from('ventas')
        .select('*, venta_items(id)')
        .order('fecha', { ascending: false })
        .order('creado_en', { ascending: false })
        .limit(400);
      if (error) throw error;
      ventas = data || [];
      dibujar();
    }

    await cargar();
  }
};

function confirmar(mensaje) {
  return window.confirm(mensaje);
}
