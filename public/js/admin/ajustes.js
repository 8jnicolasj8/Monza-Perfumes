// Ajustes generales del sitio.
import { supabase } from '../supabase.js';
import { avisar, campo, crear, mensajeError } from './ui.js';

function entrada(valor, tipo = 'text') {
  const input = crear('input');
  input.type = tipo;
  if (valor !== null && valor !== undefined) input.value = valor;
  return input;
}

export default {
  async render(contenedor, ctx) {
    const ajustes = ctx.ajustes || (await ctx.recargarAjustes());
    contenedor.textContent = '';

    const cab = crear('div', 'vista__cab');
    cab.append(crear('h1', null, 'Ajustes'));
    cab.append(
      crear('p', 'vista__sub', 'Estos datos se ven en la web: cotización, cuotas, WhatsApp y Quiénes somos.')
    );
    contenedor.append(cab);

    const panel = crear('div', 'panel panel--angosto');
    const form = crear('form', 'form-grilla');
    form.noValidate = true;

    const cotizacion = entrada(ajustes.cotizacion, 'number');
    cotizacion.min = '0.01';
    cotizacion.step = '0.01';
    cotizacion.required = true;

    const whatsapp = entrada(ajustes.whatsapp || '');
    whatsapp.placeholder = '5491122334455';

    const cuotasActivas = crear('input');
    cuotasActivas.type = 'checkbox';
    cuotasActivas.checked = Boolean(ajustes.cuotas_activas);

    const cuotasCantidad = entrada(ajustes.cuotas_cantidad, 'number');
    cuotasCantidad.min = '2';
    cuotasCantidad.max = '24';
    cuotasCantidad.step = '1';

    const textoNosotros = crear('textarea');
    textoNosotros.value = ajustes.texto_nosotros || '';

    const hermano1Nombre = entrada(ajustes.hermano1_nombre || '');
    const hermano1Instagram = entrada(ajustes.hermano1_instagram || '');
    hermano1Instagram.placeholder = 'usuario_sin_arroba';
    const hermano2Nombre = entrada(ajustes.hermano2_nombre || '');
    const hermano2Instagram = entrada(ajustes.hermano2_instagram || '');
    hermano2Instagram.placeholder = 'usuario_sin_arroba';

    const opcionCuotas = crear('label', 'check-linea');
    opcionCuotas.append(cuotasActivas, crear('span', null, 'Mostrar cuotas sin interés'));

    const error = crear('p', 'aviso-error');
    const guardar = crear('button', 'btn btn--lleno', 'Guardar ajustes');
    guardar.type = 'submit';

    const acciones = crear('div', 'form-acciones');
    acciones.append(guardar);

    const grillaDos = crear('div', 'form-grilla form-grilla--2');
    grillaDos.append(
      campo('Cotización (ARS por USD)', cotizacion),
      campo('WhatsApp (internacional, sin +)', whatsapp),
      campo('Cuotas activas', opcionCuotas),
      campo('Cantidad de cuotas', cuotasCantidad),
      campo('Texto de Quiénes somos', textoNosotros, 'campo--ancho'),
      campo('Hermano 1 · Nombre', hermano1Nombre),
      campo('Hermano 1 · Instagram', hermano1Instagram),
      campo('Hermano 2 · Nombre', hermano2Nombre),
      campo('Hermano 2 · Instagram', hermano2Instagram)
    );

    form.append(grillaDos, error, acciones);
    form.insertBefore(crear('p', 'nota', 'El WhatsApp va con código de país y sin espacios. Ejemplo: 5491122334455.'), error);
    panel.append(form);
    contenedor.append(panel);

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      error.textContent = '';
      const cot = Number(cotizacion.value);
      const cantidad = Number(cuotasCantidad.value);
      if (!Number.isFinite(cot) || cot <= 0) {
        error.textContent = 'La cotización debe ser mayor a 0.';
        return;
      }
      if (!Number.isInteger(cantidad) || cantidad < 2 || cantidad > 24) {
        error.textContent = 'La cantidad de cuotas debe estar entre 2 y 24.';
        return;
      }
      const numero = whatsapp.value.replace(/\s|\+|-/g, '');
      if (numero && !/^\d{8,15}$/.test(numero)) {
        error.textContent = 'El WhatsApp debe tener solo números (8 a 15 dígitos), sin +.';
        return;
      }

      guardar.disabled = true;
      guardar.setAttribute('aria-busy', 'true');
      guardar.textContent = 'Guardando…';
      try {
        const { error: errorGuardado } = await supabase
          .from('ajustes')
          .update({
            cotizacion: cot,
            whatsapp: numero,
            cuotas_activas: cuotasActivas.checked,
            cuotas_cantidad: cantidad,
            texto_nosotros: textoNosotros.value.trim(),
            hermano1_nombre: hermano1Nombre.value.trim(),
            hermano1_instagram: hermano1Instagram.value.trim().replace(/^@/, ''),
            hermano2_nombre: hermano2Nombre.value.trim(),
            hermano2_instagram: hermano2Instagram.value.trim().replace(/^@/, '')
          })
          .eq('id', 1);
        if (errorGuardado) throw errorGuardado;
        await ctx.recargarAjustes();
        avisar('Ajustes guardados.');
      } catch (err) {
        error.textContent = mensajeError(err);
      } finally {
        guardar.disabled = false;
        guardar.removeAttribute('aria-busy');
        guardar.textContent = 'Guardar ajustes';
      }
    });
  }
};
