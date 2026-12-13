const AGENTES = [
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  'Twitterbot/1.0',
  'WhatsApp/2.23.20.0'
];

export default async (request) => {
  const usuario = new URL(request.url).searchParams.get('usuario') || 'danilomonzaa_';
  const salida = [];
  for (const agente of AGENTES) {
    try {
      const r = await fetch(`https://www.instagram.com/${encodeURIComponent(usuario)}/`, {
        headers: { 'User-Agent': agente, Accept: 'text/html' },
        redirect: 'follow'
      });
      const t = await r.text();
      salida.push({
        agente: agente.slice(0, 20),
        status: r.status,
        final: r.url.slice(0, 100),
        len: t.length,
        og: /<meta[^>]+property=["']og:image["']/i.test(t),
        title: t.match(/<title>([^<]*)<\/title>/i)?.[1]?.slice(0, 60) || null
      });
    } catch (e) {
      salida.push({ agente: agente.slice(0, 20), error: String(e).slice(0, 100) });
    }
  }
  return new Response(JSON.stringify(salida, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
};
