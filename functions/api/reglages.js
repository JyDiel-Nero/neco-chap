/* /api/reglages?cle=devis — administrateur : réglages privés (jamais publiés sur le site).
   GET → { valeur }   PUT { valeur } → enregistre */
import { json, requireAdmin } from './_utils.js';

const CLES = ['devis'];

async function guard(request, env){
  if (!await requireAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'db_not_configured' }, 503);
  const cle = new URL(request.url).searchParams.get('cle');
  if (!CLES.includes(cle)) return json({ error: 'bad_key' }, 400);
  return cle;
}

export async function onRequestGet({ request, env }){
  const cle = await guard(request, env); if (cle instanceof Response) return cle;
  const r = await env.DB.prepare('SELECT valeur FROM reglages WHERE cle = ?').bind(cle).first();
  return json({ valeur: r ? JSON.parse(r.valeur || 'null') : null });
}

export async function onRequestPut({ request, env }){
  const cle = await guard(request, env); if (cle instanceof Response) return cle;
  const b = await request.json().catch(() => null);
  if (!b || typeof b.valeur !== 'object') return json({ error: 'invalid' }, 400);
  const raw = JSON.stringify(b.valeur);
  if (raw.length > 500000) return json({ error: 'too_large' }, 413);
  await env.DB.prepare('INSERT INTO reglages (cle, valeur, modifie_le) VALUES (?, ?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur, modifie_le = excluded.modifie_le')
    .bind(cle, raw, new Date().toISOString()).run();
  return json({ ok: true });
}
