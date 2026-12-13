/* Utilitaires partagés des Pages Functions (le préfixe _ exclut ce fichier du routage).
   Variables d'environnement (Cloudflare Pages → Settings → Variables and Secrets) :
   - ADMIN_EMAIL, ADMIN_PASSWORD : identifiants de l'administration
   - AUTH_SECRET  : longue chaîne aléatoire (signature des jetons de session)
   - GITHUB_TOKEN : jeton « fine-grained », permission Contents : Read and write sur le dépôt
   - GITHUB_REPO  : "proprietaire/depot"   - GITHUB_BRANCH : "main" (par défaut)
   Liaison D1 : DB (tables de schema.sql), pour les demandes de devis. */

const enc = s => new TextEncoder().encode(s);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

export async function sign(exp, secret){
  const key = await crypto.subtle.importKey('raw', enc(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return exp + '.' + hex(await crypto.subtle.sign('HMAC', key, enc(String(exp))));
}

/* Comparaison à temps constant (évite de deviner un secret caractère par caractère). */
export function same(a, b){
  a = String(a || ''); b = String(b || '');
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

export async function verifyToken(token, secret){
  if (!token || !secret) return false;
  const exp = Number(String(token).split('.')[0]);
  if (!exp || Date.now() > exp) return false;
  return same(await sign(exp, secret), token);
}

export const bearer = request => (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
export const requireAdmin = (request, env) => verifyToken(bearer(request), env.AUTH_SECRET);

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra) });

export async function sha256(s){ return hex(await crypto.subtle.digest('SHA-256', enc(s))); }

/* ---------- GitHub (stockage du contenu et des médias) ---------- */
export const ghBranch = env => env.GITHUB_BRANCH || 'main';
export const ghReady = env => !!(env.GITHUB_TOKEN && env.GITHUB_REPO);
export const ghHeaders = env => ({
  'Authorization': 'Bearer ' + env.GITHUB_TOKEN,
  'Accept': 'application/vnd.github+json',
  'User-Agent': 'neco-chap-togo-site'
});
export const ghContentsUrl = (env, path) => `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${path}`;

export async function ghPutFile(env, path, base64Content, message){
  let sha;
  const meta = await fetch(ghContentsUrl(env, path) + '?ref=' + ghBranch(env), { headers: ghHeaders(env) });
  if (meta.ok) sha = (await meta.json()).sha;
  const res = await fetch(ghContentsUrl(env, path), {
    method: 'PUT', headers: ghHeaders(env),
    body: JSON.stringify({ message, branch: ghBranch(env), content: base64Content, sha })
  });
  return res.ok;
}

/* Encode une chaîne UTF-8 en base64 (par morceaux, sans dépasser la pile). */
export function b64utf8(s){
  const bytes = enc(s); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export const unb64 = b64 => Uint8Array.from(atob(String(b64).replace(/\n/g, '')), c => c.charCodeAt(0));
