/* POST /api/login — { email, password } → { token } (valable 12 h) */
import { sign, json, same } from './_utils.js';

export async function onRequestPost({ request, env }){
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.AUTH_SECRET) return json({ error: 'not_configured' }, 503);
  const { email, password } = await request.json().catch(() => ({}));
  const okEmail = same(String(email || '').trim().toLowerCase(), String(env.ADMIN_EMAIL).trim().toLowerCase());
  const okPass = same(password, env.ADMIN_PASSWORD);
  if (!okEmail || !okPass){
    await new Promise(r => setTimeout(r, 800));   // ralentit les essais successifs
    return json({ error: 'invalid_credentials' }, 401);
  }
  return json({ token: await sign(Date.now() + 12 * 3600 * 1000, env.AUTH_SECRET) });
}
