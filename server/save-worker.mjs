// A letterbox for the saves of Descension, as a Cloudflare Worker. One device leaves the text of a save and is given a code of eight signs; whoever
// has the code can read the text for a day, then it is gone. It knows nothing else: no accounts, no names, no addresses.
const SIGNS = '23456789ABCDEFGHJKMNPQRSTVWXYZ', DAY = 86400, MOST = 65536;   // no 0 O 1 I L U: they are taken for one another
const HEAD = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' };
const say = (status, text) => new Response(text, { status, headers: HEAD });
function newCode() {   // every sign equally likely
  let s = ''; while (s.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 240 && s.length < 8) s += SIGNS[b % 30];
  return s;
}
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...HEAD, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type' } });
    if (req.method === 'POST' && path === '/') {
      if (+req.headers.get('content-length') > MOST) return say(413, 'too long');
      const text = await req.text();
      if (text.length > MOST) return say(413, 'too long');
      if (!/^DESCENSION\d\.[A-Za-z0-9+/]+\.[0-9a-z]+\.$/.test(text)) return say(400, 'this is not a save');   // it is no place for anything else
      const code = newCode(); await env.SAVES.put(code, text, { expirationTtl: DAY }); return say(201, code);
    }
    const m = /^\/([2-9A-HJ-NP-Z]{8})$/.exec(path), text = req.method === 'GET' && m ? await env.SAVES.get(m[1]) : null;
    return text ? say(200, text) : say(404, 'nothing lies here');
  }
};
