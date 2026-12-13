// Devuelve la foto de perfil pública de una cuenta de Instagram.
// Instagram expone la foto en el Open Graph de la página cuando la visita
// un agente de vista previa (bots de WhatsApp, Twitter, etc.).
const USUARIO_VALIDO = /^[A-Za-z0-9._]{1,30}$/;
const AGENTES = [
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  'Twitterbot/1.0',
  'WhatsApp/2.23.20.0',
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
];

function sinFoto() {
  return {
    statusCode: 404,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*'
    },
    body: 'Sin foto de perfil'
  };
}

async function buscarFoto(usuario) {
  for (const agente of AGENTES) {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), 8000);
    try {
      const respuesta = await fetch(`https://www.instagram.com/${encodeURIComponent(usuario)}/`, {
        headers: {
          'User-Agent': agente,
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8'
        },
        redirect: 'follow',
        signal: control.signal
      });
      if (!respuesta.ok) continue;
      const html = await respuesta.text();
      const coincidencia = html.match(
        /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i
      );
      if (!coincidencia) continue;

      const foto = coincidencia[1].replaceAll('&amp;', '&');
      let host;
      try {
        host = new URL(foto).hostname;
      } catch {
        return null;
      }
      if (!/(^|\.)cdninstagram\.com$/i.test(host) && !/(^|\.)fbcdn\.net$/i.test(host)) {
        return null;
      }
      return foto;
    } catch {
      // Probamos con el siguiente agente.
    } finally {
      clearTimeout(temporizador);
    }
  }
  return null;
}

exports.handler = async (event) => {
  const usuario = String(event.queryStringParameters?.usuario || '')
    .trim()
    .replace(/^@/, '');
  if (!USUARIO_VALIDO.test(usuario)) return sinFoto();

  const foto = await buscarFoto(usuario);
  if (!foto) return sinFoto();

  return {
    statusCode: 302,
    headers: {
      Location: foto,
      // La URL del CDN de Instagram caduca, pero se renueva al volver a consultar.
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=86400',
      'Access-Control-Allow-Origin': '*'
    },
    body: ''
  };
};
