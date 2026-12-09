// Comparaciones "Si te gusta este / Amarás este".
import { supabase } from '../supabase.js';
import { avisar, boton, campo, crear, mensajeError, tablaVacia } from './ui.js';

export default {
  async render(contenedor) {
    contenedor.textContent = '';
    let pares = [];
    let productos = [];

    const cab = crear('div', 'vista__cab');
    cab.append(crear('h1', null, 'Comparaciones'));
    cab.append(
      crear('p', 'vista__sub', 'Si no hay pares cargados, la sección no se muestra en la web.')
    );
    contenedor.append(cab);

    const panel = crear('div', 'panel panel--angosto');
    panel.append(crear('h2', 'panel__titulo', 'Nuevo par'));
    const form = crear('form', 'form-grilla');
    form.noValidate = true;

    const texto = crear('input');
    texto.type = 'text';
    texto.maxLength = 80;
    texto.placeholder = 'Ej.: perfumes dulces';
    const selector = crear('select');
    const orden = crear('input');
    orden.type = 'number';
    orden.min = '0';
    orden.step = '1';
    orden.value = '0';
    const error = crear('p', 'aviso-error');
    const agregar = crear('button', 'btn btn--chico', 'Agregar par');
    agregar.type = 'submit';
    const acciones = crear('div', 'form-acciones');
    acciones.append(agregar);

    const grilla = crear('div', 'form-grilla form-grilla--2');
    grilla.append(
      campo('Si te gusta (texto libre)', texto),
      campo('Amarás (producto)', selector),
      campo('Orden', orden)
    );
    form.append(grilla, error, acciones);
    panel.append(form);
    contenedor.append(panel);

    const caja = crear('div');
    contenedor.append(caja);

    function dibujar() {
      caja.textContent = '';
      if (!pares.length) {
        caja.append(tablaVacia('Todavía no hay comparaciones.'));
        return;
      }
      const tabla = crear('table', 'tabla');
      const thead = crear('thead');
      const filaCab = crear('tr');
      ['Si te gusta', 'Amarás', 'Orden', ''].forEach((titulo) => filaCab.append(crear('th', null, titulo)));
      thead.append(filaCab);
      tabla.append(thead);

      const tbody = crear('tbody');
      pares.forEach((par) => {
        const fila = crear('tr');

        const celdaTexto = crear('td');
        celdaTexto.dataset.etiqueta = 'Si te gusta';
        celdaTexto.textContent = par.si_te_gusta;

        const celdaProducto = crear('td');
        celdaProducto.dataset.etiqueta = 'Amarás';
        celdaProducto.textContent = par.producto ? `${par.producto.marca} ${par.producto.nombre}` : 'Producto eliminado';

        const celdaOrden = crear('td', 'num');
        celdaOrden.dataset.etiqueta = 'Orden';
        celdaOrden.textContent = String(par.orden);

        const celdaAcciones = crear('td');
        celdaAcciones.dataset.etiqueta = 'Acciones';
        const accionesFila = crear('div', 'tabla__acciones');
        accionesFila.append(
          boton('Eliminar', 'btn btn--chico btn--peligro', async () => {
            if (!window.confirm('¿Eliminar este par?')) return;
            try {
              const { error } = await supabase.from('comparaciones').delete().eq('id', par.id);
              if (error) throw error;
              avisar('Par eliminado.');
              await cargarPares();
            } catch (err) {
              avisar(mensajeError(err), true);
            }
          })
        );
        celdaAcciones.append(accionesFila);
        fila.append(celdaTexto, celdaProducto, celdaOrden, celdaAcciones);
        tbody.append(fila);
      });
      tabla.append(tbody);
      caja.append(tabla);
    }

    async function cargarPares() {
      const { data, error } = await supabase
        .from('comparaciones')
        .select('id, si_te_gusta, orden, producto_id, producto:productos(id, marca, nombre)')
        .order('orden')
        .order('id');
      if (error) throw error;
      pares = data || [];
      dibujar();
    }

    async function cargarProductos() {
      const { data, error } = await supabase
        .from('productos')
        .select('id, marca, nombre, activo')
        .order('marca')
        .order('nombre');
      if (error) throw error;
      productos = data || [];
      selector.textContent = '';
      const vacia = crear('option', null, 'Elegí un producto');
      vacia.value = '';
      selector.append(vacia);
      productos.forEach((producto) => {
        const opcion = crear('option', null, `${producto.marca} ${producto.nombre}${producto.activo ? '' : ' (inactivo)'}`);
        opcion.value = producto.id;
        selector.append(opcion);
      });
      orden.value = String(pares.reduce((maximo, par) => Math.max(maximo, Number(par.orden) || 0), 0) + 1);
    }

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      error.textContent = '';
      if (!texto.value.trim()) {
        error.textContent = 'Escribí el texto de "Si te gusta".';
        return;
      }
      if (!selector.value) {
        error.textContent = 'Elegí el producto que se recomienda.';
        return;
      }
      agregar.disabled = true;
      agregar.setAttribute('aria-busy', 'true');
      try {
        const { error: errorAlta } = await supabase.from('comparaciones').insert({
          si_te_gusta: texto.value.trim(),
          producto_id: selector.value,
          orden: Number(orden.value) || 0
        });
        if (errorAlta) throw errorAlta;
        texto.value = '';
        selector.value = '';
        avisar('Par agregado.');
        await cargarPares();
        await cargarProductos();
      } catch (err) {
        error.textContent = mensajeError(err);
      } finally {
        agregar.disabled = false;
        agregar.removeAttribute('aria-busy');
      }
    });

    await Promise.all([cargarPares(), cargarProductos()]);
  }
};
