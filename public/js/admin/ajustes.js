// Ajustes generales del sitio.
import { supabase } from '../supabase.js';
import { avisar, campo, crear, mensajeError } from './ui.js';

function entrada(valor, tipo = 'text') {
  const input = crear('input');
  input.type = tipo;
  if (valor !== null && valor !== undefined) input.value = valor;
  return input;
}

const MONOGRAMA = '../assets/logo/monograma.png';

async function prepararAvatar(archivo) {
  const bitmap = await createImageBitmap(archivo);
  const lado = Math.min(bitmap.width, bitmap.height);
  const escala = Math.min(1, 480 / lado);
  const final = Math.max(1, Math.round(lado * escala));
  const lienzo = document.createElement('canvas');
  lienzo.width = final;
  lienzo.height = final;
  const contexto = lienzo.getContext('2d');
  contexto.drawImage(
    bitmap,
    (bitmap.width - lado) / 2,
    (bitmap.height - lado) / 2,
    lado,
    lado,
    0,
    0,
    final,
    final
  );
  if (typeof bitmap.close === 'function') bitmap.close();
  const blob = await new Promise((resolver) => lienzo.toBlob(resolver, 'image/webp', 0.9));
  if (!blob) throw new Error('No se pudo procesar la imagen.');
  return blob;
}

async function subirAvatar(archivo, numero) {
  const blob = await prepararAvatar(archivo);
  const nombre = `hermano${numero}-${Date.now()}.webp`;
  const { error } = await supabase.storage
    .from('avatares')
    .upload(nombre, blob, { contentType: 'image/webp', upsert: false });
  if (error) throw error;
  return supabase.storage.from('avatares').getPublicUrl(nombre).data.publicUrl;
}

function campoFoto(numero, urlActual) {
  const vista = crear('img', 'subida-foto__avatar');
  vista.src = urlActual || MONOGRAMA;
  vista.alt = `Foto de perfil del hermano ${numero}`;

  const archivo = crear('input');
  archivo.type = 'file';
  archivo.accept = 'image/jpeg,image/png,image/webp';

  const estado = crear('span', 'nota', urlActual ? 'Foto guardada.' : 'Sin foto: se usa el monograma.');
  const caja = crear('div', 'subida-foto');
  caja.append(vista, archivo, estado);

  let urlNueva = '';
  archivo.addEventListener('change', async () => {
    const seleccion = archivo.files?.[0];
    if (!seleccion) return;
    if (seleccion.size > 6 * 1024 * 1024) {
      estado.textContent = 'La imagen supera los 6 MB.';
      archivo.value = '';
      return;
    }
    vista.src = URL.createObjectURL(seleccion);
    estado.textContent = 'Subiendo…';
    archivo.disabled = true;
    try {
      urlNueva = await subirAvatar(seleccion, numero);
      vista.src = urlNueva;
      estado.textContent = 'Foto subida. Guardá los ajustes para aplicarla.';
    } catch (err) {
      estado.textContent = mensajeError(err, 'No se pudo subir la foto.');
      vista.src = urlActual || MONOGRAMA;
    } finally {
      archivo.disabled = false;
    }
  });

  return {
    caja,
    urlNueva: () => urlNueva,
    limpiar() {
      urlNueva = '';
      estado.textContent = 'Foto guardada.';
    }
  };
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

    const usuario1Actual = (ajustes.hermano1_instagram || '').trim().toLowerCase();
    const usuario2Actual = (ajustes.hermano2_instagram || '').trim().toLowerCase();
    const foto1Actual =
      ajustes.hermano1_foto_url && (ajustes.hermano1_foto_usuario || '').toLowerCase() === usuario1Actual
        ? ajustes.hermano1_foto_url
        : '';
    const foto2Actual =
      ajustes.hermano2_foto_url && (ajustes.hermano2_foto_usuario || '').toLowerCase() === usuario2Actual
        ? ajustes.hermano2_foto_url
        : '';
    const foto1 = campoFoto(1, foto1Actual);
    const foto2 = campoFoto(2, foto2Actual);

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
      campo('Hermano 2 · Instagram', hermano2Instagram),
      campo('Hermano 1 · Foto de perfil', foto1.caja),
      campo('Hermano 2 · Foto de perfil', foto2.caja)
    );

    form.append(grillaDos, error, acciones);
    form.insertBefore(
      crear(
        'p',
        'nota',
        'El WhatsApp va con código de país y sin espacios. Ejemplo: 5491122334455. La foto de Instagram se guarda como copia en el sitio: si cambiás el usuario, subí una foto nueva.'
      ),
      error
    );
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

      const usuario1 = hermano1Instagram.value.trim().replace(/^@/, '');
      const usuario2 = hermano2Instagram.value.trim().replace(/^@/, '');
      const cambios = {
        cotizacion: cot,
        whatsapp: numero,
        cuotas_activas: cuotasActivas.checked,
        cuotas_cantidad: cantidad,
        texto_nosotros: textoNosotros.value.trim(),
        hermano1_nombre: hermano1Nombre.value.trim(),
        hermano1_instagram: usuario1,
        hermano2_nombre: hermano2Nombre.value.trim(),
        hermano2_instagram: usuario2
      };

      const nueva1 = foto1.urlNueva();
      if (nueva1) {
        cambios.hermano1_foto_url = nueva1;
        cambios.hermano1_foto_usuario = usuario1 || null;
      } else if (usuario1 !== (ajustes.hermano1_instagram || '')) {
        cambios.hermano1_foto_url = null;
        cambios.hermano1_foto_usuario = null;
      }

      const nueva2 = foto2.urlNueva();
      if (nueva2) {
        cambios.hermano2_foto_url = nueva2;
        cambios.hermano2_foto_usuario = usuario2 || null;
      } else if (usuario2 !== (ajustes.hermano2_instagram || '')) {
        cambios.hermano2_foto_url = null;
        cambios.hermano2_foto_usuario = null;
      }

      guardar.disabled = true;
      guardar.setAttribute('aria-busy', 'true');
      guardar.textContent = 'Guardando…';
      try {
        const { error: errorGuardado } = await supabase
          .from('ajustes')
          .update(cambios)
          .eq('id', 1);
        if (errorGuardado) throw errorGuardado;
        foto1.limpiar();
        foto2.limpiar();
        ajustes.hermano1_instagram = usuario1;
        ajustes.hermano2_instagram = usuario2;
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
