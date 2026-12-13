/* Éléments graphiques de la marque (redessinés d'après la plaquette, en attendant le logo source). */
let n = 0;
export function markSVG(cls = 'mark'){
  const id = 'nm' + (++n);
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B3FC9"/><stop offset=".55" stop-color="#1167E6"/><stop offset="1" stop-color="#22A6F5"/></linearGradient></defs><rect width="100" height="100" fill="url(#${id})"/><path d="M3 100C6 54 28 14 70 0" fill="none" stroke="#fff" stroke-width="3.6"/><path d="M10.5 100C14 58 38 18 84 0" fill="none" stroke="#fff" stroke-width="3.6"/></svg>`;
}
/* Grandes courbes décoratives reprenant le motif du logo. */
export const arcsSVG = (cls = 'arcs') => `<svg class="${cls}" viewBox="0 0 600 600" aria-hidden="true" focusable="false"><path d="M30 600C60 330 230 90 520 0" fill="none" stroke="#fff" stroke-width="22"/><path d="M95 600C130 355 320 120 610 10" fill="none" stroke="#fff" stroke-width="22"/></svg>`;

/* Nom découpé en deux lignes : « NECO CHAP » / « TOGO ». */
export function splitName(nom){
  const w = String(nom || '').trim().split(/\s+/);
  if (w.length >= 3) return [w.slice(0, -1).join(' '), w[w.length - 1]];
  return [w.join(' '), ''];
}
