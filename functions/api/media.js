/* POST /api/media — administrateur : reçoit une image (data URL, déjà compressée par l'administration),
   la commite dans media/ du dépôt et renvoie son adresse /api/media/<fichier>. */
import { requireAdmin, json, ghPutFile, ghReady } from './_utils.js';

const MAX_BYTES = 8 * 1024 * 1024;
const OK_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'pdf'];

export async function onRequestPost({ request, env }){
  if (!await requireAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  if (!ghReady(env)) return json({ error: 'github_not_configured' }, 503);
  const { dataUrl, ext } = await request.json().catch(() => ({}));
  const m = /^data:[^;]+;base64,(.+)$/.exec(dataUrl || '');
  if (!m) return json({ error: 'invalid_data_url' }, 400);
  if (m[1].length * 0.75 > MAX_BYTES) return json({ error: 'too_large' }, 413);
  const e = String(ext || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!OK_EXT.includes(e)) return json({ error: 'bad_type' }, 400);
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${e}`;
  const ok = await ghPutFile(env, `media/${name}`, m[1], "Administration : ajout d'une image");
  if (!ok) return json({ error: 'github_error' }, 502);
  return json({ url: `/api/media/${name}` });
}
