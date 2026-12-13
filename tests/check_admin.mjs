// Parcours de l'administration (Playwright), avec wrangler pages dev et un fichier .dev.vars de test
import { chromium } from 'playwright';
const B='http://localhost:8788';
const b=await chromium.launch({});
const errs=[];
const ctx=await b.newContext({viewport:{width:1366,height:900}});
const p=await ctx.newPage();
p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
p.on('dialog',d=>d.accept());
await p.goto(B+'/admin/');
await p.screenshot({path:'./adm-login.png'});
await p.fill('input[name=email]','admin@test.tg'); await p.fill('input[name=password]','Test-Neco-2026');
await p.click('button[type=submit]'); await p.waitForSelector('.shell'); await p.waitForTimeout(800);
await p.screenshot({path:'./adm-dash.png',fullPage:true});
await p.click('a[data-s=contact]'); await p.waitForTimeout(200);
await p.fill('[data-path="contact.whatsapp"]','22890000000');
await p.fill('[data-path="contact.telephone"]','+228 90 00 00 00');
console.log('state:', await p.textContent('#state'));
await p.click('a[data-s=services]'); await p.waitForTimeout(200);
await p.click('details.item:first-child summary .it');
await p.waitForTimeout(200);
await p.screenshot({path:'./adm-services.png',fullPage:false});
await p.click('[data-act=add][data-p=services]'); await p.waitForTimeout(200);
const n=await p.$$eval('details.item',e=>e.length); console.log('services items', n);
const slug=await p.evaluate(()=>JSON.parse(localStorage.getItem('neco-brouillon')).services.at(-1).slug); console.log('new slug', slug);
await p.click('a[data-s=fiches]'); await p.waitForTimeout(200);
await p.click('a[data-s=demandes]'); await p.waitForTimeout(800);
await p.screenshot({path:'./adm-dem.png',fullPage:true});
// preview
const pp=await ctx.newPage(); pp.on('pageerror',e=>errs.push('PV '+e.message));
await pp.goto(B+'/contact?apercu=1',{waitUntil:'networkidle'}); await pp.waitForTimeout(500);
console.log('preview bar', await pp.$('.preview-bar')!==null, 'wa float', await pp.$('.wa-float')!==null);
await pp.screenshot({path:'./preview-contact.png'});
// form submit via UI
const fp=await ctx.newPage(); await fp.goto(B+'/contact?service=espaces-verts',{waitUntil:'networkidle'});
await fp.fill('#f-nom','Ama Test'); await fp.fill('#f-tel','+228 91 11 11 11'); await fp.fill('#f-msg','Jardin de 200 m2');
await fp.waitForTimeout(3100); await fp.check('input[name=consent]'); await fp.click('#devis button[type=submit]'); await fp.waitForTimeout(800);
console.log('form done', await fp.$('.done')!==null, await fp.$eval('#f-svc',e=>e.value).catch(()=>'(form replaced)'));
// mobile admin
const m=await b.newContext({viewport:{width:390,height:844}}); const mp=await m.newPage();
await mp.goto(B+'/admin/'); await mp.fill('input[name=email]','admin@test.tg'); await mp.fill('input[name=password]','Test-Neco-2026'); await mp.click('button[type=submit]'); await mp.waitForSelector('.shell'); await mp.waitForTimeout(500);
await mp.screenshot({path:'./adm-mobile.png'});
await b.close(); console.log(errs.join('\n')||'no errors');
