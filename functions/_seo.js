/* Préparation des pages côté serveur : titre, description, aperçu de partage (WhatsApp, Facebook…),
   données structurées pour Google et contenu intégré à la page (aucune requête supplémentaire au chargement).
   Fonctions pures, testables hors Cloudflare. */
import { esc, routeInfo, adresseLigne, visibleServices, allPaths } from '../assets/common.js';

const abs = (u, origin) => { try { return u ? new URL(u, origin).toString() : ''; } catch (e) { return ''; } };

export function jsonLd(c, origin){
  const k = c.contact, o = {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', name: c.site.nom, slogan: c.site.slogan,
    description: c.site.description, url: origin + '/', image: abs(c.site.logo || c.site.ogImage, origin),
    address: { '@type': 'PostalAddress', addressLocality: k.ville || undefined, addressCountry: 'TG', streetAddress: [k.quartier, k.repere].filter(Boolean).join(', ') || undefined },
    makesOffer: visibleServices(c).map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.titre, description: s.resume } }))
  };
  if (k.telephone) o.telephone = k.telephone;
  if (k.email) o.email = k.email;
  if (k.zones) o.areaServed = k.zones;
  const same = ['facebook', 'instagram', 'tiktok', 'youtube', 'x'].map(n => k[n]).filter(u => /^https?:/i.test(u || ''));
  if (same.length) o.sameAs = same;
  return JSON.stringify(o).replace(/</g, '\\u003c');
}

export function renderPage(html, c, published, url){
  const u = new URL(url), origin = u.origin, path = u.pathname.replace(/\/+$/, '') || '/';
  const info = routeInfo(c, path);
  const img = abs(info.img || c.site.ogImage, origin);
  const canon = origin + (path === '/' ? '/' : path);
  const tags = [
    `<meta name="description" content="${esc(info.desc)}">`,
    `<link rel="canonical" href="${esc(canon)}">`,
    `<meta property="og:type" content="${info.type === 'fiche' || info.type === 'action' ? 'article' : 'website'}">`,
    `<meta property="og:site_name" content="${esc(c.site.nom)}">`,
    `<meta property="og:locale" content="fr_FR">`,
    `<meta property="og:title" content="${esc(info.titre)}">`,
    `<meta property="og:description" content="${esc(info.desc)}">`,
    `<meta property="og:url" content="${esc(canon)}">`,
    img && `<meta property="og:image" content="${esc(img)}">`,
    `<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">`,
    info.ok ? '' : '<meta name="robots" content="noindex">',
    path === '/' ? `<script type="application/ld+json">${jsonLd(c, origin)}</script>` : ''
  ].filter(Boolean).join('\n');
  let out = html.replace(/<meta name="description"[^>]*>\s*/i, '').replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(info.titre)}</title>`);
  out = out.replace('<!--NECO_HEAD-->', tags);
  const data = JSON.stringify(published || {}).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  out = out.replace('<!--NECO_DATA-->', `<script id="neco-content" type="application/json">${data}</script>`);
  return { html: out, status: info.ok ? 200 : 404 };
}

export function sitemap(c, origin){
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    allPaths(c).map(p => `  <url><loc>${esc(origin + p)}</loc></url>`).join('\n') + '\n</urlset>\n';
}
