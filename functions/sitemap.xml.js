/* /sitemap.xml — plan du site généré à partir du contenu publié. */
import { sitemap } from './_seo.js';
import { loadPublished } from './api/content.js';
import { withDefaults } from '../assets/common.js';

export async function onRequestGet({ request, env }){
  const c = withDefaults(await loadPublished(env, request.url).catch(() => ({})));
  return new Response(sitemap(c, new URL(request.url).origin), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
}
