/* Toutes les pages du site : sert index.html préparé pour l'adresse demandée (titre, aperçu de partage, contenu).
   Les fichiers (assets, images, admin…) et l'API passent sans modification. */
import { renderPage } from './_seo.js';
import { loadPublished } from './api/content.js';
import { withDefaults } from '../assets/common.js';

export async function onRequestGet(ctx){
  const { request, env, next } = ctx;
  const url = new URL(request.url);
  const p = url.pathname;
  if (p.startsWith('/assets/') || p.startsWith('/admin') || p.startsWith('/api/') || p.startsWith('/media/') || /\.[a-z0-9]{2,5}$/i.test(p)) return next();
  // /chemin/ → /chemin (une seule adresse par page)
  if (p.length > 1 && p.endsWith('/')) return Response.redirect(url.origin + p.replace(/\/+$/, '') + url.search, 301);
  const asset = await env.ASSETS.fetch(new Request(url.origin + '/', request));
  if (!asset.ok) return asset;
  const html = await asset.text();
  let published = {};
  try { published = await loadPublished(env, request.url); } catch (e) {}
  const { html: out, status } = renderPage(html, withDefaults(published), published, request.url);
  return new Response(out, { status, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin'
  } });
}
