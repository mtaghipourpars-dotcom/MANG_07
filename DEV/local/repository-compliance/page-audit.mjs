import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const base=process.env.PVPT_AUDIT_URL || 'http://127.0.0.1:4391';
const out=resolve(process.argv[2] || '.pvpt/page-audit');
mkdirSync(out,{recursive:true});
const inventory=JSON.parse(readFileSync(new URL('./source-inventory.json',import.meta.url)));
const browser=await chromium.launch(process.env.PVPT_CHROMIUM?{executablePath:process.env.PVPT_CHROMIUM,args:['--no-sandbox','--no-zygote']}: {});
const results=[];
for (const [width,height] of [[1536,1024],[1280,800],[1024,768],[768,1024],[390,844]]) {
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const mark=async (name,selector) => {
   const el=page.locator(selector);
   const visible=await el.isVisible();
   const elements=await el.locator('button,input,select,a,textarea,[role=button]').evaluateAll(items=>items.filter(e=>e.getClientRects().length).map(e=>({tag:e.tagName.toLowerCase(),id:e.id||null,label:(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||e.getAttribute('name')||'').trim().slice(0,180),type:e.getAttribute('type'),name:e.getAttribute('name'),href:e.getAttribute('href'),required:e.required||false,disabled:e.disabled||false,data:{...e.dataset}})));
   const info=await page.evaluate(()=>({overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),language:document.documentElement.lang,direction:document.documentElement.dir,controls:[...document.querySelectorAll('button,input,select,a')].filter(e=>e.getClientRects().length).length}));
   const pageErrors=errors.splice(0);
   results.push({viewport:[width,height],view:name,visible,...info,elements,errors:pageErrors,status:visible&&info.overflow<=1&&!pageErrors.length?'PASS':'FAIL'});
 };
 await page.goto(base+'/');
 await page.waitForFunction(()=>window.PVPT && document.querySelector('#homePage')?.getClientRects().length);
 await page.waitForTimeout(500);
 await mark('main','#homePage');
 await page.screenshot({path:resolve(out,`home-${width}.png`)});
 for(const [key,views] of Object.entries(Object.groupBy(inventory.legacy_views.filter(v=>v.page!=='home'),v=>v.page))){
   if(width!==1536&&width!==390)continue;
   await page.locator(`.nav[data-page="${key}"]`).click();
   for(const v of views){
     await page.locator(`#entityContent [data-view="${v.view}"]`).click();
     await mark(`legacy/${key}/${v.view}`,'#entityContent .app-page-content');
   }
 }
 for(const route of ['sap-commitments','total-system']){
   await page.goto(base+'/demo/'+route+'/');
   await page.waitForFunction(()=>document.querySelector('#screen')?.innerText.trim().length>0);
   await mark(route,'#screen');
   if(width===1536||width===390){
     for(const role of ['expert','owner','assessor','executive']){
       const button=page.locator(route==='total-system'?'.role-nav [data-role="'+role+'"]':'#roles [data-role="'+role+'"]');
       if(await button.count()){await button.click();await mark(route+'/'+role,'#screen');}
     }
   }
   if(route==='total-system'){
     for(const section of ['scenarios','evidence','workspace']){
       await page.locator(`#sections [data-section="${section}"]`).click();
       await page.waitForFunction(()=>document.querySelector('#screen')?.innerText.trim().length>0);
       await mark(route+'/'+section,'#screen');
     }
   }
 }
 await page.close();
}
await browser.close();
writeFileSync(resolve(out,'pages.json'),JSON.stringify(results,null,2));
console.log(JSON.stringify({checks:results.length,errors:results.filter(x=>x.errors.length||x.status!=='PASS')}));
