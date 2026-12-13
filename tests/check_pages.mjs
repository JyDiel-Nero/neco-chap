// Contrôle visuel des pages (Playwright) : lancer « wrangler pages dev . --port 8788 » puis « node tests/check_pages.mjs / /contact »
import { chromium } from 'playwright';
const base='http://localhost:8788';
const pages=process.argv.slice(2);
const b=await chromium.launch({});
const errs=[];
for (const [w,h,tag] of [[1366,900,'d'],[390,844,'m']]){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
  const p=await ctx.newPage();
  p.on('console',m=>{if(m.type()==='error')errs.push(tag+' '+m.text())});
  p.on('pageerror',e=>errs.push(tag+' PAGEERR '+e.message));
  for(const path of pages){
    await p.goto(base+path,{waitUntil:'networkidle'});
    await p.evaluate(()=>document.querySelectorAll('.rv').forEach(e=>e.classList.add('in')));
    await p.waitForTimeout(900);
    const name=(path.replace(/[\/?=]/g,'_')||'_')+'-'+tag;
    await p.screenshot({path:`./${name}.png`,fullPage:true});
  }
  await ctx.close();
}
await b.close();
console.log(errs.join('\n')||'no errors');
