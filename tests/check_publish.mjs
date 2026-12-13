// Vérifie publication → lecture du contenu via une fausse API GitHub (accents, gros fichiers, cache).
const site = process.argv[2];
const store = {};
globalThis.caches = { default: { m: new Map(), async match(k){ return this.m.get(k.url)?.clone(); }, async put(k, r){ this.m.set(k.url, r); }, async delete(k){ this.m.delete(k.url); } } };
globalThis.fetch = async (url, o = {}) => {
  const path = decodeURIComponent(String(url).split('/contents/')[1] || '').split('?')[0];
  if (o.method === 'PUT'){ const b = JSON.parse(o.body); store[path] = b.content; return new Response('{}', { status: 201 }); }
  if (store[path]) return new Response(JSON.stringify({ sha: 'x', content: store[path] }));
  return new Response('', { status: 404 });
};
const { onRequestGet, onRequestPut } = await import(site + '/functions/api/content.js');
const { sign } = await import(site + '/functions/api/_utils.js');
const env = { GITHUB_TOKEN: 't', GITHUB_REPO: 'a/b', AUTH_SECRET: 's' };
const tok = await sign(Date.now() + 60000, 's');
const body = { site: { nom: 'NECO CHAP TOGO — Agoè', slogan: 'Propre ! œ 😀' }, big: 'é'.repeat(300000) };
let r = await onRequestGet({ env, request: new Request('http://x/api/content') });
console.log('vide:', JSON.stringify(await r.json()) === '{}');
r = await onRequestPut({ env, request: new Request('http://x/api/content', { method: 'PUT', headers: { Authorization: 'Bearer ' + tok }, body: JSON.stringify(body) }) });
console.log('publication:', r.status);
r = await onRequestPut({ env, request: new Request('http://x/api/content', { method: 'PUT', headers: { Authorization: 'Bearer faux' }, body: '{}' }) });
console.log('refus sans jeton:', r.status === 401);
r = await onRequestGet({ env, request: new Request('http://x/api/content') });
const got = await r.json();
console.log('relu identique:', JSON.stringify(got) === JSON.stringify(body));
