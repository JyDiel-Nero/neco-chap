/* /api/content — contenu du site, stocké dans le dépôt GitHub (data/content.json).
   Chaque publication depuis l'administration est un commit : historique complet, retour en arrière possible.
   GET : public — contenu publié ({} si rien n'est encore publié)
   PUT : administrateur — publie le contenu */
import { requireAdmin, json, ghPutFile, ghContentsUrl, ghHeaders, ghBranch, ghReady, b64utf8, unb64 } from './_utils.js';

const PATH = 'data/content.json';
const cacheKeyFor = url => new Request(new URL('/api/content', url).toString(), { method: 'GET' });

/* Lecture du contenu publié (utilisée aussi par les pages pour l'aperçu de partage). */
export async function loadPublished(env, requestUrl){
  if (!ghReady(env)) return {};
  const cache = caches.default, key = cacheKeyFor(requestUrl);
  const hit = await cache.match(key).catch(() => null);
  if (hit) return hit.json().catch(() => ({}));
  const res = await fetch(ghContentsUrl(env, PATH) + '?ref=' + ghBranch(env), { headers: ghHeaders(env) });
  if (!res.ok) return {};
  const data = await res.json();
  let text = '';
  if (data.content) text = new TextDecoder().decode(unb64(data.content));
  else if (data.sha){   // fichier de plus de 1 Mo : lecture du blob
    const b = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/git/blobs/${data.sha}`, { headers: ghHeaders(env) });
    if (b.ok) text = new TextDecoder().decode(unb64((await b.json()).content));
  }
  let obj = {};
  try { obj = JSON.parse(text); } catch (e) { return {}; }
  try { await cache.put(key, new Response(JSON.stringify(obj), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 's-maxage=30' } })); } catch (e) {}
  return obj;
}

export async function onRequestGet({ env, request }){
  return json(await loadPublished(env, request.url), 200, { 'Cache-Control': 'no-cache' });
}

export async function onRequestPut({ request, env }){
  if (!await requireAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  if (!ghReady(env)) return json({ error: 'github_not_configured' }, 503);
  const body = await request.text();
  let obj;
  try { obj = JSON.parse(body); } catch (e) { return json({ error: 'invalid_json' }, 400); }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return json({ error: 'invalid_content' }, 400);
  const ok = await ghPutFile(env, PATH, b64utf8(JSON.stringify(obj, null, 1)), "Administration : mise à jour du contenu du site");
  if (ok){ try { await caches.default.delete(cacheKeyFor(request.url)); } catch (e) {} }
  return json({ ok }, ok ? 200 : 502);
}
