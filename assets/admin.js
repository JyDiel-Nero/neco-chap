/* NECO CHAP TOGO — administration dédiée (/admin).
   Contenu : brouillon gardé sur l'appareil, publié dans le dépôt GitHub via /api/content.
   Demandes : lues dans la base D1 via /api/demandes. */
import { ICONS } from './icons.js';
import { markSVG } from './brand.js';
import { DEFAULTS } from './defaults.js';
import { openDoc, docFiche, docLivret, docAction, docService } from './pdf.js';
import { initDevis, renderDevis, newDevis, onInput as dvInput, onChange as dvChange, onClick as dvClick } from './admin-devis.js';
import { esc, withDefaults, clone, slugify, manques, md, fmtDate, waNumber, telLink, visibleServices, publishedFiches, publishedActions } from './common.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, cls = 'ic') => ICONS[n] ? `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>` : '';
const KEY_DRAFT = 'neco-brouillon', KEY_TOKEN = 'neco-admin-jeton', KEY_DEMO = 'neco-admin-demo';

let token = sessionStorage.getItem(KEY_TOKEN) || localStorage.getItem(KEY_TOKEN) || '';
let demo = sessionStorage.getItem(KEY_DEMO) === '1';
let published = null;   // contenu publié (objet complet)
let draft = null;       // contenu en cours d'édition
let section = 'dash';
let demandes = null;

/* ---------- Utilitaires ---------- */
function toast(msg, kind = ''){
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.textContent = msg; t.setAttribute('role', 'status');
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
}
const api = async (path, opts = {}) => {
  const r = await fetch(path, Object.assign({}, opts, { headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}, opts.headers || {}) }));
  if (r.status === 401 && !demo && path !== '/api/login'){ logout('Session expirée : reconnectez-vous.'); throw new Error('401'); }
  return r;
};
const getPath = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
function setPath(o, p, v){ const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dirty = () => !same(draft, published);
function saveDraft(){
  try { localStorage.setItem(KEY_DRAFT, JSON.stringify(draft)); } catch (e) { toast("Brouillon trop volumineux pour l'appareil : publiez pour l'enregistrer.", 'err'); }
  updateBar();
}

/* ---------- Connexion ---------- */
function showLogin(msg){
  $('#root').innerHTML = `<div class="login"><form class="lcard" id="lf">${markSVG('lmark')}<h1>Administration</h1><p class="muted">Site NECO CHAP TOGO</p>
    ${msg ? `<div class="alert">${esc(msg)}</div>` : ''}
    <label>E-mail<input name="email" type="email" autocomplete="username" required></label>
    <label>Mot de passe<input name="password" type="password" autocomplete="current-password" required></label>
    <label class="row"><input type="checkbox" name="keep"> Rester connecté sur cet appareil</label>
    <button class="b primary" type="submit">Se connecter</button>
    <div id="demoBox"></div>
    <a class="muted small" href="/">← Retour au site</a></form></div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), btn = $('#lf button[type=submit]');
    btn.disabled = true; btn.textContent = 'Connexion…';
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.get('email'), password: f.get('password') }) });
      if (r.ok){
        token = (await r.json()).token; demo = false;
        (f.get('keep') ? localStorage : sessionStorage).setItem(KEY_TOKEN, token);
        sessionStorage.removeItem(KEY_DEMO);
        return start();
      }
      if (r.status === 401) return showLogin('E-mail ou mot de passe incorrect.');
      offerDemo(r.status === 503 ? "La connexion n'est pas encore configurée sur Cloudflare (variables ADMIN_EMAIL, ADMIN_PASSWORD, AUTH_SECRET)." : "Le serveur de l'administration ne répond pas (site ouvert hors Cloudflare ?).");
    } catch (err){ offerDemo("Le serveur de l'administration ne répond pas (site ouvert hors Cloudflare ?)."); }
    btn.disabled = false; btn.textContent = 'Se connecter';
  };
}
function offerDemo(why){
  $('#demoBox').innerHTML = `<div class="alert">${esc(why)}</div><button type="button" class="b" id="demoBtn">Continuer en mode démonstration</button><p class="muted small">En démonstration, les modifications restent sur cet appareil et se voient avec le bouton « Aperçu ». Rien n'est publié.</p>`;
  $('#demoBtn').onclick = () => { demo = true; sessionStorage.setItem(KEY_DEMO, '1'); start(); };
}
function logout(msg){
  token = ''; demo = false;
  sessionStorage.removeItem(KEY_TOKEN); localStorage.removeItem(KEY_TOKEN); sessionStorage.removeItem(KEY_DEMO);
  showLogin(msg);
}

/* ---------- Démarrage ---------- */
async function start(){
  let pub = {};
  try { const r = await fetch('/api/content', { cache: 'no-store' }); if (r.ok) pub = await r.json(); } catch (e) {}
  published = withDefaults(pub);
  let local = null;
  try { local = JSON.parse(localStorage.getItem(KEY_DRAFT) || 'null'); } catch (e) {}
  draft = local ? withDefaults(local) : clone(published);
  shell();
  go(location.hash.slice(1) || 'dash');
}

const SECTIONS = [
  ['dash', 'Tableau de bord', 'layout-dashboard'],
  ['identite', 'Identité', 'sparkles'],
  ['contact', 'Coordonnées', 'phone'],
  ['accueil', 'Accueil', 'house'],
  ['apropos', 'Qui sommes-nous', 'users'],
  ['services', 'Services', 'spray-can'],
  ['fiches', 'Fiches pollution', 'leaf'],
  ['actions', 'Nos actions', 'megaphone'],
  ['pages', 'Pages légales', 'file-text'],
  ['seo', 'Référencement', 'search'],
  ['demandes', 'Demandes reçues', 'inbox'],
  ['devis', 'Devis', 'receipt'],
  ['sauvegarde', 'Sauvegarde', 'download']
];

function shell(){
  $('#root').innerHTML = `<div class="shell">
    <aside class="side"><div class="sbrand">${markSVG('smark')}<div><b>${esc(draft.site.nom)}</b><small>Administration</small></div></div>
      <nav id="snav">${SECTIONS.map(([k, t, i]) => `<a href="#${k}" data-s="${k}">${ic(i)}<span>${t}</span>${k === 'demandes' ? '<em class="cnt" id="cntNew" hidden></em>' : ''}</a>`).join('')}</nav>
      <div class="sfoot">${demo ? '<span class="pill warn">Démonstration</span>' : ''}<a href="/" target="_blank" rel="noopener">${ic('external-link')} Voir le site</a><button class="lnk" id="logout">${ic('log-out')} Se déconnecter</button></div></aside>
    <div class="main"><div class="bar"><div id="state"></div><div class="bar-act"><a class="b" id="preview" href="/?apercu=1" target="_blank" rel="noopener">${ic('eye')} Aperçu</a><button class="b ghost" id="discard" hidden>Annuler les modifications</button><button class="b primary" id="publish">${ic('upload')} Publier</button></div></div>
      <div class="content" id="content"></div></div></div>`;
  $('#logout').onclick = () => logout();
  $('#publish').onclick = publish;
  $('#discard').onclick = () => { if (confirmBox('Revenir à la version publiée ? Les modifications non publiées seront perdues.')){ draft = clone(published); localStorage.removeItem(KEY_DRAFT); render(); updateBar(); toast('Modifications annulées'); } };
  $('#preview').onclick = () => saveDraft();
  addEventListener('hashchange', () => go(location.hash.slice(1)));
  updateBar();
  if (!demo) loadDemandes(true);
}
const confirmBox = m => window.confirm(m);

function updateBar(){
  const d = dirty();
  $('#state').innerHTML = demo ? `<span class="pill warn">${ic('info')} Mode démonstration : rien n'est publié</span>` : d ? `<span class="pill warn">${ic('pencil')} Modifications non publiées</span>` : `<span class="pill ok">${ic('check')} Site à jour</span>`;
  $('#publish').disabled = demo || !d;
  $('#discard').hidden = !d;
}

async function publish(){
  const btn = $('#publish');
  btn.disabled = true; btn.innerHTML = 'Publication…';
  try {
    const r = await api('/api/content', { method: 'PUT', body: JSON.stringify(draft) });
    if (!r.ok){ const e = await r.json().catch(() => ({})); throw new Error(e.error || r.status); }
    published = clone(draft); localStorage.removeItem(KEY_DRAFT);
    toast('Publié ! Le site est à jour (quelques secondes).', 'ok');
  } catch (e){ if (e.message !== '401') toast(e.message === 'github_not_configured' ? 'GitHub non configuré (GITHUB_TOKEN, GITHUB_REPO).' : 'Échec de la publication : ' + e.message, 'err'); }
  btn.innerHTML = `${ic('upload')} Publier`; updateBar();
}

function go(s){
  if (!SECTIONS.some(x => x[0] === s)) s = 'dash';
  section = s;
  $$('#snav a').forEach(a => a.classList.toggle('on', a.dataset.s === s));
  render();
  $('#content').scrollTop = 0; window.scrollTo(0, 0);
}

/* ---------- Moteur de formulaires ---------- */
const ICON_CHOICES = ['shirt', 'spray-can', 'building-2', 'trees', 'leaf', 'sprout', 'shopping-cart', 'hand-heart', 'droplets', 'droplet', 'recycle', 'flame', 'wind', 'trash-2', 'bug', 'flask-conical', 'lightbulb', 'sparkles', 'timer', 'shield-check', 'badge-check', 'users', 'target', 'eye', 'house', 'school', 'megaphone', 'book-open', 'hand', 'fan', 'check'];

function field(f, path){
  const v = getPath(draft, path);
  const id = 'f_' + path.replace(/\./g, '_');
  const help = f.help ? `<small class="help">${f.help}</small>` : '';
  const lab = `<label for="${id}">${esc(f.l)}${f.req ? ' <span class="req">*</span>' : ''}</label>`;
  switch (f.t){
    case 'bool':
      return `<div class="fld fld-bool"><label class="sw"><input type="checkbox" id="${id}" data-path="${path}" data-t="bool"${v ? ' checked' : ''}><span></span>${esc(f.l)}</label>${help}</div>`;
    case 'textarea': case 'md':
      return `<div class="fld full">${lab}<textarea id="${id}" data-path="${path}" rows="${f.rows || (f.t === 'md' ? 10 : 3)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}>${esc(v)}</textarea>${f.t === 'md' ? `<small class="help">Mise en forme : <code>## Titre</code>, <code>- liste</code>, <code>1. liste</code>, <code>**gras**</code>, <code>*italique*</code>, <code>[texte](https://lien)</code>, <code>&gt; encadré</code>. <button type="button" class="lnk" data-act="mdprev" data-p="${path}">Prévisualiser</button></small><div class="mdprev prose" id="pv_${id}" hidden></div>` : help}</div>`;
    case 'strings':
      return `<div class="fld full">${lab}<textarea id="${id}" data-path="${path}" data-t="strings" rows="${Math.max(3, (v || []).length + 1)}">${esc((v || []).join('\n'))}</textarea><small class="help">Un élément par ligne.</small></div>`;
    case 'select':
      return `<div class="fld">${lab}<select id="${id}" data-path="${path}">${f.opts.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${help}</div>`;
    case 'icon':
      return `<div class="fld">${lab}<div class="iconpick"><span class="ipv">${ic(v || 'check')}</span><select id="${id}" data-path="${path}" data-t="icon">${ICON_CHOICES.map(k => `<option${k === v ? ' selected' : ''}>${k}</option>`).join('')}</select></div></div>`;
    case 'image':
      return `<div class="fld full">${lab}<div class="imgf">${v ? `<img src="${esc(v)}" alt="">` : `<div class="noimg">${ic('image')}</div>`}<div class="imgc"><input id="${id}" data-path="${path}" value="${esc(v)}" placeholder="Adresse de l'image ou téléverser"><div class="row"><label class="b small">${ic('upload')} Téléverser<input type="file" accept="image/*" data-upload="${path}" hidden></label>${v ? `<button type="button" class="b small ghost" data-act="clearimg" data-p="${path}">Retirer</button>` : ''}</div>${help}</div></div></div>`;
    case 'images':
      return `<div class="fld full">${lab}<div class="gal">${(v || []).map((u, i) => `<div class="gi"><img src="${esc(u)}" alt=""><button type="button" data-act="delimg" data-p="${path}" data-i="${i}" aria-label="Retirer">${ic('x')}</button></div>`).join('')}<label class="gi add">${ic('plus')}<span>Ajouter</span><input type="file" accept="image/*" multiple data-upload-many="${path}" hidden></label></div>${help}</div>`;
    case 'list': return listField(f, path, v || []);
    default:
      return `<div class="fld${f.full ? ' full' : ''}">${lab}<input id="${id}" data-path="${path}" type="${f.t === 'date' ? 'date' : f.t === 'email' ? 'email' : f.t === 'tel' ? 'tel' : f.t === 'url' ? 'url' : 'text'}" value="${esc(v)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}>${help}</div>`;
  }
}
function fields(list, base){ return `<div class="grid">${list.map(f => field(f, base ? base + '.' + f.k : f.k)).join('')}</div>`; }

const open = new Set();
function listField(f, path, arr){
  const items = arr.map((it, i) => {
    const p = `${path}.${i}`, title = (f.title ? f.title(it) : it.titre || it.nom) || 'Sans titre';
    const badge = f.badge ? f.badge(it) : '';
    return `<details class="item"${open.has(p) ? ' open' : ''} data-open="${p}"><summary><span class="it">${f.icon && it[f.icon] ? ic(it[f.icon]) : ''}${esc(title)}${badge}</span><span class="tools">
      <button type="button" data-act="up" data-p="${path}" data-i="${i}" title="Monter"${i === 0 ? ' disabled' : ''}>${ic('arrow-up')}</button>
      <button type="button" data-act="down" data-p="${path}" data-i="${i}" title="Descendre"${i === arr.length - 1 ? ' disabled' : ''}>${ic('arrow-down')}</button>
      ${f.pdf ? `<button type="button" data-act="pdf" data-kind="${f.pdf}" data-p="${path}" data-i="${i}" title="Télécharger en PDF">${ic('file-down')}</button>` : ''}
      ${f.dup ? `<button type="button" data-act="dup" data-p="${path}" data-i="${i}" title="Dupliquer">${ic('copy')}</button>` : ''}
      <button type="button" data-act="del" data-p="${path}" data-i="${i}" title="Supprimer" class="danger">${ic('trash-2')}</button></span></summary>
      <div class="ibody">${fields(f.fields, p)}</div></details>`;
  }).join('');
  return `<div class="fld full lst">${f.l ? `<label>${esc(f.l)}</label>` : ''}${f.help ? `<small class="help">${f.help}</small>` : ''}<div class="items">${items || '<p class="muted small">Aucun élément.</p>'}</div><button type="button" class="b small" data-act="add" data-p="${path}">${ic('plus')} ${esc(f.add || 'Ajouter')}</button></div>`;
}

/* ---------- Définition des sections ---------- */
const F = {
  identite: [
    { k: 'site.nom', l: "Nom de l'entreprise", help: 'Affiché partout (en-tête, pied de page, titres). Les deux premiers mots en grand, le dernier en petit sous le nom.' },
    { k: 'site.slogan', l: 'Slogan' },
    { k: 'site.signature', l: 'Signature (bandeaux, pied de page)', full: true },
    { k: 'site.description', l: 'Présentation courte', t: 'textarea', help: 'Pied de page et données Google.' },
    { k: 'site.logo', l: 'Logo (facultatif)', t: 'image', help: "Laissez vide pour garder le logo redessiné et le nom écrit. Idéal : PNG ou SVG à fond transparent, au format horizontal." },
    { k: 'site.ogImage', l: 'Image de partage (WhatsApp, Facebook…)', t: 'image', help: 'Format conseillé : 1200 × 630 pixels.' }
  ],
  contact: [
    { k: 'contact.telephone', l: 'Téléphone', t: 'tel', ph: '+228 …' },
    { k: 'contact.whatsapp', l: 'Numéro WhatsApp', t: 'tel', ph: '228XXXXXXXX', help: 'Avec l\'indicatif 228, sans espace ni +. Active le bouton WhatsApp partout sur le site.' },
    { k: 'contact.messageWhatsapp', l: 'Message WhatsApp pré-rempli', full: true },
    { k: 'contact.email', l: 'E-mail', t: 'email' },
    { k: 'contact.quartier', l: 'Quartier', ph: "Quartier d'Agoè" },
    { k: 'contact.ville', l: 'Ville', ph: 'Agoè, Lomé' },
    { k: 'contact.pays', l: 'Pays' },
    { k: 'contact.repere', l: 'Repère', ph: 'Non loin de …', full: true },
    { k: 'contact.lienCarte', l: 'Lien Google Maps', t: 'url', full: true, help: 'Dans Google Maps : Partager → Copier le lien.' },
    { k: 'contact.localPublic', l: 'Un local reçoit les clients (affiche « Adresse » au lieu de « Basés à »)', t: 'bool' },
    { k: 'contact.zones', l: "Zones d'intervention", ph: 'Agoè, Lomé et environs', full: true },
    { k: 'contact.horaires', l: 'Horaires', t: 'list', add: 'Ajouter une ligne', title: h => [h.jours, h.heures].filter(Boolean).join(' : '), fields: [{ k: 'jours', l: 'Jours', ph: 'Lundi – Vendredi' }, { k: 'heures', l: 'Heures', ph: '7 h 30 – 18 h' }], blank: () => ({ jours: '', heures: '' }) },
    { k: 'contact.facebook', l: 'Facebook', t: 'url' }, { k: 'contact.instagram', l: 'Instagram', t: 'url' },
    { k: 'contact.tiktok', l: 'TikTok', t: 'url' }, { k: 'contact.youtube', l: 'YouTube', t: 'url' }, { k: 'contact.x', l: 'X (Twitter)', t: 'url' }
  ],
  accueil: [
    { k: 'accueil.surtitre', l: 'Petite ligne au-dessus du titre' },
    { k: 'accueil.titre', l: 'Grand titre', help: 'Entourez un mot d\'astérisques pour le mettre en couleur : <code>*Propre*</code>.' },
    { k: 'accueil.texte', l: 'Texte de présentation', t: 'textarea' },
    { k: 'accueil.image', l: 'Photo du haut de page (facultatif)', t: 'image', help: 'Sans photo, la liste des services est affichée. Format portrait conseillé.' },
    { k: 'accueil.promesses', l: 'Les 3 promesses', t: 'list', icon: 'icone', fields: [{ k: 'icone', l: 'Icône', t: 'icon' }, { k: 'titre', l: 'Titre' }, { k: 'texte', l: 'Texte', t: 'textarea' }], blank: () => ({ icone: 'check', titre: '', texte: '' }) },
    { k: 'accueil.etapes', l: 'Comment ça marche (étapes)', t: 'list', fields: [{ k: 'titre', l: 'Titre' }, { k: 'texte', l: 'Texte', t: 'textarea' }], blank: () => ({ titre: '', texte: '' }) },
    { k: 'accueil.titrePollution', l: 'Titre de la partie « pollution »', full: true },
    { k: 'accueil.textePollution', l: 'Texte de la partie « pollution »', t: 'textarea' }
  ],
  apropos: [
    { k: 'apropos.intro', l: 'Présentation', t: 'textarea' },
    { k: 'apropos.histoire', l: "Notre histoire (date de création, fondateur, motivation…)", t: 'md', rows: 7 },
    { k: 'apropos.vision', l: 'Vision', t: 'textarea' },
    { k: 'apropos.mission', l: 'Mission', t: 'textarea' },
    { k: 'apropos.valeurs', l: 'Valeurs', t: 'list', icon: 'icone', fields: [{ k: 'icone', l: 'Icône', t: 'icon' }, { k: 'titre', l: 'Titre' }, { k: 'texte', l: 'Texte', t: 'textarea' }], blank: () => ({ icone: 'check', titre: '', texte: '' }) },
    { k: 'apropos.equipe', l: 'Équipe (facultatif)', t: 'list', add: 'Ajouter une personne', fields: [{ k: 'nom', l: 'Nom' }, { k: 'role', l: 'Rôle' }, { k: 'photo', l: 'Photo', t: 'image' }], blank: () => ({ nom: '', role: '', photo: '' }) },
    { k: 'apropos.formeJuridique', l: 'Forme juridique' }, { k: 'apropos.rccm', l: 'RCCM' }, { k: 'apropos.nif', l: 'NIF' }
  ],
  services: [
    { k: 'services', t: 'list', add: 'Ajouter un service', icon: 'icone', dup: true, pdf: 'service', help: "L'ordre ici est l'ordre sur le site.",
      badge: s => s.visible === false ? ' <span class="pill">Masqué</span>' : '',
      fields: [
        { k: 'titre', l: 'Titre', req: true }, { k: 'slug', l: 'Adresse de la page', help: 'Lettres, chiffres et tirets. Laissez vide pour la créer depuis le titre.' },
        { k: 'icone', l: 'Icône', t: 'icon' }, { k: 'visible', l: 'Afficher sur le site', t: 'bool' },
        { k: 'resume', l: 'Résumé (cartes)', t: 'textarea' },
        { k: 'pour', l: 'Pour qui' }, { k: 'tarif', l: 'Tarif', ph: 'Sur devis' },
        { k: 'image', l: 'Photo', t: 'image' },
        { k: 'inclus', l: 'Ce que nous proposons', t: 'strings' },
        { k: 'description', l: 'Description détaillée', t: 'md' }
      ], blank: () => ({ slug: '', icone: 'sparkles', visible: true, titre: 'Nouveau service', resume: '', pour: '', tarif: 'Sur devis', image: '', inclus: [], description: '' }) }
  ],
  fiches: [
    { k: 'fiches', t: 'list', add: 'Ajouter une fiche', icon: 'icone', dup: true, pdf: 'fiche', help: 'Les fiches non publiées restent visibles ici uniquement. Citez toujours vos sources pour les chiffres.',
      badge: f => f.publie ? '' : ' <span class="pill">Brouillon</span>',
      fields: [
        { k: 'titre', l: 'Titre', req: true }, { k: 'slug', l: 'Adresse de la page', help: 'Laissez vide pour la créer depuis le titre.' },
        { k: 'theme', l: 'Thème (étiquette)', ph: 'Santé, Déchets, Air…' }, { k: 'icone', l: 'Icône', t: 'icon' },
        { k: 'date', l: 'Date', t: 'date' }, { k: 'publie', l: 'Publié', t: 'bool' },
        { k: 'resume', l: 'Résumé', t: 'textarea' },
        { k: 'geste', l: 'Le geste à retenir', t: 'textarea' },
        { k: 'image', l: 'Image (facultatif)', t: 'image' },
        { k: 'corps', l: 'Texte de la fiche', t: 'md', rows: 14 },
        { k: 'sources', l: 'Sources', t: 'list', add: 'Ajouter une source', fields: [{ k: 'titre', l: 'Nom de la source', full: true }, { k: 'url', l: 'Lien', t: 'url', full: true }], blank: () => ({ titre: '', url: '' }) }
      ], blank: () => ({ slug: '', publie: false, date: new Date().toISOString().slice(0, 10), icone: 'leaf', theme: '', titre: 'Nouvelle fiche', resume: '', geste: '', image: '', corps: '', sources: [] }) }
  ],
  actions: [
    { k: 'actions', t: 'list', add: 'Ajouter une action', pdf: 'action', help: 'Campagnes, interventions, chantiers. Les plus récentes s\'affichent en premier.',
      badge: a => a.publie ? '' : ' <span class="pill">Brouillon</span>',
      fields: [
        { k: 'titre', l: 'Titre', req: true }, { k: 'slug', l: 'Adresse de la page', help: 'Laissez vide pour la créer depuis le titre.' },
        { k: 'date', l: 'Date', t: 'date' }, { k: 'lieu', l: 'Lieu' }, { k: 'publie', l: 'Publié', t: 'bool' },
        { k: 'resume', l: 'Résumé', t: 'textarea' }, { k: 'image', l: 'Photo principale', t: 'image' },
        { k: 'corps', l: 'Récit', t: 'md' }, { k: 'photos', l: 'Galerie de photos', t: 'images' }
      ], blank: () => ({ slug: '', publie: false, date: new Date().toISOString().slice(0, 10), lieu: '', titre: 'Nouvelle action', resume: '', image: '', photos: [], corps: '' }) }
  ],
  pages: [
    { k: 'pages.mentions', l: 'Mentions légales', t: 'md', rows: 14 },
    { k: 'pages.confidentialite', l: 'Politique de confidentialité', t: 'md', rows: 14 }
  ],
  seo: [
    { k: 'seo.titre', l: "Titre de la page d'accueil dans Google", full: true, help: 'Environ 60 caractères. Mentionnez vos services et votre ville.' },
    { k: 'seo.description', l: 'Description dans Google', t: 'textarea', help: 'Environ 155 caractères.' }
  ]
};
const listDef = p => {
  const norm = p.replace(/\.\d+(?=\.|$)/g, '.#');
  for (const sec of Object.values(F)) for (const f of sec){
    if (f.t !== 'list') continue;
    if (f.k === norm) return f;
    for (const g of f.fields || []) if (g.t === 'list' && `${f.k}.#.${g.k}` === norm) return g;
  }
  return null;
};

/* ---------- Rendu des sections ---------- */
const head = (t, sub) => `<header class="ph"><h1>${esc(t)}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</header>`;

function render(){
  const c = $('#content');
  const s = section;
  if (s === 'dash') c.innerHTML = renderDash();
  else if (s === 'demandes') c.innerHTML = renderDemandes();
  else if (s === 'devis') c.innerHTML = renderDevis();
  else if (s === 'sauvegarde') c.innerHTML = renderBackup();
  else {
    const T = { identite: ['Identité', 'Nom, slogan, logo et image de partage.'], contact: ['Coordonnées', 'Les champs vides sont simplement masqués sur le site.'], accueil: ["Page d'accueil", ''], apropos: ['Qui sommes-nous', ''], services: ['Services', 'Six services repris de la plaquette. Ajoutez des photos réelles dès que possible.'], fiches: ['Fiches « Comprendre la pollution »', `Chaque fiche se télécharge en PDF (bouton ${ic('file-down')}), prête à imprimer et à distribuer. <button class="b small" data-act="livret" style="margin-left:6px">${ic('book-open')} Livret PDF de toutes les fiches publiées</button>`], actions: ['Nos actions', ''], pages: ['Pages légales', ''], seo: ['Référencement', 'Comment le site apparaît dans Google.'] }[s];
    c.innerHTML = head(T[0], T[1]) + `<section class="card">${fields(F[s])}</section>`;
  }
  if (s === 'demandes' && demandes === null) loadDemandes();
}

function renderDash(){
  const m = manques(draft);
  const nNew = (demandes || []).filter(d => d.statut === 'nouveau').length;
  const groups = {};
  m.forEach(([g, t]) => (groups[g] = groups[g] || []).push(t));
  const secFor = { 'Coordonnées': 'contact', 'Qui sommes-nous': 'apropos', 'Identité': 'identite', 'Services': 'services', 'Nos actions': 'actions' };
  return head(`Bonjour 👋`, `Bienvenue dans l'administration du site ${esc(draft.site.nom)}.`) +
    `<div class="stats">
      <a class="stat" href="#demandes"><b>${demo ? '–' : demandes ? nNew : '…'}</b><span>Nouvelles demandes</span></a>
      <a class="stat" href="#services"><b>${visibleServices(draft).length}</b><span>Services affichés</span></a>
      <a class="stat" href="#fiches"><b>${publishedFiches(draft).length}</b><span>Fiches publiées</span></a>
      <a class="stat" href="#actions"><b>${publishedActions(draft).length}</b><span>Actions publiées</span></a></div>
    <section class="card"><h2>${ic('circle-alert')} À compléter <span class="pill">${m.length}</span></h2>
      ${m.length ? `<p class="muted">Ces informations manquent encore. Le site fonctionne sans elles (les éléments vides sont masqués), mais elles renforcent la confiance et le référencement.</p><div class="todo">${Object.entries(groups).map(([g, l]) => `<div><h3><a href="#${secFor[g] || 'dash'}">${esc(g)} →</a></h3><ul>${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div>` : '<p>Tout est complet. Bravo !</p>'}</section>
    <section class="card"><h2>${ic('info')} Comment ça marche</h2><ol class="howto">
      <li>Modifiez les textes et images dans les rubriques à gauche. Vos modifications sont gardées automatiquement sur cet appareil.</li>
      <li>Cliquez sur <b>Aperçu</b> pour voir le site avec vos modifications, avant tout le monde.</li>
      <li>Cliquez sur <b>Publier</b> : le site est mis à jour pour tous les visiteurs en quelques secondes. Chaque publication est gardée dans l'historique GitHub.</li></ol></section>`;
}

/* ---------- Demandes ---------- */
const ST = { nouveau: 'Nouvelle', en_cours: 'En cours', traite: 'Traitée' };
let filtre = 'tous';
async function loadDemandes(silent){
  if (demo){ demandes = []; if (!silent && section === 'demandes') render(); return; }
  try {
    const r = await api('/api/demandes');
    if (r.status === 503){ demandes = 'nodb'; }
    else if (r.ok) demandes = (await r.json()).demandes || [];
    else demandes = 'err';
  } catch (e){ demandes = 'err'; }
  const n = Array.isArray(demandes) ? demandes.filter(d => d.statut === 'nouveau').length : 0;
  const cnt = $('#cntNew'); if (cnt){ cnt.hidden = !n; cnt.textContent = n; }
  if (section === 'demandes' || section === 'dash') render();
}
function renderDemandes(){
  const h = head('Demandes reçues', 'Les demandes envoyées par le formulaire « Demander un devis ».');
  if (demo) return h + `<section class="card"><p>En mode démonstration, les demandes ne sont pas disponibles.</p></section>`;
  if (demandes === null) return h + '<section class="card"><p class="muted">Chargement…</p></section>';
  if (demandes === 'nodb') return h + `<section class="card"><p>La base de données D1 n'est pas encore reliée au site. Suivez l'étape « Base D1 » du guide d'installation (liaison <code>DB</code>).</p></section>`;
  if (demandes === 'err') return h + `<section class="card"><p>Impossible de charger les demandes. <button class="b small" data-act="reload">Réessayer</button></p></section>`;
  const list = demandes.filter(d => filtre === 'tous' || d.statut === filtre);
  const counts = k => demandes.filter(d => k === 'tous' || d.statut === k).length;
  return h + `<div class="toolbar"><div class="tabs">${[['tous', 'Toutes'], ...Object.entries(ST)].map(([k, t]) => `<button class="${filtre === k ? 'on' : ''}" data-act="filtre" data-v="${k}">${t} <em>${counts(k)}</em></button>`).join('')}</div>
    <div class="row"><button class="b small" data-act="reload">${ic('refresh-cw')} Actualiser</button><button class="b small" data-act="csv"${demandes.length ? '' : ' disabled'}>${ic('download')} Exporter (CSV)</button></div></div>
    ${list.length ? list.map(d => {
      const wa = waNumber(d.telephone);
      return `<article class="card dem ${d.statut}"><div class="dh"><div><h3>${esc(d.nom)}</h3><p class="muted small">${esc(new Date(d.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }))} · ${esc(d.service)}</p></div>
        <select data-act="statut" data-id="${esc(d.id)}">${Object.entries(ST).map(([k, t]) => `<option value="${k}"${d.statut === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
        <dl class="dd"><div><dt>Téléphone</dt><dd><a href="${telLink(d.telephone)}">${esc(d.telephone)}</a>${wa.length >= 8 ? ` · <a href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</dd></div>
        ${d.email ? `<div><dt>E-mail</dt><dd><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></dd></div>` : ''}${d.lieu ? `<div><dt>Lieu</dt><dd>${esc(d.lieu)}</dd></div>` : ''}${d.date_souhaitee ? `<div><dt>Date souhaitée</dt><dd>${esc(fmtDate(d.date_souhaitee))}</dd></div>` : ''}</dl>
        <p class="dmsg">${esc(d.message)}</p>
        <div class="fld full"><label>Note interne</label><textarea rows="2" data-act="note" data-id="${esc(d.id)}" placeholder="Ex. rappelé le …, devis envoyé">${esc(d.note)}</textarea></div>
        <div class="row"><button class="b small" data-act="dem2devis" data-id="${esc(d.id)}">${ic('receipt')} Créer un devis</button><button class="lnk danger" data-act="deldem" data-id="${esc(d.id)}">${ic('trash-2')} Supprimer</button></div></article>`;
    }).join('') : `<section class="card"><p class="muted">Aucune demande${filtre !== 'tous' ? ' dans cette catégorie' : ' pour le moment'}.</p></section>`}`;
}
function csv(){
  const cols = [['date', 'Date'], ['nom', 'Nom'], ['telephone', 'Téléphone'], ['email', 'E-mail'], ['service', 'Service'], ['lieu', 'Lieu'], ['date_souhaitee', 'Date souhaitée'], ['message', 'Message'], ['statut', 'Statut'], ['note', 'Note']];
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rows = [cols.map(c => q(c[1])).join(';'), ...demandes.map(d => cols.map(([k]) => q(k === 'statut' ? ST[d[k]] : d[k])).join(';'))];
  download('\ufeff' + rows.join('\r\n'), `demandes-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
}
function download(text, name, type){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- Sauvegarde ---------- */
function renderBackup(){
  return head('Sauvegarde', "Téléchargez une copie du contenu ou restaurez-en une. L'historique complet des publications est aussi conservé dans GitHub.") +
    `<section class="card"><h2>Exporter</h2><p class="muted">Copie du contenu en cours d'édition (textes, listes, adresses des images).</p><button class="b" data-act="export">${ic('download')} Télécharger le contenu (JSON)</button></section>
    <section class="card"><h2>Importer</h2><p class="muted">Remplace le brouillon par le fichier choisi. Rien n'est publié tant que vous ne cliquez pas sur « Publier ».</p><label class="b">${ic('upload')} Choisir un fichier<input type="file" accept="application/json,.json" id="imp" hidden></label></section>
    <section class="card"><h2>Repartir du contenu d'origine</h2><p class="muted">Remet les textes proposés à la création du site dans le brouillon (les coordonnées saisies sont gardées).</p><button class="b ghost" data-act="reset">Restaurer le contenu d'origine</button></section>`;
}

/* ---------- Images ---------- */
function compress(file, max = 1600){
  return new Promise((res, rej) => {
    if (/svg/.test(file.type)){ const fr = new FileReader(); fr.onload = () => res({ dataUrl: fr.result, ext: 'svg' }); fr.onerror = rej; fr.readAsDataURL(file); return; }
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
      const png = /png/.test(file.type) && file.size < 400000;
      let url = png ? cv.toDataURL('image/png') : cv.toDataURL('image/webp', 0.82);
      let ext = png ? 'png' : 'webp';
      if (!png && !url.startsWith('data:image/webp')){ url = cv.toDataURL('image/jpeg', 0.84); ext = 'jpg'; }
      URL.revokeObjectURL(im.src); res({ dataUrl: url, ext });
    };
    im.onerror = () => rej(new Error('image illisible'));
    im.src = URL.createObjectURL(file);
  });
}
async function upload(file){
  const { dataUrl, ext } = await compress(file, demo ? 900 : 1600);
  if (demo) return dataUrl;
  const r = await api('/api/media', { method: 'POST', body: JSON.stringify({ dataUrl, ext }) });
  if (!r.ok){ const e = await r.json().catch(() => ({})); throw new Error(e.error || r.status); }
  return (await r.json()).url;
}

/* ---------- Événements ---------- */
function autoSlug(path){
  // Pour un élément de liste avec titre : crée l'adresse depuis le titre si elle est vide ; évite les doublons.
  const m = /^(services|fiches|actions)\.(\d+)\./.exec(path);
  if (!m) return;
  const arr = draft[m[1]], it = arr[+m[2]];
  if (!it.slug && it.titre){
    let s = slugify(it.titre) || 'page', n = 2, base = s;
    while (arr.some((x, i) => i !== +m[2] && x.slug === s)) s = base + '-' + n++;
    it.slug = s;
  } else if (it.slug) it.slug = slugify(it.slug);
}

document.addEventListener('input', e => {
  const el = e.target, p = el.dataset.path;
  if (!p) return;
  let v = el.value;
  if (el.dataset.t === 'bool') v = el.checked;
  else if (el.dataset.t === 'strings') v = v.split('\n').map(x => x.trim()).filter(Boolean);
  setPath(draft, p, v);
  if (el.dataset.t === 'icon'){ const pv = el.parentElement.querySelector('.ipv'); if (pv) pv.innerHTML = ic(v); }
  saveDraft();
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.path && /\.(titre|slug)$/.test(el.dataset.path)){
    autoSlug(el.dataset.path); saveDraft();
    const sp = el.dataset.path.replace(/\.titre$/, '.slug'), se = $(`[data-path="${sp}"]`);
    if (se) se.value = getPath(draft, sp) || '';
    const sum = el.closest('details') && el.closest('details').querySelector('summary .it');
    if (sum && /\.titre$/.test(el.dataset.path)){ const t = [...sum.childNodes].find(n => n.nodeType === 3); if (t) t.textContent = el.value || 'Sans titre'; }
  }
  if (el.dataset.path && el.closest('.imgf')) render();
  if (el.dataset.upload || el.dataset.uploadMany){
    const files = [...el.files]; if (!files.length) return;
    const p = el.dataset.upload || el.dataset.uploadMany;
    toast(files.length > 1 ? `Envoi de ${files.length} images…` : "Envoi de l'image…");
    try {
      for (const f of files){
        const url = await upload(f);
        if (el.dataset.upload) setPath(draft, p, url);
        else { const arr = getPath(draft, p) || []; arr.push(url); setPath(draft, p, arr); }
      }
      saveDraft(); render(); toast('Image ajoutée', 'ok');
    } catch (err){ if (err.message !== '401') toast("Échec de l'envoi : " + err.message, 'err'); }
  }
  if (el.id === 'imp' && el.files[0]){
    try {
      const obj = JSON.parse(await el.files[0].text());
      draft = withDefaults(obj); saveDraft(); toast('Contenu importé dans le brouillon', 'ok'); render();
    } catch (err){ toast('Fichier invalide', 'err'); }
  }
  if (el.dataset.act === 'statut') patchDemande(el.dataset.id, { statut: el.value });
  if (el.dataset.act === 'note') patchDemande(el.dataset.id, { note: el.value });
});
document.addEventListener('toggle', e => {
  const d = e.target; if (!d.dataset || !d.dataset.open) return;
  d.open ? open.add(d.dataset.open) : open.delete(d.dataset.open);
}, true);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.tagName === 'SELECT' || b.tagName === 'TEXTAREA') return;
  const act = b.dataset.act, p = b.dataset.p, i = +b.dataset.i;
  if (['up', 'down', 'del', 'dup', 'add', 'pdf'].includes(act)){ e.preventDefault(); e.stopPropagation(); }
  const arr = p ? getPath(draft, p) : null;
  switch (act){
    case 'add': {
      const def = listDef(p); if (!def) return;
      const it = def.blank(); arr.push(it); open.add(`${p}.${arr.length - 1}`);
      if ('slug' in it) autoSlug(`${p}.${arr.length - 1}.titre`);
      break; }
    case 'del': if (!confirmBox('Supprimer cet élément ?')) return; arr.splice(i, 1); break;
    case 'up': if (i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; break;
    case 'down': if (i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; break;
    case 'dup': { const c = clone(arr[i]); if ('slug' in c){ c.slug = ''; c.titre += ' (copie)'; } if ('publie' in c) c.publie = false; arr.splice(i + 1, 0, c); if ('slug' in c) autoSlug(`${p}.${i + 1}.titre`); break; }
    case 'clearimg': setPath(draft, p, ''); break;
    case 'delimg': arr.splice(i, 1); break;
    case 'mdprev': {
      const id = 'pv_f_' + p.replace(/\./g, '_'), el = document.getElementById(id);
      if (el){ el.hidden = !el.hidden; el.innerHTML = md(getPath(draft, p)); b.textContent = el.hidden ? 'Prévisualiser' : 'Masquer l\'aperçu'; }
      return; }
    case 'pdf': {
      const it = arr[i], k = b.dataset.kind;
      if (!it.slug) autoSlug(`${p}.${i}.titre`);
      const html = k === 'fiche' ? docFiche(draft, it) : k === 'action' ? docAction(draft, it) : docService(draft, it);
      if (!openDoc(html)) toast("Le navigateur a bloqué l'ouverture du PDF : autorisez les fenêtres pour ce site.", 'err');
      return; }
    case 'livret': {
      const fi = publishedFiches(draft);
      if (!fi.length) return toast('Aucune fiche publiée.', 'err');
      if (!openDoc(docLivret(draft, fi))) toast("Le navigateur a bloqué l'ouverture du PDF : autorisez les fenêtres pour ce site.", 'err');
      return; }
    case 'dem2devis': { const d = (demandes || []).find(x => x.id === b.dataset.id); if (d) newDevis(d); return; }
    case 'filtre': filtre = b.dataset.v; render(); return;
    case 'reload': demandes = null; render(); loadDemandes(); return;
    case 'csv': csv(); return;
    case 'export': download(JSON.stringify(draft, null, 1), `neco-contenu-${new Date().toISOString().slice(0, 10)}.json`, 'application/json'); return;
    case 'reset': {
      if (!confirmBox("Remettre les textes d'origine dans le brouillon ? Les coordonnées sont conservées.")) return;
      const keep = clone(draft.contact); draft = clone(DEFAULTS); draft.contact = keep; break; }
    case 'deldem': {
      if (!confirmBox('Supprimer définitivement cette demande ?')) return;
      const r = await api('/api/demandes?id=' + encodeURIComponent(b.dataset.id), { method: 'DELETE' });
      if (r.ok){ demandes = demandes.filter(d => d.id !== b.dataset.id); render(); toast('Demande supprimée'); }
      return; }
    default: return;
  }
  saveDraft(); render();
});
async function patchDemande(id, body){
  try {
    const r = await api('/api/demandes?id=' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(body) });
    if (!r.ok) throw new Error(r.status);
    const d = demandes.find(x => x.id === id); Object.assign(d, body);
    if (body.statut){ render(); const n = demandes.filter(x => x.statut === 'nouveau').length; const cnt = $('#cntNew'); cnt.hidden = !n; cnt.textContent = n; }
    toast('Enregistré', 'ok');
  } catch (e){ if (e.message !== '401') toast("Échec de l'enregistrement", 'err'); }
}
addEventListener('beforeunload', () => { if (draft) try { localStorage.setItem(KEY_DRAFT, JSON.stringify(draft)); } catch (e) {} });

initDevis({ $, $$, ic, api, toast, confirmBox: m => window.confirm(m), isDemo: () => demo, getDraft: () => draft, upload,
  openWin: () => window.open('', '_blank'), writeWin: (w, html) => { w.document.open(); w.document.write(html); w.document.close(); }, rerender: () => render() });
document.addEventListener('input', e => { if (section === 'devis') dvInput(e); });
document.addEventListener('change', e => { if (section === 'devis') dvChange(e); });
document.addEventListener('click', e => { if (section === 'devis') dvClick(e); });

(token || demo) ? start() : showLogin();
