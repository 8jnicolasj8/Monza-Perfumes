// Productos: alta, edición, activar/desactivar y foto comprimida a WebP.
import { supabase } from '../supabase.js';
import { abrirModal, avisar, boton, campo, cerrarModal, crear, estadoBadge, mensajeError, tablaVacia } from './ui.js';
import { formatoPrecio, precioARS } from '../formato.js';

const PLACEHOLDER = '../assets/placeholder-frasco.svg';
const OCASIONES = [
  { id: 'noche', nombre: 'Noche' },
  { id: 'diario', nombre: 'Diario' },
  { id: 'dulces', nombre: 'Dulces' },
  { id: 'frescos', nombre: 'Frescos' }
];
const PALETA = [
  { nombre: 'Ámbar', color: '#C9A063' },
  { nombre: 'Madera', color: '#8C6239' },
  { nombre: 'Vainilla', color: '#E0C08A' },
  { nombre: 'Cuero', color: '#7B3F2E' },
  { nombre: 'Rosa', color: '#B4737A' },
  { nombre: 'Cítrico', color: '#D8CE6A' },
  { nombre: 'Fresco', color: '#6A9C8C' },
  { nombre: 'Especiado', color: '#A44A3F' },
  { nombre: 'Gris', color: '#9C9488' }
];
const MAX_ACORDES = 6;

function entrada(valor, tipo = 'text') {
  const input = crear('input');
  input.type = tipo;
  if (valor !== null && valor !== undefined) input.value = valor;
  return input;
}

async function prepararImagen(archivo) {
  const bitmap = await createImageBitmap(archivo);
  const lado = Math.max(bitmap.width, bitmap.height);
  const escala = Math.min(1, 1000 / lado);
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(bitmap.width * escala));
  lienzo.height = Math.max(1, Math.round(bitmap.height * escala));
  const contexto = lienzo.getContext('2d');
  contexto.drawImage(bitmap, 0, 0, lienzo.width, lienzo.height);
  if (typeof bitmap.close === 'function') bitmap.close();
  const blob = await new Promise((resolver) => lienzo.toBlob(resolver, 'image/webp', 0.82));
  if (!blob) throw new Error('No se pudo procesar la imagen.');
  return blob;
}

async function subirFoto(archivo) {
  const blob = await prepararImagen(archivo);
  const nombre = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const ruta = `${nombre}.webp`;
  const { error } = await supabase.storage
    .from('productos')
    .upload(ruta, blob, { contentType: 'image/webp', upsert: false });
  if (error) throw error;
  return supabase.storage.from('productos').getPublicUrl(ruta).data.publicUrl;
}

function filaAcorde(acorde = {}) {
  const fila = crear('div', 'acorde-fila');

  const nombre = crear('input');
  nombre.type = 'text';
  nombre.placeholder = 'Nombre del acorde';
  nombre.value = acorde.nombre || '';
  nombre.maxLength = 40;
  nombre.setAttribute('aria-label', 'Nombre del acorde');

  const color = crear('select');
  color.setAttribute('aria-label', 'Color del acorde');
  PALETA.forEach((entradaColor) => {
    const opcion = crear('option', null, entradaColor.nombre);
    opcion.value = entradaColor.color;
    if ((acorde.color || '') === entradaColor.color) opcion.selected = true;
    color.append(opcion);
  });

  const quitar = crear('button', 'acorde-fila__quitar', '✕');
  quitar.type = 'button';
  quitar.setAttribute('aria-label', 'Quitar acorde');
  quitar.addEventListener('click', () => fila.remove());

  const rango = crear('div', 'acorde-fila__rango');
  const intensidad = crear('input');
  intensidad.type = 'range';
  intensidad.min = '1';
  intensidad.max = '100';
  intensidad.step = '1';
  intensidad.value = String(Math.min(100, Math.max(1, Number(acorde.intensidad) || 50)));
  intensidad.setAttribute('aria-label', 'Intensidad del acorde');
  const salida = crear('output', null, intensidad.value);
  intensidad.addEventListener('input', () => {
    salida.textContent = intensidad.value;
  });
  rango.append(intensidad, salida);

  fila.append(nombre, color, quitar, rango);
  return fila;
}

function abrirFormulario(producto, alGuardar) {
  const esNuevo = !producto;
  const form = crear('form', 'form-grilla');
  form.noValidate = true;

  const marca = entrada(producto?.marca || '');
  marca.required = true;
  marca.maxLength = 60;
  const nombre = entrada(producto?.nombre || '');
  nombre.required = true;
  nombre.maxLength = 80;
  const ml = entrada(producto?.ml ?? '', 'number');
  ml.min = '1';
  ml.step = '1';
  const precioUSD = entrada(producto?.precio_usd ?? '', 'number');
  precioUSD.min = '0';
  precioUSD.step = '0.01';
  precioUSD.required = true;
  const precioFijo = entrada(producto?.precio_ars_fijo ?? '', 'number');
  precioFijo.min = '0';
  precioFijo.step = '0.01';
  const stock = entrada(producto?.stock ?? '', 'number');
  stock.min = '0';
  stock.step = '1';

  const tester = crear('input');
  tester.type = 'checkbox';
  tester.checked = Boolean(producto?.es_tester);
  const destacado = crear('input');
  destacado.type = 'checkbox';
  destacado.checked = Boolean(producto?.destacado);

  const lineaTester = crear('label', 'check-linea');
  lineaTester.append(tester, crear('span', null, 'Es tester'));
  const lineaDestacado = crear('label', 'check-linea');
  lineaDestacado.append(destacado, crear('span', null, 'Destacado (frasco del hero)'));

  const ocasiones = crear('div', 'opciones-check');
  OCASIONES.forEach((ocasion) => {
    const label = crear('label', 'check-linea');
    const check = crear('input');
    check.type = 'checkbox';
    check.value = ocasion.id;
    check.checked = (producto?.ocasiones || []).includes(ocasion.id);
    check.dataset.ocasion = ocasion.id;
    label.append(check, crear('span', null, ocasion.nombre));
    ocasiones.append(label);
  });

  const listaAcordes = crear('div', 'acordes-editor');
  const acordesIniciales = Array.isArray(producto?.acordes) ? producto.acordes : [];
  acordesIniciales.slice(0, MAX_ACORDES).forEach((acorde) => listaAcordes.append(filaAcorde(acorde)));
  const agregarAcorde = boton('Agregar acorde', 'btn btn--chico', () => {
    if (listaAcordes.children.length >= MAX_ACORDES) {
      avisar(`Máximo ${MAX_ACORDES} acordes.`, true);
      return;
    }
    listaAcordes.append(filaAcorde());
  });

  const descripcion = crear('textarea');
  descripcion.value = producto?.descripcion || '';
  descripcion.maxLength = 900;

  const foto = crear('input');
  foto.type = 'file';
  foto.accept = 'image/*';
  const vistaFoto = crear('img');
  vistaFoto.src = producto?.imagen_url || PLACEHOLDER;
  vistaFoto.alt = 'Vista previa de la foto';
  foto.addEventListener('change', () => {
    const archivo = foto.files?.[0];
    if (archivo) vistaFoto.src = URL.createObjectURL(archivo);
  });
  const subida = crear('div', 'subida-foto');
  subida.append(vistaFoto, foto);

  const error = crear('p', 'aviso-error');
  const guardar = crear('button', 'btn btn--lleno', esNuevo ? 'Crear producto' : 'Guardar cambios');
  guardar.type = 'submit';
  const acciones = crear('div', 'form-acciones');
  acciones.append(boton('Cancelar', 'btn btn--texto', cerrarModal), guardar);

  const grilla = crear('div', 'form-grilla form-grilla--2');
  grilla.append(
    campo('Marca', marca),
    campo('Nombre', nombre),
    campo('Ml (vacío = no informar)', ml),
    campo('Precio USD', precioUSD),
    campo('Precio ARS fijo (opcional)', precioFijo),
    campo('Stock (vacío = no se controla)', stock),
    lineaTester,
    lineaDestacado,
    campo('Ocasiones', ocasiones, 'campo--ancho'),
    campo('Foto (se recorta a 1000 px y se pasa a WebP)', subida, 'campo--ancho')
  );

  const acordesCampo = crear('div', 'campo campo--ancho');
  acordesCampo.append(crear('span', null, `Acordes (máximo ${MAX_ACORDES})`), listaAcordes, agregarAcorde);

  const descCampo = crear('label', 'campo campo--ancho');
  descCampo.append(crear('span', null, 'Descripción'), descripcion);

  form.append(grilla, acordesCampo, descCampo, error, acciones);
  abrirModal(esNuevo ? 'Nuevo producto' : 'Editar producto', form, true);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    error.textContent = '';

    const marcaTexto = marca.value.trim();
    const nombreTexto = nombre.value.trim();
    const usd = Number(precioUSD.value);
    if (!marcaTexto || !nombreTexto) {
      error.textContent = 'Completá marca y nombre.';
      return;
    }
    if (!Number.isFinite(usd) || usd < 0) {
      error.textContent = 'El precio en USD debe ser un número mayor o igual a 0.';
      return;
    }
    const mlNumero = ml.value === '' ? null : Number(ml.value);
    if (mlNumero !== null && (!Number.isInteger(mlNumero) || mlNumero <= 0)) {
      error.textContent = 'Los ml deben ser un número entero mayor a 0.';
      return;
    }
    const stockNumero = stock.value === '' ? null : Number(stock.value);
    if (stockNumero !== null && (!Number.isInteger(stockNumero) || stockNumero < 0)) {
      error.textContent = 'El stock debe ser un número entero mayor o igual a 0.';
      return;
    }
    const fijoNumero = precioFijo.value === '' ? null : Number(precioFijo.value);
    if (fijoNumero !== null && (!Number.isFinite(fijoNumero) || fijoNumero < 0)) {
      error.textContent = 'El precio fijo en ARS debe ser un número mayor o igual a 0.';
      return;
    }

    const acordes = [...listaAcordes.querySelectorAll('.acorde-fila')]
      .map((fila) => ({
        nombre: fila.querySelector('input[type="text"]').value.trim(),
        color: fila.querySelector('select').value,
        intensidad: Number(fila.querySelector('input[type="range"]').value)
      }))
      .filter((acorde) => acorde.nombre);
    if (acordes.length > MAX_ACORDES) {
      error.textContent = `Máximo ${MAX_ACORDES} acordes.`;
      return;
    }

    guardar.disabled = true;
    guardar.setAttribute('aria-busy', 'true');
    guardar.textContent = 'Guardando…';
    try {
      let imagenUrl = producto?.imagen_url || null;
      if (foto.files?.[0]) imagenUrl = await subirFoto(foto.files[0]);

      const datos = {
        marca: marcaTexto,
        nombre: nombreTexto,
        ml: mlNumero,
        precio_usd: usd,
        precio_ars_fijo: fijoNumero,
        stock: stockNumero,
        es_tester: tester.checked,
        destacado: destacado.checked,
        ocasiones: [...ocasiones.querySelectorAll('input[type="checkbox"]:checked')].map((c) => c.value),
        acordes,
        descripcion: descripcion.value.trim(),
        imagen_url: imagenUrl
      };

      if (esNuevo) {
        datos.activo = true;
        const { error: errorAlta } = await supabase.from('productos').insert(datos);
        if (errorAlta) throw errorAlta;
      } else {
        const { error: errorCambio } = await supabase.from('productos').update(datos).eq('id', producto.id);
        if (errorCambio) throw errorCambio;
      }
      cerrarModal();
      avisar(esNuevo ? 'Producto creado.' : 'Producto actualizado.');
      await alGuardar();
    } catch (err) {
      error.textContent = mensajeError(err);
      guardar.disabled = false;
      guardar.removeAttribute('aria-busy');
      guardar.textContent = esNuevo ? 'Crear producto' : 'Guardar cambios';
    }
  });
}

export default {
  async render(contenedor, ctx) {
    contenedor.textContent = '';
    let productos = [];
    let busqueda = '';

    const cab = crear('div', 'vista__cab');
    cab.append(crear('h1', null, 'Productos'));
    const nuevo = boton('Nuevo producto', 'btn btn--chico', () => abrirFormulario(null, cargar));
    cab.append(nuevo);
    contenedor.append(cab);

    const filtros = crear('div', 'filtros-admin');
    const buscador = crear('input');
    buscador.type = 'search';
    buscador.placeholder = 'Buscar por marca o nombre…';
    const campoBusqueda = crear('label', 'campo');
    campoBusqueda.append(crear('span', null, 'Buscar'), buscador);
    filtros.append(campoBusqueda);
    contenedor.append(filtros);

    const cajaTabla = crear('div');
    contenedor.append(cajaTabla);

    buscador.addEventListener('input', () => {
      busqueda = buscador.value.trim().toLowerCase();
      dibujar();
    });

    function dibujar() {
      cajaTabla.textContent = '';
      const filtrados = productos.filter((producto) => {
        if (!busqueda) return true;
        return `${producto.marca} ${producto.nombre}`.toLowerCase().includes(busqueda);
      });

      if (!filtrados.length) {
        cajaTabla.append(tablaVacia('No hay productos para mostrar.'));
        return;
      }

      const tabla = crear('table', 'tabla');
      const thead = crear('thead');
      const filaCab = crear('tr');
      ['Foto', 'Producto', 'USD', 'ARS', 'Stock', 'Estado', ''].forEach((titulo) => {
        filaCab.append(crear('th', titulo === 'USD' || titulo === 'ARS' ? 'num' : null, titulo));
      });
      thead.append(filaCab);
      if (thead) tabla.append(thead);

      const tbody = crear('tbody');
      filtrados.forEach((producto) => {
        const fila = crear('tr');

        const celdaFoto = crear('td', 'tabla__celda-producto');
        celdaFoto.dataset.etiqueta = 'Foto';
        const foto = crear('img', 'tabla__foto');
        foto.src = producto.imagen_url || PLACEHOLDER;
        foto.alt = '';
        celdaFoto.append(foto);

        const celdaProducto = crear('td', 'tabla__celda-producto');
        celdaProducto.dataset.etiqueta = 'Producto';
        const cajaProducto = crear('div', 'tabla__producto');
        const textos = crear('div');
        textos.append(crear('p', 'tabla__nombre', producto.nombre));
        textos.append(crear('p', 'tabla__marca', `${producto.marca}${producto.ml ? ` · ${producto.ml} ml` : ''}`));
        cajaProducto.append(textos);
        celdaProducto.append(cajaProducto);

        const celdaUSD = crear('td', 'num');
        celdaUSD.dataset.etiqueta = 'USD';
        celdaUSD.textContent = formatoPrecio(producto.precio_usd, 'USD');

        const celdaARS = crear('td', 'num');
        celdaARS.dataset.etiqueta = 'ARS';
        celdaARS.textContent = formatoPrecio(precioARS(producto, ctx.ajustes?.cotizacion || 1), 'ARS');

        const celdaStock = crear('td', 'num');
        celdaStock.dataset.etiqueta = 'Stock';
        celdaStock.textContent = producto.stock === null || producto.stock === undefined ? '—' : String(producto.stock);

        const celdaEstado = crear('td');
        celdaEstado.dataset.etiqueta = 'Estado';
        celdaEstado.append(
          estadoBadge(producto.activo ? 'Activo' : 'Inactivo', producto.activo ? 'estado-badge--ok' : ''),
          ' '
        );
        if (producto.es_tester) celdaEstado.append(estadoBadge('Tester', 'estado-badge--ok'));

        const celdaAcciones = crear('td');
        celdaAcciones.dataset.etiqueta = 'Acciones';
        const acciones = crear('div', 'tabla__acciones');
        acciones.append(
          boton('Editar', 'btn btn--chico', () => abrirFormulario(producto, cargar)),
          boton(producto.activo ? 'Desactivar' : 'Activar', 'btn btn--chico', async () => {
            try {
              const { error } = await supabase
                .from('productos')
                .update({ activo: !producto.activo })
                .eq('id', producto.id);
              if (error) throw error;
              avisar(producto.activo ? 'Producto desactivado.' : 'Producto activado.');
              await cargar();
            } catch (err) {
              avisar(mensajeError(err), true);
            }
          })
        );
        celdaAcciones.append(acciones);

        fila.append(celdaFoto, celdaProducto, celdaUSD, celdaARS, celdaStock, celdaEstado, celdaAcciones);
        tbody.append(fila);
      });
      tabla.append(tbody);
      cajaTabla.append(tabla);
    }

    async function cargar() {
      const { data, error } = await supabase.from('productos').select('*').order('marca').order('nombre');
      if (error) throw error;
      productos = data || [];
      dibujar();
    }

    await cargar();
  }
};
