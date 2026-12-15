/* Administration — éditeur de devis (base D1 via /api/devis et /api/reglages ; appareil seul en mode démonstration). */
import { esc, clone, md, fmtDate, visibleServices } from './common.js';
import { totals, fmtMoney, fmtNum, enLettres, entrepriseFromSite, docDevis } from './pdf.js';

let H;   // outils fournis par admin.js : { $, $$, ic, api, toast, confirmBox, isDemo, getDraft, upload, openWin, writeWin, rerender }
export function initDevis(helpers){ H = helpers; }

const ST = { brouillon: 'Brouillon', envoye: 'Envoyé', accepte: 'Accepté', refuse: 'Refusé' };
const UNITES = ['forfait', 'pièce', 'article', 'm²', 'heure', 'jour', 'passage', 'mois', 'kg', 'lot'];
const today = () => new Date().toISOString().slice(0, 10);
const getP = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
function setP(o, p, v){ const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] = a[k] ?? {}), o); t[last] = v; }

let tab = 'liste';          // liste | edition | parametres
let list = null;            // tableau | 'nodb' | 'err'
let reg = null;             // réglages
let regDirty = false;
let cur = null;             // { id, numero, statut, data }
let curDirty = false;
let q = '', fst = 'tous';

const DEMO_L = 'neco-devis-demo', DEMO_R = 'neco-devis-reglages';

/* ---------- Réglages par défaut (rien d'inventé : les prix sont à remplir) ---------- */
function defaultReg(){
  const c = H.getDraft();
  return {
    entreprise: entrepriseFromSite(c), devise: 'FCFA', prefixe: 'DEV', validite: 30,
    tva: { appliquer: false, taux: 18 }, acompte: 0, signataire: 'La Direction',
    conditions: "- Les prestations sont réalisées aux dates convenues avec le client.\n- Tout travail supplémentaire fera l'objet d'un devis complémentaire.\n- Le devis signé avec la mention « Bon pour accord » vaut commande.",
    paiement: '', notes: '',
    catalogue: visibleServices(c).map(s => ({ designation: s.titre, description: '', unite: 'forfait', prix: '' }))
  };
}

/* ---------- Données ---------- */
async function loadReg(){
  if (reg) return reg;
  if (H.isDemo()){
    try { reg = JSON.parse(localStorage.getItem(DEMO_R) || 'null'); } catch (e) {}
  } else {
    try { const r = await H.api('/api/reglages?cle=devis'); if (r.ok) reg = (await r.json()).valeur; } catch (e) {}
  }
  const def = defaultReg();
  reg = reg ? Object.assign(def, reg, { entreprise: Object.assign(def.entreprise, reg.entreprise || {}), tva: Object.assign(def.tva, reg.tva || {}) }) : def;
  return reg;
}
async function saveReg(){
  if (H.isDemo()){ localStorage.setItem(DEMO_R, JSON.stringify(reg)); regDirty = false; H.toast('Paramètres enregistrés sur cet appareil', 'ok'); return H.rerender(); }
  const r = await H.api('/api/reglages?cle=devis', { method: 'PUT', body: JSON.stringify({ valeur: reg }) });
  if (r.ok){ regDirty = false; H.toast('Paramètres enregistrés', 'ok'); }
  else H.toast(r.status === 503 ? 'Base D1 non reliée (voir le guide).' : "Échec de l'enregistrement", 'err');
  H.rerender();
}
const demoList = () => { try { return JSON.parse(localStorage.getItem(DEMO_L) || '[]'); } catch (e) { return []; } };
async function loadList(){
  await Promise.resolve();   // toujours après l'affichage en cours
  if (H.isDemo()){ list = demoList(); return H.rerender(); }
  try {
    const r = await H.api('/api/devis');
    list = r.status === 503 ? 'nodb' : r.ok ? (await r.json()).devis || [] : 'err';
  } catch (e){ list = 'err'; }
  H.rerender();
}
async function openDevis(id){
  if (H.isDemo()){ const d = demoList().find(x => x.id === id); if (d){ cur = clone(d); tab = 'edition'; curDirty = false; H.rerender(); } return; }
  const r = await H.api('/api/devis?id=' + encodeURIComponent(id));
  if (!r.ok) return H.toast('Devis introuvable', 'err');
  const d = (await r.json()).devis;
  cur = { id: d.id, numero: d.numero, statut: d.statut, demande_id: d.demande_id, data: d.data };
  tab = 'edition'; curDirty = false; H.rerender();
}
function blank(){
  const r = reg;
  return { date: today(), validite: r.validite, objet: '', lieu: '', devise: r.devise || 'FCFA',
    client: { nom: '', societe: '', adresse: '', telephone: '', email: '' },
    lignes: [], remise: { type: '%', valeur: 0 }, tva: clone(r.tva), acompte: r.acompte,
    conditions: r.conditions, paiement: r.paiement, notes: r.notes, signataire: r.signataire, entreprise: clone(r.entreprise) };
}
export async function newDevis(fromDemande){
  await loadReg();
  const d = blank();
  if (fromDemande){
    const m = fromDemande;
    Object.assign(d.client, { nom: m.nom || '', telephone: m.telephone || '', email: m.email || '', adresse: m.lieu || '' });
    d.objet = m.service || ''; d.lieu = m.lieu || '';
    d.notes = '';
    d._demande = m.message || '';
  }
  cur = { id: null, numero: '', statut: 'brouillon', demande_id: fromDemande ? fromDemande.id : '', data: d };
  tab = 'edition'; curDirty = true;
  location.hash = 'devis';
  H.rerender();
}
async function saveCur(){
  const d = cur.data; d.totalTTC = totals(d).ttc;
  if (H.isDemo()){
    const all = demoList();
    if (!cur.id){
      const y = new Date().getFullYear(), base = `${(reg.prefixe || 'DEV').toUpperCase()}-${y}-`;
      const n = all.filter(x => String(x.numero).startsWith(base)).length + 1;
      cur.id = 'demo-' + Date.now(); cur.numero = base + String(n).padStart(3, '0'); cur.cree_le = new Date().toISOString();
    }
    d.numero = cur.numero;
    const row = { ...clone(cur), client: d.client.societe || d.client.nom, objet: d.objet, total: d.totalTTC, modifie_le: new Date().toISOString() };
    const i = all.findIndex(x => x.id === cur.id); i >= 0 ? all.splice(i, 1, row) : all.unshift(row);
    localStorage.setItem(DEMO_L, JSON.stringify(all)); list = all; curDirty = false; renderBarOnly(); return true;
  }
  let r;
  if (!cur.id) r = await H.api('/api/devis', { method: 'POST', body: JSON.stringify({ data: d, prefixe: reg.prefixe, demande_id: cur.demande_id }) });
  else r = await H.api('/api/devis?id=' + encodeURIComponent(cur.id), { method: 'PUT', body: JSON.stringify({ data: d, statut: cur.statut }) });
  if (!r.ok){ H.toast(r.status === 503 ? 'Base D1 non reliée (voir le guide).' : "Échec de l'enregistrement du devis", 'err'); return false; }
  if (!cur.id){ const x = (await r.json()).devis; cur.id = x.id; cur.numero = x.numero; d.numero = x.numero; }
  curDirty = false; list = null; renderBarOnly(); return true;
}

/* ---------- Champs ---------- */
function inp(root, path, label, o = {}){
  const obj = root === 'dv' ? cur.data : reg;
  const v = getP(obj, path);
  const id = `${root}_${path.replace(/\./g, '_')}`;
  const attrs = `id="${id}" data-${root}="${path}"${o.num ? ' data-num="1"' : ''}`;
  const lab = `<label for="${id}">${esc(label)}</label>`;
  const help = o.help ? `<small class="help">${o.help}</small>` : '';
  if (o.t === 'bool') return `<div class="fld fld-bool"><label class="sw"><input type="checkbox" ${attrs} data-bool="1"${v ? ' checked' : ''}><span></span>${esc(label)}</label>${help}</div>`;
  if (o.t === 'area') return `<div class="fld full">${lab}<textarea ${attrs} rows="${o.rows || 3}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(v)}</textarea>${help}</div>`;
  if (o.t === 'select') return `<div class="fld">${lab}<select ${attrs}>${o.opts.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${help}</div>`;
  if (o.t === 'image') return `<div class="fld full">${lab}<div class="imgf">${v ? `<img src="${esc(v)}" alt="">` : `<div class="noimg">${H.ic('image')}</div>`}<div class="imgc"><input ${attrs} value="${esc(v)}" placeholder="Laisser vide pour le logo redessiné"><div class="row"><label class="b small">${H.ic('upload')} Téléverser<input type="file" accept="image/*" data-${root}-upload="${path}" hidden></label></div>${help}</div></div></div>`;
  return `<div class="fld${o.full ? ' full' : ''}">${lab}<input ${attrs} type="${o.num ? 'number' : o.t || 'text'}"${o.num ? ` step="${o.step || 'any'}" min="0" inputmode="decimal"` : ''} value="${esc(v ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${help}</div>`;
}
const entFields = root => {
  const p = root === 'dv' ? 'entreprise.' : 'entreprise.';
  return `<div class="grid">${inp(root, p + 'nom', 'Nom')}${inp(root, p + 'activite', 'Activité')}${inp(root, p + 'slogan', 'Slogan', { full: true })}
    ${inp(root, p + 'adresse', 'Adresse')}${inp(root, p + 'repere', 'Repère')}${inp(root, p + 'telephone', 'Téléphone', { t: 'tel' })}${inp(root, p + 'whatsapp', 'WhatsApp (228…)', { t: 'tel' })}
    ${inp(root, p + 'email', 'E-mail', { t: 'email' })}${inp(root, p + 'site', 'Site internet')}${inp(root, p + 'formeJuridique', 'Forme juridique')}${inp(root, p + 'rccm', 'RCCM')}${inp(root, p + 'nif', 'NIF')}
    ${inp(root, p + 'logo', 'Logo sur le devis (facultatif)', { t: 'image', help: "Sans logo, le logo redessiné et le nom sont utilisés." })}</div>`;
};

/* ---------- Rendu ---------- */
const head = (t, sub) => `<header class="ph"><h1>${esc(t)}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</header>`;
const tabs = () => `<div class="tabs" style="margin-bottom:16px;display:inline-flex"><button class="${tab !== 'parametres' ? 'on' : ''}" data-act="dv-tab" data-v="liste">${H.ic('receipt')} Mes devis</button><button class="${tab === 'parametres' ? 'on' : ''}" data-act="dv-tab" data-v="parametres">${H.ic('settings')} Paramètres des devis</button></div>`;

export function renderDevis(){
  if (!reg){ loadReg().then(() => H.rerender()); return head('Devis') + '<section class="card"><p class="muted">Chargement…</p></section>'; }
  if (tab === 'edition' && cur) return renderEditor();
  if (tab === 'parametres') return renderParams();
  if (list === null){ loadList(); return head('Devis') + tabs() + '<section class="card"><p class="muted">Chargement…</p></section>'; }
  const h = head('Devis', 'Créez, enregistrez et téléchargez vos devis en PDF, aux couleurs du site.') + tabs();
  if (list === 'nodb') return h + `<section class="card"><p>La base D1 n'est pas encore reliée au site, ou la table des devis n'existe pas. Exécutez à nouveau <code>schema.sql</code> dans la console D1 (les tables existantes ne sont pas modifiées).</p></section>`;
  if (list === 'err') return h + `<section class="card"><p>Impossible de charger les devis. <button class="b small" data-act="dv-reload">Réessayer</button></p></section>`;
  const items = list.filter(d => (fst === 'tous' || d.statut === fst) && (!q || `${d.numero} ${d.client} ${d.objet}`.toLowerCase().includes(q.toLowerCase())));
  const sum = k => list.filter(d => d.statut === k).reduce((a, d) => a + (Number(d.total) || 0), 0);
  return h + `${H.isDemo() ? `<div class="alert" style="margin-bottom:14px">Mode démonstration : les devis sont gardés sur cet appareil seulement.</div>` : ''}
    <div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><b>${list.length}</b><span>Devis</span></div><div class="stat"><b style="font-size:1.3rem">${esc(fmtMoney(sum('envoye'), reg.devise))}</b><span>En attente de réponse</span></div><div class="stat"><b style="font-size:1.3rem">${esc(fmtMoney(sum('accepte'), reg.devise))}</b><span>Acceptés</span></div></div>
    <div class="toolbar"><div class="row"><input class="search" type="search" placeholder="Rechercher (numéro, client, objet)" value="${esc(q)}" data-dvq="1"><select data-dvst="1"><option value="tous">Tous les statuts</option>${Object.entries(ST).map(([k, t]) => `<option value="${k}"${fst === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <button class="b primary" data-act="dv-new">${H.ic('plus')} Nouveau devis</button></div>
    ${items.length ? `<section class="card" style="padding:6px 0"><table class="dvt"><thead><tr><th>Numéro</th><th>Client</th><th>Objet</th><th class="r">Total</th><th>Statut</th><th>Date</th></tr></thead><tbody>
      ${items.map(d => `<tr data-act="dv-open" data-id="${esc(d.id)}" tabindex="0"><td><b>${esc(d.numero)}</b></td><td>${esc(d.client || '—')}</td><td class="muted">${esc(d.objet || '')}</td><td class="r"><b>${esc(fmtMoney(d.total, reg.devise))}</b></td><td><span class="st ${esc(d.statut)}">${ST[d.statut] || d.statut}</span></td><td class="muted">${esc(fmtDate(String(d.cree_le || '').slice(0, 10)))}</td></tr>`).join('')}
    </tbody></table></section>` : `<section class="card"><p class="muted">${list.length ? 'Aucun devis ne correspond.' : 'Aucun devis pour le moment. Cliquez sur « Nouveau devis », ou ouvrez une demande reçue et cliquez sur « Créer un devis ».'}</p></section>`}`;
}

function renderParams(){
  return head('Devis', "Ces informations sont reprises sur chaque nouveau devis. Elles restent privées : elles ne sont jamais publiées sur le site.") + tabs() +
    `<section class="card"><h2>${H.ic('building-2')} Identité et coordonnées de l'entreprise</h2><p class="muted small">Pré-remplies à partir du site. <button class="lnk" data-act="dv-regsite">Reprendre les informations du site</button></p>${entFields('rg')}</section>
    <section class="card"><h2>${H.ic('settings')} Réglages</h2><div class="grid">
      ${inp('rg', 'devise', 'Devise', { ph: 'FCFA' })}${inp('rg', 'prefixe', 'Préfixe des numéros', { help: 'Ex. DEV → DEV-2026-001.' })}
      ${inp('rg', 'validite', 'Validité (jours)', { num: true, step: 1 })}${inp('rg', 'acompte', 'Acompte par défaut (%)', { num: true, step: 1 })}
      ${inp('rg', 'tva.appliquer', 'Appliquer la TVA par défaut', { t: 'bool', help: "À activer seulement si l'entreprise est assujettie à la TVA." })}${inp('rg', 'tva.taux', 'Taux de TVA (%)', { num: true })}
      ${inp('rg', 'signataire', 'Signataire', { ph: 'La Direction' })}</div></section>
    <section class="card"><h2>${H.ic('file-text')} Textes par défaut</h2><div class="grid">
      ${inp('rg', 'conditions', 'Conditions', { t: 'area', rows: 5 })}${inp('rg', 'paiement', 'Modalités de paiement', { t: 'area', ph: 'Ex. Espèces, Mobile Money, virement…' })}${inp('rg', 'notes', 'Note en bas de devis (facultatif)', { t: 'area' })}</div></section>
    <section class="card"><h2>${H.ic('list-plus')} Catalogue des prestations</h2><p class="muted small">Vos prestations habituelles et leurs prix, à insérer en un clic dans un devis. Laissez le prix vide s'il varie.</p>
      ${catRows()}<button class="b small" data-act="dv-catadd">${H.ic('plus')} Ajouter une prestation</button></section>
    <div class="row" style="position:sticky;bottom:12px"><button class="b primary" data-act="dv-regsave"${regDirty ? '' : ' disabled'}>${H.ic('save')} Enregistrer les paramètres</button>${regDirty ? '<span class="pill warn">Non enregistré</span>' : ''}</div>`;
}
const catRows = () => `<div class="lines">${(reg.catalogue || []).map((l, i) => `<div class="line cat"><div class="fld"><label>Prestation</label><input data-rg="catalogue.${i}.designation" value="${esc(l.designation)}"></div>
  <div class="fld"><label>Unité</label><input data-rg="catalogue.${i}.unite" value="${esc(l.unite)}" list="unites"></div><div class="fld"><label>Prix (${esc(reg.devise)})</label><input data-rg="catalogue.${i}.prix" data-num="1" type="number" min="0" step="any" value="${esc(l.prix ?? '')}"></div>
  <div class="ltools"><button data-act="dv-catdel" data-i="${i}" class="danger" title="Supprimer">${H.ic('trash-2')}</button></div>
  <div class="fld full"><input data-rg="catalogue.${i}.description" value="${esc(l.description || '')}" placeholder="Détail (facultatif)"></div></div>`).join('') || '<p class="muted small">Aucune prestation.</p>'}</div><datalist id="unites">${UNITES.map(u => `<option value="${u}">`).join('')}</datalist>`;

function lineRows(){
  const d = cur.data, t = totals(d);
  return `<div class="lines">${t.lignes.map((l, i) => `<div class="line"><div class="fld"><label>Désignation</label><input data-dv="lignes.${i}.designation" value="${esc(l.designation)}"></div>
    <div class="fld"><label>Qté</label><input data-dv="lignes.${i}.quantite" data-num="1" type="number" min="0" step="any" inputmode="decimal" value="${esc(l.quantite ?? '')}"></div>
    <div class="fld"><label>Unité</label><input data-dv="lignes.${i}.unite" value="${esc(l.unite || '')}" list="unites"></div>
    <div class="fld"><label>Prix unitaire</label><input data-dv="lignes.${i}.prix" data-num="1" type="number" min="0" step="any" inputmode="decimal" value="${esc(l.prix ?? '')}"${l.prix === '' || l.prix == null ? ' class="warn"' : ''}></div>
    <div class="fld mt"><label>Montant</label><output data-mt="${i}">${esc(fmtNum(l.montant))}</output></div>
    <div class="ltools"><button data-act="dv-up" data-i="${i}" title="Monter"${i ? '' : ' disabled'}>${H.ic('arrow-up')}</button><button data-act="dv-down" data-i="${i}" title="Descendre"${i < t.lignes.length - 1 ? '' : ' disabled'}>${H.ic('arrow-down')}</button><button data-act="dv-del" data-i="${i}" class="danger" title="Supprimer">${H.ic('trash-2')}</button></div>
    <div class="fld full"><textarea data-dv="lignes.${i}.description" rows="1" placeholder="Détail (facultatif)">${esc(l.description || '')}</textarea></div></div>`).join('') || '<p class="muted small">Aucune prestation. Ajoutez une ligne ou choisissez dans le catalogue.</p>'}</div><datalist id="unites">${UNITES.map(u => `<option value="${u}">`).join('')}</datalist>`;
}
function totHTML(){
  const d = cur.data, t = totals(d), dv = d.devise || 'FCFA';
  const r = (k, v, c = '') => `<tr class="${c}"><td>${k}</td><td class="r">${esc(v)}</td></tr>`;
  return `<table class="tt">${r('Sous-total', fmtMoney(t.sousTotal, dv))}${t.remise ? r('Remise', '− ' + fmtMoney(t.remise, dv)) : ''}${d.tva.appliquer ? r('Total HT', fmtMoney(t.ht, dv)) + r(`TVA (${d.tva.taux} %)`, fmtMoney(t.tva, dv)) : ''}${r(d.tva.appliquer ? 'Total TTC' : 'Total', fmtMoney(t.ttc, dv), 'g')}${t.acompte ? r('Acompte', fmtMoney(t.acompte, dv)) + r('Reste à payer', fmtMoney(t.reste, dv)) : ''}</table>
    <p class="muted small" style="margin-top:8px">Arrêté à la somme de : <b>${esc(enLettres(t.ttc))} ${/cfa/i.test(dv) ? 'francs CFA' : esc(dv)}</b></p>`;
}
function barHTML(){
  return `<div class="dvbar"><button class="lnk" data-act="dv-back">${H.ic('arrow-left')} Tous les devis</button>
    <div class="row"><span class="dvnum">${cur.numero ? 'Devis N° ' + esc(cur.numero) : 'Nouveau devis'}</span>${curDirty ? '<span class="pill warn">Non enregistré</span>' : '<span class="pill ok">Enregistré</span>'}
    <select data-dvstatut="1" title="Statut">${Object.entries(ST).map(([k, t]) => `<option value="${k}"${cur.statut === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="row"><button class="b primary" data-act="dv-save"${curDirty ? '' : ' disabled'}>${H.ic('save')} Enregistrer</button><button class="b" data-act="dv-pdf">${H.ic('file-down')} PDF</button><button class="b ghost" data-act="dv-dup" title="Dupliquer">${H.ic('copy')}</button>${cur.id ? `<button class="b ghost danger" data-act="dv-rm" title="Supprimer">${H.ic('trash-2')}</button>` : ''}</div></div>`;
}
function renderBarOnly(){ const b = H.$('#dvbarw'); if (b) b.innerHTML = barHTML(); }

function renderEditor(){
  const d = cur.data;
  return `<div id="dvbarw">${barHTML()}</div>
    ${d._demande ? `<section class="card note"><b>Demande du client :</b><p style="white-space:pre-wrap;margin-top:4px">${esc(d._demande)}</p></section>` : ''}
    <section class="card"><h2>${H.ic('users')} Client</h2><div class="grid">${inp('dv', 'client.nom', 'Nom du client')}${inp('dv', 'client.societe', 'Société / organisme (facultatif)')}${inp('dv', 'client.telephone', 'Téléphone', { t: 'tel' })}${inp('dv', 'client.email', 'E-mail', { t: 'email' })}${inp('dv', 'client.adresse', 'Adresse', { full: true })}</div></section>
    <section class="card"><h2>${H.ic('file-text')} Devis</h2><div class="grid">${inp('dv', 'date', 'Date', { t: 'date' })}${inp('dv', 'validite', 'Validité (jours)', { num: true, step: 1 })}${inp('dv', 'objet', 'Objet', { full: true, ph: 'Ex. Nettoyage des bureaux, 3 niveaux' })}${inp('dv', 'lieu', "Lieu d'intervention", { full: true })}</div></section>
    <section class="card"><h2>${H.ic('receipt')} Prestations et coûts</h2><div id="dvlines">${lineRows()}</div>
      <div class="row" style="margin-top:10px"><button class="b small" data-act="dv-add">${H.ic('plus')} Ajouter une ligne</button>
      ${(reg.catalogue || []).length ? `<select data-dvcat="1"><option value="">+ Depuis le catalogue…</option>${reg.catalogue.map((c, i) => `<option value="${i}">${esc(c.designation)}${c.prix !== '' && c.prix != null ? ' — ' + esc(fmtMoney(c.prix, d.devise)) : ''}</option>`).join('')}</select>` : ''}</div></section>
    <section class="card"><h2>${H.ic('calculator')} Remise, TVA et acompte</h2><div class="grid">
      ${inp('dv', 'remise.type', 'Type de remise', { t: 'select', opts: [['%', 'Pourcentage (%)'], ['montant', 'Montant fixe']] })}${inp('dv', 'remise.valeur', 'Remise', { num: true })}
      ${inp('dv', 'tva.appliquer', 'Appliquer la TVA', { t: 'bool' })}${inp('dv', 'tva.taux', 'Taux de TVA (%)', { num: true })}
      ${inp('dv', 'acompte', 'Acompte à la commande (%)', { num: true, step: 1 })}${inp('dv', 'devise', 'Devise')}</div>
      <div id="dvtot" class="dvtot">${totHTML()}</div></section>
    <section class="card"><h2>${H.ic('file-text')} Conditions</h2><div class="grid">${inp('dv', 'conditions', 'Conditions', { t: 'area', rows: 4 })}${inp('dv', 'paiement', 'Modalités de paiement', { t: 'area' })}${inp('dv', 'notes', 'Note (facultatif)', { t: 'area' })}${inp('dv', 'signataire', 'Signataire')}</div></section>
    <details class="card ent"><summary><h2 style="display:inline-flex;margin:0">${H.ic('building-2')} Émetteur : identité et coordonnées sur ce devis</h2></summary><p class="muted small" style="margin:10px 0">Modifiables pour ce devis uniquement. <button class="lnk" data-act="dv-entreg">Reprendre les paramètres</button></p>${entFields('dv')}</details>`;
}

/* ---------- Événements ---------- */
function refreshTotals(){
  const t = totals(cur.data);
  t.lignes.forEach((l, i) => { const o = H.$(`[data-mt="${i}"]`); if (o) o.textContent = fmtNum(l.montant); });
  const tt = H.$('#dvtot'); if (tt) tt.innerHTML = totHTML();
}
function markCur(){ if (!curDirty){ curDirty = true; renderBarOnly(); } }

export function onInput(e){
  const el = e.target;
  if (el.dataset.dvq){ q = el.value; const pos = el.selectionStart; H.rerender(); const n = H.$('[data-dvq]'); if (n){ n.focus(); n.setSelectionRange(pos, pos); } return true; }
  const root = el.dataset.dv !== undefined ? 'dv' : el.dataset.rg !== undefined ? 'rg' : null;
  if (!root) return false;
  const p = el.dataset[root];
  let v = el.dataset.bool ? el.checked : el.value;
  if (el.dataset.num) v = el.value === '' ? '' : Number(el.value);
  setP(root === 'dv' ? cur.data : reg, p, v);
  if (root === 'dv'){ markCur(); if (/^(lignes|remise|tva|acompte|devise)/.test(p)) refreshTotals(); if (/\.prix$/.test(p)) el.classList.toggle('warn', v === ''); }
  else if (!regDirty){ regDirty = true; const b = H.$('[data-act="dv-regsave"]'); if (b){ b.disabled = false; } }
  return true;
}
export async function onChange(e){
  const el = e.target;
  if (el.dataset.dvst){ fst = el.value; H.rerender(); return true; }
  if (el.dataset.dvstatut){ cur.statut = el.value; markCur(); return true; }
  if (el.dataset.dvcat){
    const c = reg.catalogue[+el.value]; if (!c) return true;
    cur.data.lignes.push({ designation: c.designation, description: c.description || '', quantite: 1, unite: c.unite || 'forfait', prix: c.prix === '' || c.prix == null ? '' : Number(c.prix) });
    markCur(); H.$('#dvlines').innerHTML = lineRows(); refreshTotals(); el.value = ''; return true;
  }
  if (el.dataset.dv !== undefined && el.dataset.bool){ refreshTotals(); return true; }
  const up = el.dataset.dvUpload || el.dataset.rgUpload;
  if (up && el.files[0]){
    try { const url = await H.upload(el.files[0]); setP(el.dataset.dvUpload ? cur.data : reg, up, url); el.dataset.dvUpload ? markCur() : (regDirty = true); H.rerender(); H.toast('Logo ajouté', 'ok'); }
    catch (err){ if (err.message !== '401') H.toast("Échec de l'envoi : " + err.message, 'err'); }
    return true;
  }
  return false;
}
export async function onClick(e){
  const b = e.target.closest('[data-act^="dv-"]');
  if (!b) return false;
  e.preventDefault();
  const act = b.dataset.act, i = +b.dataset.i;
  switch (act){
    case 'dv-tab': if (tab === 'edition' && curDirty && !H.confirmBox('Quitter ce devis sans enregistrer ?')) return true; tab = b.dataset.v; cur = null; break;
    case 'dv-reload': list = null; break;
    case 'dv-new': await newDevis(); return true;
    case 'dv-open': await openDevis(b.dataset.id); return true;
    case 'dv-back': if (curDirty && !H.confirmBox('Quitter ce devis sans enregistrer ?')) return true; tab = 'liste'; cur = null; list = null; break;
    case 'dv-add': cur.data.lignes.push({ designation: '', description: '', quantite: 1, unite: 'forfait', prix: '' }); markCur(); H.$('#dvlines').innerHTML = lineRows(); refreshTotals(); { const ins = H.$$('#dvlines [data-dv$=".designation"]'); ins.length && ins[ins.length - 1].focus(); } return true;
    case 'dv-del': cur.data.lignes.splice(i, 1); markCur(); H.$('#dvlines').innerHTML = lineRows(); refreshTotals(); return true;
    case 'dv-up': if (i > 0){ const L = cur.data.lignes; [L[i - 1], L[i]] = [L[i], L[i - 1]]; markCur(); H.$('#dvlines').innerHTML = lineRows(); } return true;
    case 'dv-down': { const L = cur.data.lignes; if (i < L.length - 1){ [L[i + 1], L[i]] = [L[i], L[i + 1]]; markCur(); H.$('#dvlines').innerHTML = lineRows(); } return true; }
    case 'dv-save': b.disabled = true; if (await saveCur()) H.toast('Devis enregistré : ' + cur.numero, 'ok'); else b.disabled = false; return true;
    case 'dv-pdf': {
      const w = H.openWin();   // ouvert tout de suite, sinon le navigateur bloque l'onglet
      if (!w){ H.toast("Le navigateur a bloqué l'ouverture du PDF : autorisez les fenêtres pour ce site.", 'err'); return true; }
      if (curDirty || !cur.id){ w.document.write('<p style="font-family:sans-serif;padding:30px">Enregistrement du devis…</p>'); if (!await saveCur()){ w.close(); return true; } }
      H.writeWin(w, docDevis(cur.data)); return true; }
    case 'dv-dup': {
      if (curDirty && cur.id && !H.confirmBox('Dupliquer sans enregistrer les dernières modifications de ce devis ?')) return true;
      const d = clone(cur.data); delete d.numero; d.date = today(); delete d._demande;
      cur = { id: null, numero: '', statut: 'brouillon', demande_id: '', data: d }; curDirty = true; H.toast('Copie créée : pensez à enregistrer'); break; }
    case 'dv-rm': {
      if (!H.confirmBox(`Supprimer définitivement le devis ${cur.numero} ?`)) return true;
      if (H.isDemo()){ localStorage.setItem(DEMO_L, JSON.stringify(demoList().filter(x => x.id !== cur.id))); }
      else { const r = await H.api('/api/devis?id=' + encodeURIComponent(cur.id), { method: 'DELETE' }); if (!r.ok) return H.toast('Échec de la suppression', 'err'), true; }
      H.toast('Devis supprimé'); cur = null; tab = 'liste'; list = null; break; }
    case 'dv-entreg': cur.data.entreprise = clone(reg.entreprise); markCur(); break;
    case 'dv-regsite': reg.entreprise = Object.assign(reg.entreprise, entrepriseFromSite(H.getDraft())); regDirty = true; break;
    case 'dv-catadd': reg.catalogue = reg.catalogue || []; reg.catalogue.push({ designation: '', description: '', unite: 'forfait', prix: '' }); regDirty = true; break;
    case 'dv-catdel': reg.catalogue.splice(i, 1); regDirty = true; break;
    case 'dv-regsave': await saveReg(); return true;
    default: return false;
  }
  H.rerender();
  return true;
}
export const devisDirty = () => (tab === 'edition' && curDirty) || regDirty;
