// Montants en lettres et calculs de devis (node tests/check_lettres.mjs).
globalThis.location = { origin: 'https://exemple.tg' };
const { enLettres, totals } = await import(process.argv[2] + '/assets/pdf.js');
const cas = { 0: 'zéro', 1: 'un', 17: 'dix-sept', 21: 'vingt et un', 71: 'soixante et onze', 72: 'soixante-douze', 80: 'quatre-vingts', 81: 'quatre-vingt-un', 91: 'quatre-vingt-onze', 100: 'cent', 101: 'cent un', 200: 'deux cents', 280: 'deux cent quatre-vingts', 1000: 'mille', 1001: 'mille un', 2000: 'deux mille', 80000: 'quatre-vingt mille', 200000: 'deux cent mille', 1000000: 'un million', 2500000: 'deux millions cinq cent mille', 200000000: 'deux cents millions', 1234567: 'un million deux cent trente-quatre mille cinq cent soixante-sept', 175500: 'cent soixante-quinze mille cinq cents' };
let ok = 0, ko = 0;
for (const [n, w] of Object.entries(cas)){ const g = enLettres(+n); if (g === w) ok++; else { ko++; console.log('ÉCART', n, '→', g, '| attendu', w); } }
const t = totals({ lignes: [{ quantite: 3, prix: 2500 }, { quantite: 1.5, prix: 10000 }], remise: { type: '%', valeur: 10 }, tva: { appliquer: true, taux: 18 }, acompte: 50 });
const exp = { sousTotal: 22500, remise: 2250, ht: 20250, tva: 3645, ttc: 23895, acompte: 11948, reste: 11947 };
for (const k of Object.keys(exp)) if (t[k] !== exp[k]){ ko++; console.log('CALCUL', k, t[k], 'attendu', exp[k]); } else ok++;
const t2 = totals({ lignes: [{ quantite: 2, prix: 1000 }], remise: { type: 'montant', valeur: 5000 } });
if (t2.ttc !== 0 || t2.remise !== 2000){ ko++; console.log('remise plafonnée', t2); } else ok++;
console.log(`${ok} OK, ${ko} écart(s)`);
process.exit(ko ? 1 : 0);
