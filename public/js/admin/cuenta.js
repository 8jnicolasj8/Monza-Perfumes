// Mi cuenta: cada persona del panel cambia su propia contraseña.
import { supabase } from '../supabase.js';
import { avisar, campo, crear, mensajeError } from './ui.js';

function clave(autocompletar) {
  const input = crear('input');
  input.type = 'password';
  input.autocomplete = autocompletar;
  input.required = true;
  return input;
}

export default {
  async render(contenedor, ctx) {
    const email = ctx.usuario?.email || '';
    contenedor.textContent = '';

    const cab = crear('div', 'vista__cab');
    cab.append(
      crear('h1', null, 'Mi cuenta'),
      crear('p', 'vista__sub', 'Cambiá la contraseña provisoria por una tuya. Solo cambia la tuya.')
    );
    contenedor.append(cab);

    const panel = crear('div', 'panel panel--angosto');
    const form = crear('form', 'form-grilla');
    form.noValidate = true;

    const actual = clave('current-password');
    const nueva = clave('new-password');
    const repetir = clave('new-password');

    const error = crear('p', 'aviso-error');
    const guardar = crear('button', 'btn btn--lleno', 'Cambiar contraseña');
    guardar.type = 'submit';

    const acciones = crear('div', 'form-acciones');
    acciones.append(guardar);

    const correo = crear('input');
    correo.value = email;
    correo.readOnly = true;

    const grilla = crear('div', 'form-grilla form-grilla--2');
    grilla.append(
      campo('Email (no se puede cambiar)', correo),
      campo('Contraseña actual', actual),
      campo('Contraseña nueva', nueva),
      campo('Repetir la nueva', repetir)
    );

    form.append(grilla, error, crear('p', 'nota', 'Usá al menos 8 caracteres.'), acciones);
    panel.append(form);
    contenedor.append(panel);

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      error.textContent = '';

      if (nueva.value.length < 8) {
        error.textContent = 'La contraseña nueva debe tener al menos 8 caracteres.';
        return;
      }
      if (nueva.value !== repetir.value) {
        error.textContent = 'Las dos contraseñas nuevas no son iguales.';
        return;
      }
      if (nueva.value === actual.value) {
        error.textContent = 'La contraseña nueva debe ser distinta de la actual.';
        return;
      }

      guardar.disabled = true;
      guardar.setAttribute('aria-busy', 'true');
      guardar.textContent = 'Guardando…';
      try {
        if (!email) throw new Error('No se pudo leer el email de la sesión.');
        const { error: errorIngreso } = await supabase.auth.signInWithPassword({
          email,
          password: actual.value
        });
        if (errorIngreso) {
          if (/invalid login credentials/i.test(errorIngreso.message)) {
            throw new Error('La contraseña actual no es correcta.');
          }
          throw errorIngreso;
        }

        const { error: errorCambio } = await supabase.auth.updateUser({ password: nueva.value });
        if (errorCambio) {
          if (/different from the old password/i.test(errorCambio.message)) {
            throw new Error('La contraseña nueva debe ser distinta de la actual.');
          }
          if (/weak|at least/i.test(errorCambio.message)) {
            throw new Error('La contraseña nueva es muy débil. Usá al menos 8 caracteres.');
          }
          throw errorCambio;
        }

        form.reset();
        avisar('Contraseña cambiada. Guardala en un lugar seguro.');
      } catch (err) {
        error.textContent = mensajeError(err, 'No se pudo cambiar la contraseña.');
      } finally {
        guardar.disabled = false;
        guardar.removeAttribute('aria-busy');
        guardar.textContent = 'Cambiar contraseña';
      }
    });
  }
};
