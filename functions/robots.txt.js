/* /robots.txt — autorise l'indexation du site, pas de l'administration ni de l'API. */
export function onRequestGet({ request }){
  const o = new URL(request.url).origin;
  return new Response(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${o}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
