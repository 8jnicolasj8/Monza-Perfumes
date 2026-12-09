import { supabase } from '../supabase.js';

export async function esAdmin(userId) {
  const { data, error } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function iniciarSesion(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/invalid login credentials/i.test(error.message)) {
      throw new Error('Email o contraseña incorrectos.');
    }
    throw error;
  }
  const autorizado = await esAdmin(data.user.id);
  if (!autorizado) {
    await supabase.auth.signOut();
    throw new Error('Esta cuenta no tiene acceso al panel.');
  }
  return data.user;
}

export async function sesionActual() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const usuario = data?.session?.user;
  if (!usuario) return null;
  const autorizado = await esAdmin(usuario.id);
  if (!autorizado) {
    await supabase.auth.signOut();
    return null;
  }
  return usuario;
}

export async function cerrarSesion() {
  await supabase.auth.signOut();
}
