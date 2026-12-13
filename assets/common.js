/* Fonctions partagées par le site, l'administration et les fonctions Cloudflare (aucune dépendance au navigateur). */
import { DEFAULTS } from './defaults.js';

export const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

/* Fusion : le contenu publié remplace les valeurs par défaut ; les listes sont remplacées en entier. */
export function merge(base, over){
  if (!isObj(over)) return over === undefined ? clone(base) : clone(over);
  const out = isObj(base) ? clone(base) : {};
  for (const k of Object.keys(over)){
    out[k] = isObj(over[k]) && isObj(out[k]) ? merge(out[k], over[k]) : clone(over[k]);
  }
  return out;
}
export const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
export const withDefaults = published => merge(DEFAULTS, isObj(published) ? published : {});

/* Liens autorisés dans les textes : relatifs, http(s), mailto, tel. */
export const safeUrl = u => {
  u = String(u || '').trim();
  if (/^(https?:|mailto:|tel:)/i.test(u) || /^\/(?!\/)/.test(u) || /^#/.test(u)) return u;
  return '';
};

/* Mini Markdown sûr : ## titres, listes, citations, **gras**, *italique*, [liens](url). */
function inline(s){
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    const url = safeUrl(u.replace(/&amp;/g, '&'));
    if (!url) return t;
    const ext = /^https?:/i.test(url);
    return `<a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s;
}
export { inline as mdInline };

export function md(src){
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  let html = '', list = null, para = [], quote = [];
  const flushP = () => { if (para.length){ html += `<p>${inline(para.join(' '))}</p>`; para = []; } };
  const flushL = () => { if (list){ html += `<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.t}>`; list = null; } };
  const flushQ = () => { if (quote.length){ html += `<blockquote>${inline(quote.join(' '))}</blockquote>`; quote = []; } };
  const flush = () => { flushP(); flushL(); flushQ(); };
  for (const raw of lines){
    const l = raw.trim();
    let m;
    if (!l){ flush(); continue; }
    if ((m = /^(#{2,3})\s+(.*)$/.exec(l))){ flush(); html += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; continue; }
    if ((m = /^[-•]\s+(.*)$/.exec(l))){ flushP(); flushQ(); if (!list || list.t !== 'ul'){ flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = /^\d+[.)]\s+(.*)$/.exec(l))){ flushP(); flushQ(); if (!list || list.t !== 'ol'){ flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = /^>\s?(.*)$/.exec(l))){ flushP(); flushL(); quote.push(m[1]); continue; }
    flushL(); flushQ(); para.push(l);
  }
  flush();
  return html;
}

export const plain = s => String(s || '').replace(/\*\*?|#+\s|\[([^\]]+)\]\([^)]+\)/g, (m, t) => t || '').replace(/\s+/g, ' ').trim();

export const fmtDate = iso => {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return '';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const slugify = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);

export const waNumber = n => String(n || '').replace(/[^0-9]/g, '');
export const waLink = (c, text) => {
  const n = waNumber(c && c.whatsapp);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text || (c && c.messageWhatsapp) || '')}` : '';
};
export const telLink = n => 'tel:' + String(n || '').replace(/[^0-9+]/g, '');

export const visibleServices = c => (c.services || []).filter(s => s.visible !== false && s.slug);
export const publishedFiches = c => (c.fiches || []).filter(f => f.publie && f.slug);
export const publishedActions = c => (c.actions || []).filter(a => a.publie && a.slug)
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

export const adresseLigne = c => {
  const k = c.contact || {};
  return [k.quartier, k.ville, k.pays].filter(Boolean).join(', ');
};

/* Informations d'une adresse du site : type de page, titre, description, image, existence. */
export function routeInfo(c, path){
  const nom = c.site.nom;
  const p = String(path || '/').replace(/\/+$/, '') || '/';
  const seg = p.split('/').filter(Boolean);
  const r = (type, titre, desc, extra) => Object.assign({ type, titre, desc: plain(desc || c.seo.description), ok: true, img: '' }, extra || {});
  if (p === '/') return r('accueil', c.seo.titre || nom, c.seo.description);
  if (seg[0] === 'services'){
    if (seg.length === 1) return r('services', `Nos services — ${nom}`, 'Pressing, nettoyage, entretien, espaces verts, commerce général et sensibilisation.');
    const s = visibleServices(c).find(x => x.slug === seg[1]);
    if (s && seg.length === 2) return r('service', `${s.titre} — ${nom}`, s.resume, { item: s, img: s.image });
  }
  if (seg[0] === 'pollution'){
    if (seg.length === 1) return r('pollution', `Comprendre la pollution — ${nom}`, c.accueil.textePollution);
    const f = publishedFiches(c).find(x => x.slug === seg[1]);
    if (f && seg.length === 2) return r('fiche', `${f.titre} — ${nom}`, f.resume, { item: f, img: f.image });
  }
  if (seg[0] === 'actions'){
    if (seg.length === 1) return r('actions', `Nos actions — ${nom}`, 'Campagnes de sensibilisation, interventions et chantiers de NECO CHAP TOGO.');
    const a = publishedActions(c).find(x => x.slug === seg[1]);
    if (a && seg.length === 2) return r('action', `${a.titre} — ${nom}`, a.resume, { item: a, img: a.image });
  }
  if (p === '/qui-sommes-nous') return r('apropos', `Qui sommes-nous — ${nom}`, c.apropos.intro);
  if (p === '/contact') return r('contact', `Contact et devis — ${nom}`, `Contactez ${nom} pour un devis ou une information. ${adresseLigne(c)}`);
  if (p === '/mentions-legales') return r('mentions', `Mentions légales — ${nom}`, '');
  if (p === '/confidentialite') return r('confidentialite', `Confidentialité — ${nom}`, '');
  return { type: '404', titre: `Page introuvable — ${nom}`, desc: plain(c.seo.description), ok: false, img: '' };
}

/* Toutes les adresses publiques (plan du site). */
export function allPaths(c){
  return ['/', '/services', ...visibleServices(c).map(s => '/services/' + s.slug),
    '/pollution', ...publishedFiches(c).map(f => '/pollution/' + f.slug),
    '/actions', ...publishedActions(c).map(a => '/actions/' + a.slug),
    '/qui-sommes-nous', '/contact', '/mentions-legales', '/confidentialite'];
}

/* Ce qui manque encore (affiché dans le tableau de bord de l'administration). */
export function manques(c){
  const k = c.contact, a = c.apropos, m = [];
  if (!k.telephone) m.push(['Coordonnées', 'Numéro de téléphone']);
  if (!k.whatsapp) m.push(['Coordonnées', 'Numéro WhatsApp (active le bouton WhatsApp)']);
  if (!k.email) m.push(['Coordonnées', 'Adresse e-mail']);
  if (!k.quartier) m.push(['Coordonnées', "Quartier d'Agoè"]);
  if (!k.repere) m.push(['Coordonnées', 'Repère (« non loin de… »)']);
  if (!k.zones) m.push(['Coordonnées', "Zones d'intervention"]);
  if (!(k.horaires || []).length) m.push(['Coordonnées', "Horaires d'ouverture"]);
  if (!['facebook', 'instagram', 'tiktok', 'youtube', 'x'].some(r => k[r])) m.push(['Coordonnées', 'Réseaux sociaux']);
  if (!a.histoire) m.push(['Qui sommes-nous', "Histoire de l'entreprise"]);
  if (!a.formeJuridique || !a.rccm) m.push(['Qui sommes-nous', 'Forme juridique, RCCM, NIF (mentions légales)']);
  if (!(a.equipe || []).length) m.push(['Qui sommes-nous', 'Équipe (facultatif)']);
  if (!c.site.logo) m.push(['Identité', 'Logo en haute qualité (le logo redessiné est utilisé en attendant)']);
  const sc = (c.services || []).find(s => s.slug === 'commerce-general');
  if (sc && sc.visible !== false && !(sc.inclus || []).length) m.push(['Services', 'Commerce général : articles vendus']);
  const sansPhoto = (c.services || []).filter(s => s.visible !== false && !s.image).length;
  if (sansPhoto) m.push(['Services', `Photos réelles (${sansPhoto} service${sansPhoto > 1 ? 's' : ''} sans photo)`]);
  if (!publishedActions(c).length) m.push(['Nos actions', 'Première action publiée (avec photos)']);
  return m;
}
