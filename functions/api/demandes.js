/* /api/demandes — administrateur : liste, suivi et suppression des demandes reçues.
   GET                         → { demandes: [...] }
   PATCH ?id=…  { statut, note } → met à jour
   DELETE ?id=…                → supprime */
import { json, requireAdmin } from './_utils.js';

const STATUTS = ['nouveau', 'en_cours', 'traite'];

async function guard(request, env){
  if (!await requireAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'db_not_configured' }, 503);
  return null;
}

export async function onRequestGet({ request, env }){
  const g = await guard(request, env); if (g) return g;
  const { results } = await env.DB.prepare('SELECT id, nom, telephone, email, service, lieu, date_souhaitee, message, statut, note, date FROM demandes ORDER BY date DESC LIMIT 1000').all();
  return json({ demandes: results || [] });
}

export async function onRequestPatch({ request, env }){
  const g = await guard(request, env); if (g) return g;
  const id = new URL(request.url).searchParams.get('id');
  const b = await request.json().catch(() => ({}));
  if (!id) return json({ error: 'missing_id' }, 400);
  if (b.statut !== undefined && !STATUTS.includes(b.statut)) return json({ error: 'bad_status' }, 400);
  const cur = await env.DB.prepare('SELECT statut, note FROM demandes WHERE id = ?').bind(id).first();
  if (!cur) return json({ error: 'not_found' }, 404);
  await env.DB.prepare('UPDATE demandes SET statut = ?, note = ? WHERE id = ?')
    .bind(b.statut ?? cur.statut, String(b.note ?? cur.note).slice(0, 2000), id).run();
  return json({ ok: true });
}

export async function onRequestDelete({ request, env }){
  const g = await guard(request, env); if (g) return g;
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'missing_id' }, 400);
  await env.DB.prepare('DELETE FROM demandes WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
