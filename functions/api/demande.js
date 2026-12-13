/* POST /api/demande — public : enregistre une demande de devis ou de contact dans D1 (table demandes). */
import { json, sha256 } from './_utils.js';

const LIM = { nom: 120, telephone: 40, email: 160, service: 160, lieu: 160, date_souhaitee: 10, message: 3000 };
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);

export async function onRequestPost({ request, env }){
  if (!env.DB) return json({ error: 'db_not_configured' }, 503);
  const b = await request.json().catch(() => null);
  if (!b) return json({ error: 'invalid' }, 400);
  // Anti-robots : champ piège rempli ou formulaire envoyé en moins de 3 secondes → on fait comme si tout allait bien.
  if (b.site_web || (Number(b.t) && Number(b.t) < 3000)) return json({ ok: true });
  const d = {};
  for (const k of Object.keys(LIM)) d[k] = clean(b[k], LIM[k]);
  if (!d.nom || !d.telephone || !d.service || !d.message) return json({ error: 'missing_fields' }, 400);
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return json({ error: 'bad_email' }, 400);
  if (d.date_souhaitee && !/^\d{4}-\d{2}-\d{2}$/.test(d.date_souhaitee)) d.date_souhaitee = '';
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const ipHash = (await sha256(ip + '|' + (env.AUTH_SECRET || 'neco'))).slice(0, 24);
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM demandes WHERE ip_hash = ? AND date > ?').bind(ipHash, since).first() || { n: 0 };
  if (n >= 5) return json({ error: 'too_many' }, 429);
  await env.DB.prepare(`INSERT INTO demandes (id, nom, telephone, email, service, lieu, date_souhaitee, message, statut, note, ip_hash, date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'nouveau', '', ?, ?)`)
    .bind(crypto.randomUUID(), d.nom, d.telephone, d.email, d.service, d.lieu, d.date_souhaitee, d.message, ipHash, new Date().toISOString()).run();
  return json({ ok: true });
}
