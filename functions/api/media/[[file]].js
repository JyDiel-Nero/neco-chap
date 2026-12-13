/* GET /api/media/<fichier> — sert une image stockée dans media/ du dépôt (public ou privé). */
import { ghHeaders, ghBranch, unb64 } from '../_utils.js';

const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf' };

export async function onRequestGet({ params, env, request }){
  const file = Array.isArray(params.file) ? params.file.join('/') : params.file;
  if (!file || !/^[A-Za-z0-9._-]+$/.test(file)) return new Response('Bad request', { status: 400 });
  const cache = caches.default, key = new Request(new URL('/api/media/' + file, request.url).toString());
  const hit = await cache.match(key).catch(() => null);
  if (hit) return hit;
  const ext = (file.split('.').pop() || '').toLowerCase();
  const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' };
  if (ext === 'svg') headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'";
  const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/contents/media/${file}?ref=${ghBranch(env)}`, { headers: ghHeaders(env) });
  if (!res.ok) return new Response('Not found', { status: 404 });
  const data = await res.json();
  let bytes = null;
  if (data.content) bytes = unb64(data.content);
  else if (data.sha){
    const b = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/git/blobs/${data.sha}`, { headers: ghHeaders(env) });
    if (b.ok) bytes = unb64((await b.json()).content);
  }
  if (!bytes) return new Response('Not found', { status: 404 });
  const out = new Response(bytes, { headers });
  try { await cache.put(key, out.clone()); } catch (e) {}
  return out;
}
