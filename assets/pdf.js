/* Documents PDF aux couleurs du site : fiches, actions, services, livret de fiches et devis.
   Le document est mis en page en A4 dans un nouvel onglet ; la boîte d'impression du navigateur
   propose « Enregistrer au format PDF » (ordinateur, Android, iPhone). */
import { markSVG, splitName } from './brand.js';
import { esc, md, fmtDate, adresseLigne, safeUrl } from './common.js';
import qrcode from './qrcode.js';

/* ---------- Montants ---------- */
export const round = n => Math.round(Number(n) || 0);
export const fmtNum = n => round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');
export const fmtMoney = (n, dev = 'FCFA') => fmtNum(n) + ' ' + dev;

export function totals(d){
  const lignes = (d.lignes || []).map(l => ({ ...l, montant: round((Number(l.quantite) || 0) * (Number(l.prix) || 0)) }));
  const sousTotal = lignes.reduce((a, l) => a + l.montant, 0);
  const r = d.remise || {}, rv = Number(r.valeur) || 0;
  const remise = Math.min(sousTotal, Math.max(0, r.type === 'montant' ? round(rv) : round(sousTotal * rv / 100)));
  const ht = sousTotal - remise;
  const t = d.tva || {};
  const tva = t.appliquer ? round(ht * (Number(t.taux) || 0) / 100) : 0;
  const ttc = ht + tva;
  const ac = Math.max(0, Math.min(100, Number(d.acompte) || 0));
  const acompte = ac ? round(ttc * ac / 100) : 0;
  return { lignes, sousTotal, remise, ht, tva, ttc, acompte, reste: ttc - acompte };
}

/* ---------- Montant en lettres (orthographe traditionnelle) ---------- */
const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const T = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
function lt100(n, inv){
  if (n < 20) return U[n];
  const t = Math.floor(n / 10), u = n % 10;
  if (t === 7 || t === 9) return T[t] + (t === 7 && u === 1 ? ' et ' : '-') + U[10 + u];
  if (u === 0) return t === 8 ? (inv ? 'quatre-vingt' : 'quatre-vingts') : T[t];
  return T[t] + (u === 1 && t !== 8 ? ' et ' : '-') + U[u];
}
function lt1000(n, inv){
  const h = Math.floor(n / 100), r = n % 100;
  const hs = h === 0 ? '' : h === 1 ? 'cent' : U[h] + ' cent' + (r === 0 && !inv ? 's' : '');
  if (r === 0) return hs;
  return (hs ? hs + ' ' : '') + lt100(r, inv);
}
export function enLettres(n){
  n = Math.abs(round(n));
  if (n === 0) return 'zéro';
  const parts = [];
  const g = [[1e9, 'milliard'], [1e6, 'million']];
  for (const [v, w] of g){
    const q = Math.floor(n / v);
    if (q){ parts.push(q === 1 ? 'un ' + w : lt1000(q) + ' ' + w + 's'); n %= v; }
  }
  const k = Math.floor(n / 1000);
  if (k){ parts.push(k === 1 ? 'mille' : lt1000(k, true) + ' mille'); n %= 1000; }
  if (n) parts.push(lt1000(n));
  return parts.join(' ');
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- QR code (SVG) ---------- */
export function qrSVG(text, size = 92){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg class="qr" width="${size}" height="${size}" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#071845"/></svg>`;
}

/* ---------- Gabarit commun ---------- */
const CSS = `
@font-face{font-family:J;src:url(/assets/fonts/plus-jakarta-sans-latin-400-normal.woff2) format('woff2');font-weight:400}
@font-face{font-family:J;src:url(/assets/fonts/plus-jakarta-sans-latin-600-normal.woff2) format('woff2');font-weight:600}
@font-face{font-family:J;src:url(/assets/fonts/plus-jakarta-sans-latin-700-normal.woff2) format('woff2');font-weight:700}
@font-face{font-family:J;src:url(/assets/fonts/plus-jakarta-sans-latin-800-normal.woff2) format('woff2');font-weight:800}
:root{--navy:#071845;--navy2:#0A2A7A;--royal:#0B4BD8;--azure:#1E92F2;--sky:#EEF5FF;--ink:#0C1830;--text:#2B3854;--muted:#5B6884;--line:#DCE5F3;--green:#0E9F62;--gbg:#E6F7EE}
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html{background:#E9EEF6}
body{font-family:J,system-ui,sans-serif;color:var(--text);font-size:10.5pt;line-height:1.55}
.tb{position:sticky;top:0;z-index:5;background:var(--navy);color:#fff;display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 16px;font-size:13px}
.tb button{font:inherit;font-weight:700;background:linear-gradient(135deg,var(--royal),var(--azure));color:#fff;border:0;border-radius:999px;padding:9px 18px;cursor:pointer}
.tb span{opacity:.8}
.page{width:210mm;min-height:297mm;margin:16px auto;background:#fff;padding:14mm 14mm 18mm;box-shadow:0 10px 40px -20px rgba(7,24,69,.5)}
@page{size:A4;margin:12mm 13mm 16mm}
@page{@bottom-left{content:var(--foot);font-family:J,sans-serif;font-size:7.5pt;color:#7B88A3}@bottom-right{content:"Page " counter(page) " / " counter(pages);font-family:J,sans-serif;font-size:7.5pt;color:#7B88A3}}
@media print{html{background:#fff}.tb{display:none}.page{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}
h1,h2,h3{color:var(--ink);letter-spacing:-.01em;line-height:1.2}
a{color:var(--royal);text-decoration:none}
.brandrow{display:flex;align-items:center;gap:10px}
.brandrow svg.mark{width:40px;height:40px;border-radius:7px;flex:none}
.brandrow img.logo{max-height:52px;max-width:220px}
.bn b{display:block;font-weight:800;font-size:13pt;color:var(--navy2);line-height:1}
.bn i{display:block;font-style:normal;font-weight:700;font-size:7pt;letter-spacing:.3em;color:var(--azure);margin-top:3px}
.bn small{display:block;font-size:8pt;color:var(--muted);margin-top:4px}
.hero{position:relative;overflow:hidden;border-radius:14px;color:#fff;padding:20px 22px;background:radial-gradient(500px 220px at 100% 0,#1E7BF0,transparent 60%),linear-gradient(150deg,var(--navy),var(--navy2) 60%,#0B47C9)}
.hero.green{background:radial-gradient(500px 220px at 100% 0,#16B97A,transparent 60%),linear-gradient(150deg,#06372A,#0A5A3E)}
.hero .arcs{position:absolute;right:-40px;top:-50px;width:260px;opacity:.14}
.hero .top{display:flex;justify-content:space-between;align-items:center;gap:12px;position:relative}
.hero .bn b{color:#fff}.hero .bn i{color:#9FDBFF}
.hero .kicker{font-size:8pt;font-weight:800;letter-spacing:.16em;text-transform:uppercase;background:rgba(255,255,255,.16);padding:4px 10px;border-radius:999px}
.hero h1{color:#fff;font-size:22pt;margin-top:16px;position:relative}
.hero p{color:rgba(255,255,255,.86);margin-top:8px;font-size:11pt;position:relative}
.meta{font-size:9pt;color:rgba(255,255,255,.75);margin-top:8px;position:relative}
.geste{display:flex;gap:12px;background:var(--gbg);border:1px solid #BFE9D3;border-radius:12px;padding:12px 14px;margin:16px 0;break-inside:avoid}
.geste .gi{width:30px;height:30px;border-radius:9px;background:var(--green);color:#fff;display:grid;place-items:center;font-weight:800;flex:none}
.geste b{display:block;font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;color:var(--green)}
.geste p{font-weight:700;color:var(--ink);font-size:11pt}
.prose{margin-top:14px}
.prose>*+*{margin-top:.6em}
.prose h2{font-size:13pt;margin-top:1.1em;color:var(--navy2);break-after:avoid}
.prose h3{font-size:11pt;margin-top:1em}
.prose ul,.prose ol{padding-left:1.3em}
.prose li{margin:.25em 0}
.prose li::marker{color:var(--royal);font-weight:700}
.prose strong{color:var(--ink)}
.prose blockquote{border-left:3px solid var(--azure);background:var(--sky);padding:9px 12px;border-radius:0 9px 9px 0;font-weight:600;color:var(--navy2)}
.photo{margin-top:14px;border-radius:12px;overflow:hidden;max-height:90mm}
.photo img{width:100%;max-height:90mm;object-fit:cover;display:block}
.gal{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.gal img{width:100%;height:55mm;object-fit:cover;border-radius:9px;break-inside:avoid}
.checks{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:6px 16px;margin-top:8px}
.checks li{display:flex;gap:8px;font-weight:600;color:var(--ink)}
.checks li::before{content:'✓';color:var(--green);font-weight:800}
.box{border:1px solid var(--line);border-radius:12px;padding:12px 14px;break-inside:avoid}
.sources{margin-top:16px;padding-top:10px;border-top:1px solid var(--line);font-size:8.5pt;break-inside:avoid}
.sources h2{font-size:8pt;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:6px}
.sources ol{padding-left:1.2em;display:grid;gap:3px}
.sources span{color:var(--muted);word-break:break-all}
.endcard{display:flex;gap:14px;align-items:center;margin-top:18px;padding:12px 14px;border-radius:12px;background:var(--sky);break-inside:avoid}
.endcard .qr{flex:none;border-radius:6px}
.endcard b{color:var(--navy2);display:block}
.endcard p{font-size:9pt;color:var(--muted)}
.sig{margin-top:14px;text-align:center;font-weight:800;color:var(--navy2);font-size:11pt}
.sig em{font-style:normal;color:var(--azure)}
.brk{break-before:page}
.cover{height:255mm;display:flex;flex-direction:column;justify-content:space-between;padding:26px 26px}
.cover h1{font-size:34pt;margin-top:0}
.cover .toc{position:relative;background:rgba(255,255,255,.1);border-radius:12px;padding:14px 16px;margin-top:20px}
.cover .toc ol{padding-left:1.2em;display:grid;gap:4px;color:#fff;font-weight:600}
`;

const ARCS = `<svg class="arcs" viewBox="0 0 600 600"><path d="M30 600C60 330 230 90 520 0" fill="none" stroke="#fff" stroke-width="22"/><path d="M95 600C130 355 320 120 610 10" fill="none" stroke="#fff" stroke-width="22"/></svg>`;

function brand(ent, light){
  const [a, b] = splitName(ent.nom);
  if (ent.logo && safeUrl(ent.logo) && !light) return `<div class="brandrow"><img class="logo" src="${esc(ent.logo)}" alt=""></div>`;
  return `<div class="brandrow">${markSVG()}<div class="bn"><b>${esc(a)}</b>${b ? `<i>${esc(b)}</i>` : ''}</div></div>`;
}
const cssStr = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"';

function wrap(title, body, foot){
  const o = location.origin;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><base href="${o}/"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>${CSS.replace('var(--foot)', cssStr(foot))}</style></head><body>
<div class="tb"><button onclick="print()">Enregistrer en PDF / Imprimer</button><span>Dans la fenêtre d'impression, choisissez « Enregistrer au format PDF ».</span></div>
<div class="page">${body}</div>
<script>
addEventListener('load', async () => {
  try { await document.fonts.ready; } catch (e) {}
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  if (!/[?&]noprint/.test(location.search) && !window.__noAutoPrint) setTimeout(() => print(), 350);
});
</script></body></html>`;
}

/* Ouvre le document dans un nouvel onglet. Renvoie false si le navigateur a bloqué l'onglet. */
export function openDoc(html){
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.open(); w.document.write(html); w.document.close();
  return true;
}

/* Identité de l'émetteur à partir du contenu du site. */
export function entrepriseFromSite(c){
  const k = c.contact, a = c.apropos;
  return { nom: c.site.nom, slogan: c.site.slogan, activite: 'Pressing · Nettoyage · Entretien', logo: c.site.logo || '',
    adresse: [k.quartier, k.ville, k.pays].filter(Boolean).join(', '), repere: k.repere || '', telephone: k.telephone || '', whatsapp: k.whatsapp || '',
    email: k.email || '', site: location.origin.replace(/^https?:\/\//, ''), formeJuridique: a.formeJuridique || '', rccm: a.rccm || '', nif: a.nif || '' };
}
const footLine = e => [e.nom, e.adresse, e.telephone && 'Tél. ' + e.telephone, e.email, e.rccm && 'RCCM ' + e.rccm, e.nif && 'NIF ' + e.nif].filter(Boolean).join('  ·  ');

/* ---------- Publications ---------- */
function endCard(c, url, label){
  const e = entrepriseFromSite(c), k = c.contact;
  const lines = [k.telephone && 'Tél. ' + esc(k.telephone), k.whatsapp && 'WhatsApp +' + esc(String(k.whatsapp).replace(/[^0-9]/g, '')), k.email && esc(k.email)].filter(Boolean).join(' · ');
  return `<div class="endcard">${qrSVG(url)}<div><b>${esc(label)}</b><p>${esc(url.replace(/^https?:\/\//, ''))}</p><p style="margin-top:6px"><b style="display:inline">${esc(e.nom)}</b> — ${esc(c.site.slogan)}${lines ? '<br>' + lines : ''}${adresseLigne(c) ? '<br>' + esc(adresseLigne(c)) : ''}</p></div></div>`;
}
const sigHTML = c => `<p class="sig">${esc(c.site.signature).replace(/(propre, sain et durable)/i, '<em>$1</em>')}</p>`;
const sourcesHTML = f => {
  const s = (f.sources || []).filter(x => safeUrl(x.url));
  return s.length ? `<div class="sources"><h2>Sources</h2><ol>${s.map(x => `<li>${esc(x.titre || x.url)}<br><span>${esc(x.url)}</span></li>`).join('')}</ol></div>` : '';
};

function ficheBody(c, f, withEnd = true){
  const url = location.origin + '/pollution/' + f.slug;
  return `<section class="hero green">${ARCS}<div class="top">${brand(entrepriseFromSite(c), true)}<span class="kicker">Comprendre la pollution${f.theme ? ' · ' + esc(f.theme) : ''}</span></div>
    <h1>${esc(f.titre)}</h1>${f.resume ? `<p>${esc(f.resume)}</p>` : ''}</section>
    ${f.image ? `<div class="photo"><img src="${esc(f.image)}" alt=""></div>` : ''}
    ${f.geste ? `<div class="geste"><span class="gi">!</span><div><b>Le geste à retenir</b><p>${esc(f.geste)}</p></div></div>` : ''}
    <div class="prose">${md(f.corps)}</div>${sourcesHTML(f)}
    ${withEnd ? endCard(c, url, 'Lire et partager cette fiche en ligne') + sigHTML(c) : ''}`;
}
export function docFiche(c, f){ return wrap(f.titre + ' — ' + c.site.nom, ficheBody(c, f), footLine(entrepriseFromSite(c))); }

export function docLivret(c, fiches){
  const e = entrepriseFromSite(c);
  const cover = `<section class="hero green cover">${ARCS}<div class="top">${brand(e, true)}<span class="kicker">Sensibilisation</span></div>
    <div style="position:relative"><h1>Comprendre la pollution pour mieux s'en protéger</h1><p>${esc(c.accueil.textePollution)}</p>
    <div class="toc"><ol>${fiches.map(f => `<li>${esc(f.titre)}</li>`).join('')}</ol></div></div>
    <p style="font-weight:800;font-size:13pt;color:#fff">${esc(c.site.signature)}</p></section>`;
  const pages = fiches.map(f => `<div class="brk">${ficheBody(c, f, false)}</div>`).join('');
  const end = `${endCard(c, location.origin + '/pollution', 'Toutes nos fiches en ligne')}${sigHTML(c)}`;
  return wrap('Fiches « Comprendre la pollution » — ' + c.site.nom, cover + pages + end, footLine(e));
}

export function docAction(c, a){
  const url = location.origin + '/actions/' + a.slug;
  const body = `<section class="hero">${ARCS}<div class="top">${brand(entrepriseFromSite(c), true)}<span class="kicker">Nos actions</span></div>
    <h1>${esc(a.titre)}</h1>${a.resume ? `<p>${esc(a.resume)}</p>` : ''}<p class="meta">${esc(fmtDate(a.date))}${a.lieu ? ' · ' + esc(a.lieu) : ''}</p></section>
    ${a.image ? `<div class="photo"><img src="${esc(a.image)}" alt=""></div>` : ''}<div class="prose">${md(a.corps)}</div>
    ${(a.photos || []).length ? `<div class="gal">${a.photos.map(p => `<img src="${esc(p)}" alt="">`).join('')}</div>` : ''}
    ${endCard(c, url, 'Voir cette action en ligne')}${sigHTML(c)}`;
  return wrap(a.titre + ' — ' + c.site.nom, body, footLine(entrepriseFromSite(c)));
}

export function docService(c, s){
  const url = location.origin + '/services/' + s.slug;
  const body = `<section class="hero">${ARCS}<div class="top">${brand(entrepriseFromSite(c), true)}<span class="kicker">Nos services</span></div>
    <h1>${esc(s.titre)}</h1>${s.resume ? `<p>${esc(s.resume)}</p>` : ''}</section>
    ${s.image ? `<div class="photo"><img src="${esc(s.image)}" alt=""></div>` : ''}
    <div class="prose">${md(s.description)}</div>
    ${(s.inclus || []).length ? `<div class="box" style="margin-top:14px;background:var(--sky);border:0"><h3>Ce que nous proposons</h3><ul class="checks">${s.inclus.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>` : ''}
    <div style="display:flex;gap:10px;margin-top:12px">${s.pour ? `<div class="box" style="flex:1"><b style="font-size:7.5pt;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)">Pour qui</b><p style="font-weight:600;color:var(--ink)">${esc(s.pour)}</p></div>` : ''}${s.tarif ? `<div class="box" style="flex:1"><b style="font-size:7.5pt;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)">Tarif</b><p style="font-weight:600;color:var(--ink)">${esc(s.tarif)}</p></div>` : ''}</div>
    ${endCard(c, url, 'Demander un devis en ligne')}${sigHTML(c)}`;
  return wrap(s.titre + ' — ' + c.site.nom, body, footLine(entrepriseFromSite(c)));
}

/* ---------- Devis ---------- */
const DCSS = `
.dh{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:12px;border-bottom:3px solid transparent;border-image:linear-gradient(90deg,var(--royal),var(--azure),#4BE3C1) 1}
.dh .ttl{text-align:right}
.dh .ttl h1{font-size:26pt;font-weight:800;letter-spacing:.04em;color:var(--navy2)}
.dh .ttl p{font-size:9pt;color:var(--muted)}
.dh .ttl p b{color:var(--ink)}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}
.parties .box h3{font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;color:var(--royal);margin-bottom:5px}
.parties .box p{font-size:9pt}
.parties .box .n{font-weight:800;color:var(--ink);font-size:10.5pt}
.parties .cl{background:var(--sky);border-color:var(--sky)}
.obj{margin-top:12px;font-size:10pt}
.obj b{color:var(--ink)}
table{width:100%;border-collapse:collapse;margin-top:12px;font-size:9.3pt}
thead{display:table-header-group}
th{background:var(--navy);color:#fff;text-align:left;font-weight:700;padding:7px 8px;font-size:8.3pt;letter-spacing:.04em}
th:first-child{border-radius:8px 0 0 8px}th:last-child{border-radius:0 8px 8px 0}
td{padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}
tr{break-inside:avoid}
td.r,th.r{text-align:right;white-space:nowrap}
td .ds{display:block;font-size:8.3pt;color:var(--muted);margin-top:2px;white-space:pre-line}
td b{color:var(--ink)}
.tot{display:flex;justify-content:space-between;gap:16px;margin-top:12px;break-inside:avoid}
.tot .lettres{flex:1;font-size:9pt;background:var(--sky);border-radius:12px;padding:12px 14px;align-self:flex-start}
.tot .lettres b{color:var(--navy2)}
.tot table{width:86mm;margin:0}
.tot td{padding:5px 8px}
.tot .grand td{background:linear-gradient(135deg,var(--royal),var(--azure));color:#fff;font-weight:800;font-size:11pt;border:0}
.tot .grand td:first-child{border-radius:8px 0 0 8px}.tot .grand td:last-child{border-radius:0 8px 8px 0}
.cond{margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:12px;break-inside:avoid}
.cond.one{grid-template-columns:1fr}
.cond h3{font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;color:var(--royal);margin-bottom:5px}
.cond .prose{margin-top:0;font-size:8.8pt}
.signs{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px;break-inside:avoid}
.signs .box{height:27mm}
.signs h3{font-size:8.5pt;color:var(--ink)}
.signs p{font-size:7.8pt;color:var(--muted)}
`;

export function docDevis(d){
  const e = d.entreprise || {}, cl = d.client || {}, t = totals(d), dev = d.devise || 'FCFA';
  const valid = d.date && d.validite ? new Date(new Date(d.date + 'T12:00:00').getTime() + Number(d.validite) * 86400000).toISOString().slice(0, 10) : '';
  const emet = [e.adresse && esc(e.adresse), e.repere && esc(e.repere), e.telephone && 'Tél. ' + esc(e.telephone), e.whatsapp && 'WhatsApp +' + esc(String(e.whatsapp).replace(/[^0-9]/g, '')), e.email && esc(e.email), e.site && esc(e.site),
    [e.formeJuridique, e.rccm && 'RCCM ' + e.rccm, e.nif && 'NIF ' + e.nif].filter(Boolean).map(esc).join(' · ')].filter(Boolean).join('<br>');
  const cli = [cl.societe && cl.nom ? esc(cl.nom) : '', cl.adresse && esc(cl.adresse), cl.telephone && 'Tél. ' + esc(cl.telephone), cl.email && esc(cl.email)].filter(Boolean).join('<br>');
  const rows = t.lignes.map((l, i) => `<tr><td>${i + 1}</td><td><b>${esc(l.designation)}</b>${l.description ? `<span class="ds">${esc(l.description)}</span>` : ''}</td><td class="r">${esc(fmtNum(l.quantite))}</td><td>${esc(l.unite || '')}</td><td class="r">${esc(fmtNum(l.prix))}</td><td class="r"><b>${esc(fmtNum(l.montant))}</b></td></tr>`).join('');
  const trow = (k, v, cls = '') => `<tr class="${cls}"><td>${k}</td><td class="r">${v}</td></tr>`;
  const tt = [
    trow('Sous-total', esc(fmtMoney(t.sousTotal, dev))),
    t.remise ? trow(`Remise${(d.remise || {}).type !== 'montant' ? ' (' + esc(String(d.remise.valeur)) + ' %)' : ''}`, '− ' + esc(fmtMoney(t.remise, dev))) : '',
    (d.tva || {}).appliquer ? trow('Total HT', esc(fmtMoney(t.ht, dev))) + trow(`TVA (${esc(String(d.tva.taux))} %)`, esc(fmtMoney(t.tva, dev))) : '',
    trow((d.tva || {}).appliquer ? 'Total TTC' : 'Total', esc(fmtMoney(t.ttc, dev)), 'grand'),
    t.acompte ? trow(`Acompte à la commande (${esc(String(d.acompte))} %)`, esc(fmtMoney(t.acompte, dev))) + trow('Reste à payer', esc(fmtMoney(t.reste, dev))) : ''
  ].join('');
  const devLettres = /fcfa|cfa/i.test(dev) ? 'francs CFA' : dev;
  const body = `<style>${DCSS}</style>
    <div class="dh">${brand(e)}<div class="ttl"><h1>DEVIS</h1><p>N° <b>${esc(d.numero || 'à attribuer')}</b></p><p>Date : <b>${esc(fmtDate(d.date))}</b></p>${valid ? `<p>Valable jusqu'au : <b>${esc(fmtDate(valid))}</b></p>` : ''}</div></div>
    ${e.slogan || e.activite ? `<p style="font-size:8.5pt;color:var(--muted);margin-top:6px">${esc([e.activite, e.slogan].filter(Boolean).join(' — '))}</p>` : ''}
    <div class="parties"><div class="box"><h3>Émetteur</h3><p class="n">${esc(e.nom)}</p><p>${emet}</p></div>
      <div class="box cl"><h3>Client</h3><p class="n">${esc(cl.societe || cl.nom || '—')}</p><p>${cli}</p></div></div>
    ${d.objet || d.lieu ? `<p class="obj">${d.objet ? `<b>Objet :</b> ${esc(d.objet)}` : ''}${d.objet && d.lieu ? '<br>' : ''}${d.lieu ? `<b>Lieu d'intervention :</b> ${esc(d.lieu)}` : ''}</p>` : ''}
    <table><thead><tr><th style="width:7mm">#</th><th>Désignation</th><th class="r">Qté</th><th>Unité</th><th class="r">Prix unitaire</th><th class="r">Montant (${esc(dev)})</th></tr></thead><tbody>${rows || '<tr><td colspan="6" style="color:var(--muted)">Aucune prestation.</td></tr>'}</tbody></table>
    <div class="tot"><div class="lettres">Arrêté le présent devis à la somme de :<br><b>${esc(cap(enLettres(t.ttc)))} ${esc(devLettres)}</b>${(d.tva || {}).appliquer ? ' (toutes taxes comprises)' : ''}.</div><table>${tt}</table></div>
    ${d.conditions || d.paiement ? `<div class="cond${d.conditions && d.paiement ? '' : ' one'}">${d.conditions ? `<div class="box"><h3>Conditions</h3><div class="prose">${md(d.conditions)}</div></div>` : ''}${d.paiement ? `<div class="box"><h3>Modalités de paiement</h3><div class="prose">${md(d.paiement)}</div></div>` : ''}</div>` : ''}
    ${d.notes ? `<div class="box" style="margin-top:12px"><div class="prose" style="margin-top:0;font-size:9pt">${md(d.notes)}</div></div>` : ''}
    <div class="signs"><div class="box"><h3>Pour ${esc(e.nom)}</h3><p>${esc(d.signataire || 'La Direction')}</p></div><div class="box"><h3>Le client</h3><p>Date, signature et mention « Bon pour accord »</p></div></div>`;
  return wrap(`Devis ${d.numero || ''} — ${cl.societe || cl.nom || ''}`.trim(), body, footLine(e));
}
