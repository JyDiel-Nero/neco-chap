// Parcours devis + PDF (Playwright), avec wrangler pages dev, D1 locale et un fichier .dev.vars de test
import { chromium } from 'playwright';
const B='http://localhost:8788', OUT='./';
const b=await chromium.launch({});
const errs=[];
const ctx=await b.newContext({viewport:{width:1366,height:900}});
await ctx.addInitScript(()=>{ window.print=()=>{}; });
const p=await ctx.newPage();
p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
p.on('dialog',d=>d.accept());
await p.goto(B+'/admin/'); await p.fill('input[name=email]','admin@test.tg'); await p.fill('input[name=password]','Test-Neco-2026');
await p.click('button[type=submit]'); await p.waitForSelector('.shell');
// paramètres : prix catalogue
await p.goto(B+'/admin/#devis'); await p.waitForTimeout(900);
await p.click('[data-act=dv-tab][data-v=parametres]'); await p.waitForTimeout(400);
await p.fill('[data-rg="catalogue.0.prix"]','1500'); await p.fill('[data-rg="catalogue.0.unite"]','article');
await p.fill('[data-rg="entreprise.telephone"]','+228 90 00 00 00'); await p.fill('[data-rg="entreprise.rccm"]','TG-LOM-XXXX (exemple)');
await p.click('[data-act=dv-regsave]'); await p.waitForTimeout(500);
await p.screenshot({path:OUT+'dv-params.png',fullPage:true});
// depuis une demande
await p.goto(B+'/admin/#demandes'); await p.waitForTimeout(900);
await p.click('[data-act=dem2devis]'); await p.waitForTimeout(600);
await p.selectOption('[data-dvcat]','0'); await p.waitForTimeout(200);
await p.fill('[data-dv="lignes.0.quantite"]','12');
await p.click('[data-act=dv-add]'); await p.fill('[data-dv="lignes.1.designation"]','Nettoyage complet des bureaux'); await p.fill('[data-dv="lignes.1.description"]','3 niveaux, sols, vitres accessibles, sanitaires'); await p.fill('[data-dv="lignes.1.prix"]','85000');
await p.fill('[data-dv="remise.valeur"]','5'); await p.check('[data-dv="tva.appliquer"]',{force:true}); await p.fill('[data-dv="acompte"]','30');
await p.fill('[data-dv="client.societe"]','Société Exemple SARL');
console.log('totaux:', (await p.textContent('#dvtot')).replace(/\s+/g,' '));
await p.screenshot({path:OUT+'dv-edit.png',fullPage:true});
const [pop]=await Promise.all([ctx.waitForEvent('page'), p.click('[data-act=dv-pdf]')]);
await pop.waitForLoadState('load'); await pop.waitForTimeout(1500);
console.log('numéro:', await p.textContent('.dvnum'));
await pop.pdf({path:OUT+'devis.pdf',format:'A4',printBackground:true,preferCSSPageSize:true});
await pop.screenshot({path:OUT+'dv-pdf.png',fullPage:true});
// liste
await p.click('[data-act=dv-back]'); await p.waitForTimeout(800);
await p.screenshot({path:OUT+'dv-list.png'});
// fiche pdf + livret
await p.goto(B+'/admin/#fiches'); await p.waitForTimeout(500);
const [f]=await Promise.all([ctx.waitForEvent('page'), p.click('[data-act=pdf][data-i="1"]')]);
await f.waitForLoadState('load'); await f.waitForTimeout(1200); await f.pdf({path:OUT+'fiche.pdf',format:'A4',printBackground:true,preferCSSPageSize:true});
const [l]=await Promise.all([ctx.waitForEvent('page'), p.click('[data-act=livret]')]);
await l.waitForLoadState('load'); await l.waitForTimeout(1500); await l.pdf({path:OUT+'livret.pdf',format:'A4',printBackground:true,preferCSSPageSize:true});
await b.close(); console.log(errs.join('\n')||'no errors');
