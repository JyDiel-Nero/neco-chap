/* NECO CHAP TOGO — site public (rendu côté navigateur, contenu fourni par la page ou par /api/content). */
import { ICONS, BRANDS } from './icons.js';
import { markSVG, arcsSVG, splitName } from './brand.js';
import { esc, md, mdInline, withDefaults, routeInfo, fmtDate, waLink, telLink, visibleServices, publishedFiches,
  publishedActions, adresseLigne, safeUrl } from './common.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, cls = 'ic') => ICONS[n] ? `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>` : '';
const bi = (n, cls = 'bi') => BRANDS[n] ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${BRANDS[n]}"/></svg>` : '';
const img = (src, alt = '', eager) => src && safeUrl(src) ? `<img src="${esc(src)}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">` : '';

/* ---------- Contenu ---------- */
const PREVIEW = new URLSearchParams(location.search).has('apercu');
async function loadContent(){
  if (PREVIEW){
    try { const d = JSON.parse(localStorage.getItem('neco-brouillon') || 'null'); if (d) return withDefaults(d); } catch (e) {}
  }
  const tag = $('#neco-content');
  if (tag && tag.textContent.trim()){
    try { return withDefaults(JSON.parse(tag.textContent)); } catch (e) {}
  }
  try {
    const r = await fetch('/api/content', { cache: 'no-cache' });
    if (r.ok) return withDefaults(await r.json());
  } catch (e) {}
  return withDefaults({});
}
let C;

/* ---------- Éléments communs ---------- */
const NAV = [['/', 'Accueil'], ['/services', 'Nos services'], ['/pollution', 'Comprendre la pollution'], ['/qui-sommes-nous', 'Qui sommes-nous'], ['/actions', 'Nos actions'], ['/contact', 'Contact']];
const isOn = (href, path) => href === '/' ? path === '/' : path === href || path.startsWith(href + '/');

function brandHTML(){
  const [a, b] = splitName(C.site.nom);
  if (C.site.logo) return `<a class="brand" href="/" aria-label="${esc(C.site.nom)}, accueil"><img class="logo" src="${esc(C.site.logo)}" alt="${esc(C.site.nom)}"></a>`;
  return `<a class="brand" href="/" aria-label="${esc(C.site.nom)}, accueil">${markSVG()}<span class="bn"><span class="b1">${esc(a)}</span>${b ? `<span class="b2">${esc(b)}</span>` : ''}</span></a>`;
}

function renderHeader(path){
  const wa = waLink(C.contact);
  $('#hdr').innerHTML = `<div class="wrap">${brandHTML()}
    <nav class="nav" aria-label="Menu principal">${NAV.map(([h, t]) => `<a href="${h}"${isOn(h, path) ? ' class="on" aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
    <a class="btn btn-primary btn-sm cta" href="/contact">Demander un devis</a>
    <button class="burger" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="mnav">${ic('menu')}</button></div>`;
  $('#mnav').innerHTML = NAV.map(([h, t]) => `<a href="${h}"${isOn(h, path) ? ' class="on"' : ''}>${t}${ic('chevron-right')}</a>`).join('') +
    `<a class="btn btn-primary" href="/contact">Demander un devis</a>` + (wa ? `<a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">${bi('whatsapp')} WhatsApp</a>` : '');
  $('#hdr .burger').onclick = () => toggleMenu();
}
function toggleMenu(force){
  const open = force !== undefined ? force : !$('#mnav').classList.contains('open');
  $('#mnav').classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
  const b = $('#hdr .burger');
  if (b){ b.setAttribute('aria-expanded', open); b.innerHTML = ic(open ? 'x' : 'menu'); b.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu'); }
}

function socialLinks(){
  const k = C.contact, L = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['x', 'X']];
  const h = L.filter(([n]) => safeUrl(k[n])).map(([n, t]) => `<a href="${esc(k[n])}" target="_blank" rel="noopener" aria-label="${t}">${bi(n)}</a>`).join('');
  return h ? `<div class="socials">${h}</div>` : '';
}

function renderFooter(){
  const k = C.contact, wa = waLink(k), adr = adresseLigne(C);
  const contacts = [
    k.telephone && `<li class="ci-l">${ic('phone')}<a href="${telLink(k.telephone)}">${esc(k.telephone)}</a></li>`,
    wa && `<li class="ci-l">${ic('message-circle')}<a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a></li>`,
    k.email && `<li class="ci-l">${ic('mail')}<a href="mailto:${esc(k.email)}">${esc(k.email)}</a></li>`,
    adr && `<li class="ci-l">${ic('map-pin')}<span>${esc(adr)}${k.repere ? `<br><small>${esc(k.repere)}</small>` : ''}</span></li>`
  ].filter(Boolean).join('');
  const sig = esc(C.site.signature).replace(/(propre, sain et durable|propre|sain|durable)/i, '<em>$1</em>');
  $('#ftr').innerHTML = `${arcsSVG()}<div class="wrap"><div class="cols">
    <div>${brandHTML()}<p class="d">${esc(C.site.description)}</p>${socialLinks()}</div>
    <div><h4>Nos services</h4><ul>${visibleServices(C).map(s => `<li><a href="/services/${esc(s.slug)}">${esc(s.titre)}</a></li>`).join('')}</ul></div>
    <div><h4>S'informer</h4><ul><li><a href="/pollution">Comprendre la pollution</a></li>${publishedFiches(C).slice(0, 4).map(f => `<li><a href="/pollution/${esc(f.slug)}">${esc(f.titre.split(':')[0])}</a></li>`).join('')}<li><a href="/actions">Nos actions</a></li><li><a href="/qui-sommes-nous">Qui sommes-nous</a></li></ul></div>
    <div><h4>Nous contacter</h4><ul>${contacts}<li><a class="btn btn-primary btn-sm" href="/contact" style="margin-top:8px;color:#fff">Demander un devis</a></li></ul></div>
  </div>
  <div class="sig">${ic('leaf')}<span>${sig}</span></div>
  <div class="bottom"><span>© ${new Date().getFullYear()} ${esc(C.site.nom)}. ${esc(C.site.slogan)}</span>
  <nav aria-label="Informations légales"><a href="/mentions-legales">Mentions légales</a><a href="/confidentialite">Confidentialité</a><a class="admin-l" href="/admin/" rel="nofollow">Administration</a></nav></div></div>`;
  $('#wa').innerHTML = wa ? `<a class="wa-float" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Nous écrire sur WhatsApp">${bi('whatsapp', '')}</a>` : '';
}

const crumbs = items => `<nav class="crumbs" aria-label="Fil d'Ariane"><a href="/">Accueil</a>${items.map(([h, t]) => `${ic('chevron-right')}${h ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}`).join('')}</nav>`;
const pageHero = (items, title, lead, extra = '', cls = '') => `<section class="phero ${cls}">${arcsSVG()}<div class="wrap">${crumbs(items)}${extra}<h1>${esc(title)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}</div></section>`;

const serviceCard = s => `<a class="card rv" href="/services/${esc(s.slug)}">${s.image ? `<div class="img">${img(s.image, s.titre)}</div>` : `<div class="ti">${ic(s.icone || 'sparkles')}</div>`}<h3>${esc(s.titre)}</h3><p>${esc(s.resume)}</p><span class="more">En savoir plus ${ic('arrow-right')}</span></a>`;
const ficheCard = f => `<a class="fiche-card rv" href="/pollution/${esc(f.slug)}"><div class="ti">${ic(f.icone || 'leaf')}</div><div>${f.theme ? `<span class="tag">${esc(f.theme)}</span>` : ''}<h3>${esc(f.titre)}</h3><p>${esc(f.resume)}</p></div></a>`;
const actionCard = a => `<a class="card rv" href="/actions/${esc(a.slug)}">${a.image ? `<div class="img">${img(a.image, a.titre)}</div>` : `<div class="ti">${ic('megaphone')}</div>`}<span class="when">${ic('calendar')}${esc(fmtDate(a.date))}${a.lieu ? ` · ${esc(a.lieu)}` : ''}</span><h3>${esc(a.titre)}</h3><p>${esc(a.resume)}</p><span class="more">Lire ${ic('arrow-right')}</span></a>`;

function ctaBand(){
  const wa = waLink(C.contact);
  return `<section class="sec tight"><div class="wrap"><div class="band rv">${arcsSVG()}<div><span class="leaf">${ic('leaf')}</span><h2>${esc(C.site.signature)}</h2><p>Un besoin de pressing, de nettoyage ou d'entretien ? Parlons-en.</p></div>
    <div class="actions"><a class="btn btn-white" href="/contact">Demander un devis ${ic('arrow-right')}</a>${wa ? `<a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">${bi('whatsapp')} WhatsApp</a>` : ''}</div></div></div></section>`;
}

/* ---------- Pages ---------- */
function pAccueil(){
  const a = C.accueil, k = C.contact, wa = waLink(k), sv = visibleServices(C), fi = publishedFiches(C), ac = publishedActions(C);
  const titre = esc(a.titre).replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');
  const right = a.image
    ? `<div class="hero-img">${img(a.image, C.site.nom, true)}</div><div class="badge-float">${ic('leaf')}<span>${esc(C.site.signature)}</span></div>`
    : `<div class="panel"><h2>Nos services</h2><ul>${sv.map(s => `<li><a href="/services/${esc(s.slug)}"><span class="ti">${ic(s.icone)}</span>${esc(s.titre)}${ic('chevron-right', 'ic go')}</a></li>`).join('')}</ul><div class="badge-float">${ic('leaf')}<span>${esc(C.site.signature)}</span></div></div>`;
  const meta = [k.ville && `<span>${ic('map-pin')}${esc([k.quartier, k.ville].filter(Boolean).join(', '))}</span>`, k.zones && `<span>${ic('globe')}${esc(k.zones)}</span>`, wa && `<span>${ic('message-circle')}Réponse sur WhatsApp</span>`].filter(Boolean).join('');
  const feat = (() => { const g = fi.find(f => f.slug === 'gestes-simples'); const o = fi.filter(f => f !== g).slice(0, g ? 3 : 4); return g ? [...o, g] : o; })();
  return `<section class="hero">${arcsSVG()}<div class="wrap">
      <div><span class="chip"><span class="dot"></span>${esc(a.surtitre)}</span><h1>${titre}</h1><p class="lead">${esc(a.texte)}</p>
      <div class="actions"><a class="btn btn-white" href="/contact">Demander un devis ${ic('arrow-right')}</a><a class="btn btn-ghost" href="/pollution">${ic('leaf')} Comprendre la pollution</a></div>
      ${meta ? `<div class="meta">${meta}</div>` : ''}</div>
      <div${a.image ? '' : ' class="side-panel"'}>${right}</div></div>
      <svg class="curve" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90V40C240 80 480 90 720 70S1200 10 1440 30V90Z" fill="currentColor"/></svg></section>
    <section class="promises"><div class="wrap"><div class="grid">${a.promesses.map(p => `<div class="promise rv"><div class="ti">${ic(p.icone || 'check')}</div><div><h3>${esc(p.titre)}</h3><p>${esc(p.texte)}</p></div></div>`).join('')}</div></div></section>
    <section class="sec" id="services"><div class="wrap"><div class="sec-head"><div><span class="eyebrow">Nos services</span><h2>Tout l'entretien, avec une seule équipe</h2><p>Pour les particuliers comme pour les professionnels, ponctuellement ou régulièrement.</p></div><a class="btn btn-line" href="/services">Tous nos services ${ic('arrow-right')}</a></div>
      <div class="cards">${sv.map(serviceCard).join('')}</div></div></section>
    ${fi.length ? `<section class="sec pol"><div class="wrap"><div class="intro rv"><span class="eyebrow green">Informer · Sensibiliser</span><h2 class="h2">${esc(a.titrePollution)}</h2><p>${esc(a.textePollution)}</p><a class="btn btn-primary" href="/pollution">Toutes les fiches ${ic('arrow-right')}</a></div>
      <div class="fiches">${feat.map(ficheCard).join('')}</div></div></section>` : ''}
    <section class="sec"><div class="wrap"><div class="mission rv"><div class="v">${arcsSVG()}<span class="eyebrow">Notre vision</span><h2>${esc(C.apropos.vision)}</h2></div>
      <div class="m"><span class="eyebrow">Notre mission</span><p>${esc(C.apropos.mission)}</p><a class="btn btn-line" href="/qui-sommes-nous">Qui sommes-nous ${ic('arrow-right')}</a></div></div></div></section>
    <section class="sec sky"><div class="wrap"><div class="sec-head"><div><span class="eyebrow">Comment ça marche</span><h2>Trois étapes, et c'est propre</h2></div></div>
      <div class="steps">${a.etapes.map(e => `<div class="step rv"><h3>${esc(e.titre)}</h3><p>${esc(e.texte)}</p></div>`).join('')}</div></div></section>
    ${ac.length ? `<section class="sec"><div class="wrap"><div class="sec-head"><div><span class="eyebrow">Sur le terrain</span><h2>Nos dernières actions</h2></div><a class="btn btn-line" href="/actions">Toutes nos actions ${ic('arrow-right')}</a></div><div class="cards">${ac.slice(0, 3).map(actionCard).join('')}</div></div></section>` : ''}
    ${ctaBand()}`;
}

function pServices(){
  return pageHero([[null, 'Nos services']], 'Nos services', 'Pressing, nettoyage, entretien, espaces verts, commerce général et sensibilisation : une seule équipe pour des lieux et des vêtements impeccables.') +
    `<section class="sec"><div class="wrap"><div class="cards">${visibleServices(C).map(serviceCard).join('')}</div></div></section>${ctaBand()}`;
}

function pService(s){
  const wa = waLink(C.contact, `Bonjour ${C.site.nom}, je souhaite un devis pour : ${s.titre}.`);
  const k = C.contact;
  return pageHero([['/services', 'Nos services'], [null, s.titre]], s.titre, s.resume, `<div class="ti">${ic(s.icone)}</div>`) +
    `<section class="sec"><div class="wrap layout"><div>${s.image ? `<div class="photo">${img(s.image, s.titre, true)}</div>` : ''}<div class="prose">${md(s.description)}</div>
      ${(s.inclus || []).length ? `<div class="inc"><h2>Ce que nous proposons</h2><ul class="checks">${s.inclus.map(i => `<li><span class="ck">${ic('check')}</span>${esc(i)}</li>`).join('')}</ul></div>` : ''}</div>
      <aside class="aside"><div class="box"><h3>En bref</h3><dl>${s.pour ? `<div><dt>Pour qui</dt><dd>${esc(s.pour)}</dd></div>` : ''}${s.tarif ? `<div><dt>Tarif</dt><dd>${esc(s.tarif)}</dd></div>` : ''}${k.zones ? `<div><dt>Zones</dt><dd>${esc(k.zones)}</dd></div>` : ''}</dl>
        <a class="btn btn-primary" href="/contact?service=${encodeURIComponent(s.slug)}">Demander un devis</a>${wa ? `<a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">${bi('whatsapp')} Écrire sur WhatsApp</a>` : ''}${k.telephone ? `<a class="btn btn-line" href="${telLink(k.telephone)}">${ic('phone')} Appeler</a>` : ''}</div></aside></div>
      <div class="wrap related"><h2>Nos autres services</h2><div class="cards">${visibleServices(C).filter(x => x !== s).slice(0, 3).map(serviceCard).join('')}</div></div></section>`;
}

function pPollution(){
  const fi = publishedFiches(C);
  return pageHero([[null, 'Comprendre la pollution']], 'Comprendre la pollution', C.accueil.textePollution, '', 'green') +
    `<section class="sec"><div class="wrap">${fi.length ? `<div class="fiche-grid">${fi.map(ficheCard).join('')}</div>` : `<div class="empty"><div class="ti">${ic('leaf')}</div><h2>Les fiches arrivent bientôt</h2></div>`}</div></section>${ctaBand()}`;
}

function shareBar(title){
  const u = location.origin + location.pathname;
  return `<div class="share"><span>Partager :</span><a class="btn btn-wa" href="https://wa.me/?text=${encodeURIComponent(title + ' ' + u)}" target="_blank" rel="noopener">${bi('whatsapp')} WhatsApp</a><a class="btn btn-line" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}" target="_blank" rel="noopener">${bi('facebook')} Facebook</a><button class="btn btn-line" data-copy="${esc(u)}">${ic('copy')} Copier le lien</button></div>`;
}

function pFiche(f){
  const svc = visibleServices(C).find(s => s.slug === 'sensibilisation');
  return pageHero([['/pollution', 'Comprendre la pollution'], [null, f.titre]], f.titre, f.resume, `<div class="ti">${ic(f.icone || 'leaf')}</div>${f.theme ? `<span class="tag">${esc(f.theme)}</span>` : ''}${f.date ? `<span class="date">${esc(fmtDate(f.date))}</span>` : ''}`, 'green') +
    `<section class="sec"><div class="wrap layout"><article>${f.image ? `<div class="photo">${img(f.image, f.titre, true)}</div>` : ''}
      ${f.geste ? `<div class="retenir"><div class="ti">${ic('lightbulb')}</div><div><strong>Le geste à retenir</strong><p>${esc(f.geste)}</p></div></div>` : ''}
      <div class="prose">${md(f.corps)}</div>
      ${(f.sources || []).filter(s => safeUrl(s.url)).length ? `<div class="sources"><h2>Sources</h2><ol>${f.sources.filter(s => safeUrl(s.url)).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre || s.url)} ${ic('external-link')}</a></li>`).join('')}</ol></div>` : ''}
      ${shareBar(f.titre)}</article>
      <aside class="aside"><div class="box"><h3>Agir avec nous</h3><p style="color:var(--muted);font-size:.95rem;margin-bottom:8px">Vous souhaitez une action de sensibilisation dans votre école, votre quartier ou votre entreprise ?</p>${svc ? `<a class="btn btn-primary" href="/services/${esc(svc.slug)}">Nos actions de sensibilisation</a>` : ''}<a class="btn btn-line" href="/contact">Nous contacter</a></div></aside></div>
      <div class="wrap related"><h2>Autres fiches</h2><div class="fiche-grid">${publishedFiches(C).filter(x => x !== f).slice(0, 4).map(ficheCard).join('')}</div></div></section>`;
}

function pActions(){
  const ac = publishedActions(C);
  return pageHero([[null, 'Nos actions']], 'Nos actions', 'Campagnes de sensibilisation, interventions dans les écoles et les quartiers, chantiers réalisés.') +
    `<section class="sec"><div class="wrap">${ac.length ? `<div class="cards">${ac.map(actionCard).join('')}</div>` : `<div class="empty"><div class="ti">${ic('megaphone')}</div><h2>Nos premières actions seront bientôt publiées ici</h2><p>Vous souhaitez organiser une action de sensibilisation avec nous ? <a href="/contact">Écrivez-nous</a>.</p></div>`}</div></section>${ctaBand()}`;
}

function pAction(a){
  return pageHero([['/actions', 'Nos actions'], [null, a.titre]], a.titre, a.resume, `<span class="tag">${ic('calendar')} ${esc(fmtDate(a.date))}${a.lieu ? ` · ${esc(a.lieu)}` : ''}</span>`) +
    `<section class="sec"><div class="wrap"><article style="max-width:860px">${a.image ? `<div class="photo">${img(a.image, a.titre, true)}</div>` : ''}<div class="prose">${md(a.corps)}</div>
      ${(a.photos || []).length ? `<div class="gallery">${a.photos.map(p => img(p, a.titre)).join('')}</div>` : ''}${shareBar(a.titre)}</article></div></section>`;
}

function pApropos(){
  const a = C.apropos;
  return pageHero([[null, 'Qui sommes-nous']], 'Qui sommes-nous', a.intro) +
    `<section class="sec"><div class="wrap">${a.histoire ? `<div class="prose rv"><span class="eyebrow">Notre histoire</span>${md(a.histoire)}</div>` : ''}
      <div class="vm"><div class="box rv"><div class="ti">${ic('eye')}</div><h2>Notre vision</h2><p>${esc(a.vision)}</p></div><div class="box rv"><div class="ti">${ic('target')}</div><h2>Notre mission</h2><p>${esc(a.mission)}</p></div></div></div></section>
    <section class="sec sky"><div class="wrap"><div class="sec-head"><div><span class="eyebrow">Nos valeurs</span><h2>${esc(C.site.slogan)}</h2></div></div><div class="vals">${a.valeurs.map(v => `<div class="val rv"><div class="ti">${ic(v.icone || 'check')}</div><h3>${esc(v.titre)}</h3><p>${esc(v.texte)}</p></div>`).join('')}</div></div></section>
    ${(a.equipe || []).length ? `<section class="sec"><div class="wrap"><div class="sec-head"><div><span class="eyebrow">L'équipe</span><h2>Les personnes derrière le travail bien fait</h2></div></div><div class="team">${a.equipe.map(m => `<div class="member rv"><div class="ph">${img(m.photo, m.nom)}</div><h3>${esc(m.nom)}</h3><p>${esc(m.role)}</p></div>`).join('')}</div></div></section>` : ''}
    <section class="sec tight"><div class="wrap"><div class="cards">${visibleServices(C).slice(0, 6).map(serviceCard).join('')}</div>
      ${(a.formeJuridique || a.rccm || a.nif) ? `<div class="legal-row">${a.formeJuridique ? `<span><b>Forme juridique :</b> ${esc(a.formeJuridique)}</span>` : ''}${a.rccm ? `<span><b>RCCM :</b> ${esc(a.rccm)}</span>` : ''}${a.nif ? `<span><b>NIF :</b> ${esc(a.nif)}</span>` : ''}</div>` : ''}</div></section>${ctaBand()}`;
}

function pContact(){
  const k = C.contact, wa = waLink(k), adr = adresseLigne(C);
  const pre = new URLSearchParams(location.search).get('service') || '';
  const opts = visibleServices(C).map(s => `<option value="${esc(s.titre)}"${s.slug === pre ? ' selected' : ''}>${esc(s.titre)}</option>`).join('');
  const hasDirect = k.telephone || wa || k.email;
  const info = [
    wa && `<a class="ci wa" href="${esc(wa)}" target="_blank" rel="noopener"><span class="ti">${bi('whatsapp')}</span><span><small>WhatsApp</small><b>Écrivez-nous</b><span>Réponse rapide sur WhatsApp</span></span></a>`,
    k.telephone && `<a class="ci" href="${telLink(k.telephone)}"><span class="ti">${ic('phone')}</span><span><small>Téléphone</small><b>${esc(k.telephone)}</b></span></a>`,
    k.email && `<a class="ci" href="mailto:${esc(k.email)}"><span class="ti">${ic('mail')}</span><span><small>E-mail</small><b>${esc(k.email)}</b></span></a>`,
    adr && `<${safeUrl(k.lienCarte) ? `a class="ci" href="${esc(k.lienCarte)}" target="_blank" rel="noopener"` : 'div class="ci"'}><span class="ti">${ic('map-pin')}</span><span><small>${k.localPublic ? 'Adresse' : 'Basés à'}</small><b>${esc(adr)}</b>${k.repere ? `<span>${esc(k.repere)}</span>` : ''}${!k.localPublic ? `<span>Nous intervenons à domicile et sur site.</span>` : ''}${safeUrl(k.lienCarte) ? `<span style="color:var(--royal);font-weight:700">Voir sur la carte →</span>` : ''}</span></${safeUrl(k.lienCarte) ? 'a' : 'div'}>`,
    k.zones && `<div class="ci"><span class="ti">${ic('globe')}</span><span><small>Zones d'intervention</small><b>${esc(k.zones)}</b></span></div>`,
    (k.horaires || []).length && `<div class="ci"><span class="ti">${ic('clock')}</span><span style="flex:1"><small>Horaires</small><ul class="hours">${k.horaires.map(h => `<li><b>${esc(h.jours)}</b><span>${esc(h.heures)}</span></li>`).join('')}</ul></span></div>`
  ].filter(Boolean).join('');
  return pageHero([[null, 'Contact']], 'Contact et devis', 'Décrivez votre besoin : nous vous répondons rapidement avec une proposition claire.') +
    `<section class="sec"><div class="wrap contact-grid">
      <form class="form" id="devis" novalidate><h2>Demander un devis</h2><p class="sub">Les champs marqués d'un astérisque sont obligatoires.</p>
        <div class="fgrid">
          <div class="field"><label for="f-nom">Nom et prénom *</label><input id="f-nom" name="nom" autocomplete="name" required maxlength="120"></div>
          <div class="field"><label for="f-tel">Téléphone ou WhatsApp *</label><input id="f-tel" name="telephone" type="tel" autocomplete="tel" required maxlength="40" placeholder="+228 …"></div>
          <div class="field"><label for="f-mail">E-mail <span class="opt">(facultatif)</span></label><input id="f-mail" name="email" type="email" autocomplete="email" maxlength="160"></div>
          <div class="field"><label for="f-svc">Service souhaité *</label><select id="f-svc" name="service" required><option value="">Choisir…</option>${opts}<option value="Autre">Autre demande</option></select></div>
          <div class="field"><label for="f-lieu">Quartier, ville <span class="opt">(facultatif)</span></label><input id="f-lieu" name="lieu" maxlength="160"></div>
          <div class="field"><label for="f-date">Date souhaitée <span class="opt">(facultatif)</span></label><input id="f-date" name="date_souhaitee" type="date"></div>
          <div class="field full"><label for="f-msg">Votre besoin *</label><textarea id="f-msg" name="message" required maxlength="3000" placeholder="Surface, nombre de pièces, articles, fréquence…"></textarea></div>
          <div class="hp" aria-hidden="true"><label>Ne pas remplir <input name="site_web" tabindex="-1" autocomplete="off"></label></div>
          <label class="consent full"><input type="checkbox" name="consent" required> <span>J'accepte que mes informations soient utilisées pour répondre à ma demande (<a href="/confidentialite">confidentialité</a>).</span></label>
        </div>
        <button class="btn btn-primary btn-block" type="submit">${ic('send')} Envoyer ma demande</button><div class="msg" role="status" aria-live="polite"></div></form>
      <div class="cinfo">${hasDirect ? '' : `<div class="notice">${ic('info')}<span>Nos coordonnées directes seront bientôt affichées ici. En attendant, le formulaire est le moyen le plus sûr de nous joindre.</span></div>`}${info}</div></div></section>`;
}

function bindForm(){
  const f = $('#devis');
  if (!f) return;
  const t0 = Date.now();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('.msg', f), btn = $('button[type=submit]', f);
    msg.className = 'msg';
    const d = Object.fromEntries(new FormData(f).entries());
    const miss = ['nom', 'telephone', 'service', 'message'].filter(n => !String(d[n] || '').trim());
    if (miss.length || !d.consent){
      msg.className = 'msg err';
      msg.textContent = miss.length ? 'Merci de remplir les champs obligatoires.' : 'Merci de cocher la case de consentement.';
      const first = miss.length ? f.elements[miss[0]] : f.elements.consent; first && first.focus();
      return;
    }
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)){ msg.className = 'msg err'; msg.textContent = "L'adresse e-mail ne semble pas valide."; f.elements.email.focus(); return; }
    d.t = Date.now() - t0;
    btn.disabled = true; btn.innerHTML = 'Envoi…';
    try {
      const r = await fetch('/api/demande', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      if (!r.ok) throw new Error(r.status);
      f.innerHTML = `<div class="done"><div class="ti">${ic('check')}</div><h2>Merci, votre demande est bien envoyée</h2><p class="sub" style="margin-top:8px">Nous vous recontactons très vite au ${esc(d.telephone)}.</p><a class="btn btn-line" href="/" style="margin-top:12px">Retour à l'accueil</a></div>`;
    } catch (err){
      const wa = waLink(C.contact, `Bonjour ${C.site.nom}, je m'appelle ${d.nom}. Service : ${d.service}. ${d.lieu ? 'Lieu : ' + d.lieu + '. ' : ''}${d.message} (Tél. ${d.telephone})`);
      msg.className = 'msg err';
      msg.innerHTML = "L'envoi n'a pas fonctionné. " + (wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener">Envoyez votre demande par WhatsApp</a>.` : 'Merci de réessayer dans un instant.');
      btn.disabled = false; btn.innerHTML = `${ic('send')} Envoyer ma demande`;
    }
  });
}

function pLegal(title, body){ return pageHero([[null, title]], title, '') + `<section class="sec"><div class="wrap"><div class="prose">${md(body)}</div></div></section>`; }
function p404(){ return `<section class="wrap nf"><div class="big">404</div><h1>Page introuvable</h1><p>Cette page n'existe pas ou a été déplacée.</p><a class="btn btn-primary" href="/">Retour à l'accueil</a> <a class="btn btn-line" href="/contact">Nous contacter</a></section>`; }

/* ---------- Routeur ---------- */
let io;
function render(){
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const info = routeInfo(C, path);
  const views = {
    accueil: pAccueil, services: pServices, service: () => pService(info.item), pollution: pPollution, fiche: () => pFiche(info.item),
    actions: pActions, action: () => pAction(info.item), apropos: pApropos, contact: pContact,
    mentions: () => pLegal('Mentions légales', C.pages.mentions), confidentialite: () => pLegal('Politique de confidentialité', C.pages.confidentialite), '404': p404
  };
  renderHeader(path);
  $('#app').innerHTML = views[info.type]();
  document.title = info.titre;
  const md_ = $('meta[name=description]'); if (md_) md_.setAttribute('content', info.desc);
  bindForm();
  $$('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.innerHTML = `${ic('check')} Lien copié`; } catch (e) {} });
  reveal();
}
function reveal(){
  const els = $$('.rv');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches){ els.forEach(e => e.classList.add('in')); return; }
  io && io.disconnect();
  io = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));
}
function go(url, push = true){
  if (push) history.pushState({}, '', url);
  toggleMenu(false);
  render();
  if (!location.hash) window.scrollTo(0, 0);
  const h = $('#app h1'); if (h){ h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || a.target || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || u.pathname.startsWith('/admin') || u.pathname.startsWith('/api') || /\.[a-z0-9]+$/i.test(u.pathname)) return;
  e.preventDefault();
  if (u.pathname === location.pathname && u.search === location.search){ toggleMenu(false); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  go(u.pathname + u.search + (PREVIEW && !u.search.includes('apercu') ? (u.search ? '&' : '?') + 'apercu=1' : '') + u.hash);
});
addEventListener('popstate', () => go(location.href, false));
addEventListener('scroll', () => $('#hdr').classList.toggle('scrolled', scrollY > 8), { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); });

(async () => {
  C = await loadContent();
  if (PREVIEW) document.body.insertAdjacentHTML('afterbegin', '<div class="preview-bar">Aperçu du brouillon : ces modifications ne sont pas encore publiées.</div>');
  renderFooter();
  render();
  document.documentElement.classList.add('ready');
})();
