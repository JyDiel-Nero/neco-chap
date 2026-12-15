/* /api/devis — administrateur : devis enregistrés dans D1.
   GET              → { devis: [ {id, numero, statut, client, objet, total, cree_le, modifie_le} ] }
   GET ?id=…        → { devis: {…, data} }
   POST  { data, demande_id }  → crée (numéro attribué : PRÉFIXE-ANNÉE-001) → { devis }
   PUT ?id=…  { data, statut } → met à jour
   DELETE ?id=…     → supprime */
import { json, requireAdmin } from './_utils.js';

const STATUTS = ['brouillon', 'envoye', 'accepte', 'refuse'];
const MAX = 200000;

async function guard(request, env){
  if (!await requireAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'db_not_configured' }, 503);
  return null;
}
const now = () => new Date().toISOString();
const resume = d => ({
  client: String((d.client && (d.client.societe || d.client.nom)) || '').slice(0, 200),
  objet: String(d.objet || '').slice(0, 300),
  total: Math.round(Number(d.totalTTC) || 0)
});
const prefixOf = p => (String(p || 'DEV').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'DEV');

async function nextNumero(env, prefix){
  const year = new Date().getFullYear(), base = `${prefixOf(prefix)}-${year}-`;
  const row = await env.DB.prepare('SELECT numero FROM devis WHERE numero LIKE ? ORDER BY numero DESC LIMIT 1').bind(base + '%').first();
  const n = row ? (parseInt(String(row.numero).slice(base.length), 10) || 0) + 1 : 1;
  return base + String(n).padStart(3, '0');
}

export async function onRequestGet({ request, env }){
  const g = await guard(request, env); if (g) return g;
  const id = new URL(request.url).searchParams.get('id');
  if (id){
    const r = await env.DB.prepare('SELECT * FROM devis WHERE id = ?').bind(id).first();
    if (!r) return json({ error: 'not_found' }, 404);
    r.data = JSON.parse(r.data || '{}');
    return json({ devis: r });
  }
  const { results } = await env.DB.prepare('SELECT id, numero, statut, client, objet, total, demande_id, cree_le, modifie_le FROM devis ORDER BY cree_le DESC LIMIT 2000').all();
  return json({ devis: results || [] });
}

export async function onRequestPost({ request, env }){
  const g = await guard(request, env); if (g) return g;
  const b = await request.json().catch(() => null);
  if (!b || typeof b.data !== 'object') return json({ error: 'invalid' }, 400);
  const raw = JSON.stringify(b.data);
  if (raw.length > MAX) return json({ error: 'too_large' }, 413);
  const id = crypto.randomUUID(), t = now(), s = resume(b.data);
  for (let i = 0; i < 4; i++){
    const numero = await nextNumero(env, b.prefixe);
    const data = Object.assign({}, b.data, { numero });
    try {
      await env.DB.prepare(`INSERT INTO devis (id, numero, statut, client, objet, total, data, demande_id, cree_le, modifie_le) VALUES (?, ?, 'brouillon', ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, numero, s.client, s.objet, s.total, JSON.stringify(data), String(b.demande_id || '').slice(0, 64), t, t).run();
      return json({ devis: { id, numero, statut: 'brouillon', client: s.client, objet: s.objet, total: s.total, demande_id: b.demande_id || '', cree_le: t, modifie_le: t, data } });
    } catch (e){ if (!/UNIQUE/i.test(String(e))) throw e; }   // numéro pris entre-temps : on réessaie
  }
  return json({ error: 'numero_conflict' }, 409);
}

export async function onRequestPut({ request, env }){
  const g = await guard(request, env); if (g) return g;
  const id = new URL(request.url).searchParams.get('id');
  const b = await request.json().catch(() => null);
  if (!id || !b || typeof b.data !== 'object') return json({ error: 'invalid' }, 400);
  if (b.statut !== undefined && !STATUTS.includes(b.statut)) return json({ error: 'bad_status' }, 400);
  const cur = await env.DB.prepare('SELECT numero, statut FROM devis WHERE id = ?').bind(id).first();
  if (!cur) return json({ error: 'not_found' }, 404);
  const data = Object.assign({}, b.data, { numero: cur.numero });   // le numéro ne change jamais
  const raw = JSON.stringify(data);
  if (raw.length > MAX) return json({ error: 'too_large' }, 413);
  const s = resume(data), t = now();
  await env.DB.prepare('UPDATE devis SET statut = ?, client = ?, objet = ?, total = ?, data = ?, modifie_le = ? WHERE id = ?')
    .bind(b.statut ?? cur.statut, s.client, s.objet, s.total, raw, t, id).run();
  return json({ ok: true, modifie_le: t });
}

export async function onRequestDelete({ request, env }){
  const g = await guard(request, env); if (g) return g;
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'missing_id' }, 400);
  await env.DB.prepare('DELETE FROM devis WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
