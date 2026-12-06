// Executable real-browser acceptance harness. No mocked pass and no real data mutation.
// Run after npm install + npx playwright install chromium, with Node >=22.13.
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, writeFile, mkdir, rm, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createDemoHttp} from '../server/uvm-v3/http.mjs';

const out=resolve(process.env.PVPT_D4_EVIDENCE||'DEV/unified-value/v3/d4/runtime');
const artifact=async (name,data)=>writeFile(join(out,name),typeof data==='string'?data:JSON.stringify(data,null,2));
const sourceFiles=['demo/uvm-v3/index.html',...(await readdir('server/uvm-v3')).filter(x=>/\.(mjs|json)$/.test(x)).sort().map(x=>'server/uvm-v3/'+x),'scripts/uvm-v3-browser-d4.mjs'];
const manifest={version:'D4-browser-v1',runAt:new Date().toISOString(),node:process.version,platform:process.platform,command:'node scripts/uvm-v3-browser-d4.mjs',sources:{},tests:[]};
const digest=x=>createHash('sha256').update(x).digest('hex');
await mkdir(out,{recursive:true});
for(const name of sourceFiles)manifest.sources[name]=digest(await readFile(name));
const tests=[];
const test=(id,requirements,run)=>tests.push({id,requirements,run});
const selector=id=>`#${id},[data-testid="${id}"]`;
const control=(p,id)=>p.locator(selector(id)).first();
const opt=(p,id,v)=>control(p,id).selectOption(v);
const click=(p,id)=>control(p,id).click();
const fill=(p,id,v)=>control(p,id).fill(String(v));
const visible=async(p,id)=>assert.ok(await control(p,id).isVisible(),`${id} must be visible`);
const wait=async(p,id)=>control(p,id).waitFor({state:'visible',timeout:8000});
const session=async(base,role='EXECUTIVE')=>{let r=await fetch(base+'/api/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({role})});assert.equal(r.status,200);return(await r.json()).token};
const read=async(base,path,role='EXECUTIVE')=>{let r=await fetch(base+'/api/'+path,{headers:{authorization:'Bearer '+await session(base,role)}});assert.equal(r.status,200,path);return r.json()};
const start=async db=>{let s=createDemoHttp({dbPath:db});await new Promise((a,b)=>{s.once('error',b);s.listen(0,'127.0.0.1',a)});return {base:'http://127.0.0.1:'+s.address().port,stop:()=>new Promise(r=>s.close(r))}};
async function role(page,r){if(await control(page,'role').inputValue()!==r){const prior=new URL(page.url()).hash.slice(1)||'overview';await Promise.all([page.waitForResponse(x=>x.url().endsWith('/api/session')&&x.ok()),opt(page,'role',r)]);await page.locator('#status[aria-busy="true"]').waitFor({state:'hidden',timeout:30000});await page.waitForLoadState('networkidle');if(prior!=='workspace')await nav(page,prior)} }
async function command(page,action,body={}){
 await opt(page,'action',action);
 if(body.solution)await opt(page,'solution',body.solution);
 if(body.fields)for(const [key,value] of Object.entries(body.fields))await fill(page,key,value);
 if(body.selects)for(const [key,value] of Object.entries(body.selects))await opt(page,key,value);
 await fill(page,'reason','D4 independent synthetic acceptance');
 const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/command')&&r.request().method()==='POST'),click(page,'execute')]);
 const payload=await response.json();assert.ok(response.ok(),`${action}: HTTP ${response.status()} ${JSON.stringify(payload)}`);
 await page.locator('#status[aria-busy="true"]').waitFor({state:'hidden',timeout:30000});await page.waitForLoadState('networkidle');return payload;
}
async function nav(page,route){await page.locator('nav a[href="#'+route+'"]').click();await page.locator('#page-'+route).waitFor({state:'visible'});}
async function enter(page,base,route='overview'){await page.goto(base);await page.waitForLoadState('networkidle');await wait(page,'project');if(route!=='overview')await nav(page,route);}
async function screenshot(page,id){let path=join(out,id+'.png');await page.screenshot({path,fullPage:true});return path;}

test('QA-B01-two-views', ['UVM-03','UVM-04','UVM-05','UVM-14'],async({page,base,evidence})=>{
 await enter(page,base);await role(page,'EXECUTIVE');await opt(page,'project','P-DEMO-01');await page.waitForLoadState('networkidle');
 // Both controls must exist and be independently selectable; same project identity persists.
 await visible(page,'conventional-view');assert.equal(await control(page,'project').inputValue(),'P-DEMO-01');evidence.push(await screenshot(page,'B01-conventional'));
 await visible(page,'economic-view');assert.equal(await control(page,'project').inputValue(),'P-DEMO-01');evidence.push(await screenshot(page,'B01-economic'));
 const p=await read(base,'performance/P-DEMO-01');assert.equal(p.pp,80);assert.equal(p.evp,80);assert.equal(p.ac,95);assert.equal(p.eac,118.75);assert.ok(Math.abs(p.cpi-80/95)<1e-8);
 const healthy=await read(base,'performance/P-DEMO-03');assert.equal(healthy.pp,50);assert.ok(!(await read(base,'snapshot')).issues.some(i=>i.projectId==='P-DEMO-03'));
});
test('QA-B02-shared-case-entry', ['UVM-08','UVM-10','UVM-11','UVM-20'],async({page,base,evidence})=>{
 await enter(page,base,'case');await role(page,'EXECUTIVE');await opt(page,'issue','I-FAT-01');await click(page,'byIssue');await page.waitForLoadState('networkidle');assert.equal(await control(page,'case').inputValue(),'C-FAT-01');
 await opt(page,'commitment','C1-CASH');await click(page,'byCommit');await page.waitForLoadState('networkidle');assert.equal(await control(page,'case').inputValue(),'C-FAT-01');
 const trace=await read(base,'trace/C-FAT-01');assert.equal(trace.issue.id,'I-FAT-01');assert.equal(trace.commitments.length,4);evidence.push(await screenshot(page,'B02-two-entry'));
});
test('QA-B03-full-role-lifecycle', ['UVM-08','UVM-09','UVM-11','UVM-12','UVM-13','UVM-17','UVM-18','UVM-19','UVM-20'],async({page,base,evidence})=>{
 await enter(page,base,'case');await role(page,'EXPERT');await opt(page,'case','C-FAT-01');await page.waitForLoadState('networkidle');await command(page,'REPORT');
 await role(page,'OWNER');await command(page,'SCOPE');
 await role(page,'ASSESSOR');await command(page,'ASSESS',{fields:Object.fromEntries(['completion','delivery','receipt','urgency','scope'].map(k=>['score-'+k,6]))});
 await command(page,'ADDITIONAL_INFO',{fields:{reviewText:'quality checked',evidence:'D4-Q'},selects:{accepted:'true'}});
 await role(page,'FINANCE');await command(page,'ADDITIONAL_INFO',{fields:{reviewText:'finance checked',evidence:'D4-F'},selects:{accepted:'true'}});
 await role(page,'OWNER');await command(page,'APPROVE',{solution:'S-ALTERNATE',fields:{scoreException:'D4 independent reason'}});
 assert.equal((await read(base,'performance/P-DEMO-01')).ac,95);await command(page,'RESERVE');
 await role(page,'EXPERT');await command(page,'EXECUTE');await command(page,'OBSERVE',{fields:{evidence:'D4 observed',remaining:1,observedCost:2,costDoc:'D4-OBS-POST'}});assert.equal((await read(base,'performance/P-DEMO-01')).ac,95,'Observation before independent verification cannot change actual');
 await role(page,'FINANCE');await command(page,'VERIFY',{fields:{evidence:'D4 verified'},selects:{accepted:'true'}});
 assert.equal((await read(base,'performance/P-DEMO-01')).ac,97,'Verified 2 M_TOMAN cost posting must enter actual ledger exactly once');
 await role(page,'EXPERT');await command(page,'LEARN',{fields:{lessonTitle:'D4 FAT',lessonText:'Independent QA lifecycle'}});
 const beforeReview=await read(base,'trace/C-FAT-01');assert.equal(beforeReview.lessons.length,1);
 await role(page,'OWNER');await command(page,'REVIEW_LESSON',{selects:{lessonId:beforeReview.lessons[0].id,accepted:'true'}});await command(page,'CLOSE');
 const trace=await read(base,'trace/C-FAT-01');assert.equal(trace.case.state,'CLOSED');assert.equal(trace.lessons[0].status,'VERIFIED');assert.ok(trace.events.length>=12);assert.ok(trace.reservations.every(x=>x.status==='RELEASED'));
 evidence.push(await screenshot(page,'B03-lesson'));await nav(page,'knowledge');await fill(page,'lessonSearch','D4 FAT');assert.match(await control(page,'lessonList').innerText(),/D4 FAT/);evidence.push(await screenshot(page,'B03-knowledge'));await page.reload();await page.waitForLoadState('networkidle');assert.equal((await read(base,'trace/C-FAT-01')).case.state,'CLOSED');
});
test('QA-B04-shell-theme-locale-mobile', ['UVM-14','UVM-20'],async({page,base,evidence})=>{
 await enter(page,base);assert.equal(await page.locator('html').getAttribute('dir'),'rtl');await click(page,'theme');assert.ok(await page.evaluate(()=>document.body.classList.contains('dark')||document.documentElement.classList.contains('dark')||document.documentElement.dataset.theme==='dark'||document.body.dataset.theme==='dark'));evidence.push(await screenshot(page,'B04-rtl-dark'));
 await click(page,'locale');assert.equal(await page.locator('html').getAttribute('dir'),'ltr');assert.ok((await page.locator('html').getAttribute('lang')).startsWith('en'));evidence.push(await screenshot(page,'B04-ltr-dark'));
 await nav(page,'workspace');for(const r of ['EXPERT','OWNER','ASSESSOR','EXECUTIVE']){await role(page,r);await visible(page,'workspace-label');assert.match((await control(page,'workspace-label').innerText()).toUpperCase(),new RegExp(r));evidence.push(await screenshot(page,'B04-'+r));}
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile page has horizontal overflow');evidence.push(await screenshot(page,'B04-mobile'));
});
test('QA-B05-empty-loading-error', ['UVM-14','UVM-20'],async({page,base,evidence})=>{
 // Interception solely verifies explicitly declared UI states; it is not evidence of real API outage or data completeness.
 let unblock;let pending=new Promise(r=>unblock=r);await page.route('**/api/snapshot',async route=>{await pending;await route.continue()});const nav=page.goto(base,{waitUntil:'domcontentloaded'});await nav;try{await page.locator('#status[aria-busy="true"]').waitFor({state:'visible'});evidence.push(await screenshot(page,'B05-loading'));}finally{unblock();}await page.waitForLoadState('networkidle');await page.unroute('**/api/snapshot');
 await page.route('**/api/snapshot',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'D4 injected network failure'})}));await page.reload();await page.locator('#status.error').waitFor({state:'visible'});evidence.push(await screenshot(page,'B05-error'));await page.unroute('**/api/snapshot');
 await page.route('**/api/snapshot',async route=>{const response=await route.fetch();const data=await response.json();for(const k of ['products','projects','commitments','issues','cases','resources','operations','solutions'])data[k]=[];await route.fulfill({response,json:data})});await page.reload();await page.locator('#kpis .empty').waitFor({state:'visible'});evidence.push(await screenshot(page,'B05-empty'));
});
test('QA-B06-restart-reset', ['UVM-02','UVM-06','UVM-08','UVM-12','UVM-15'],async({page,base,restart,evidence})=>{
 await enter(page,base,'case');await role(page,'EXPERT');await opt(page,'case','C-FAT-01');await page.waitForLoadState('networkidle');await command(page,'REPORT');
 const t1=await read(base,'trace/C-FAT-01');assert.equal(t1.case.state,'REPORTED');const next=await restart();await enter(page,next);assert.equal((await read(next,'trace/C-FAT-01')).case.revision,t1.case.revision);
 await role(page,'EXECUTIVE');const snapshot=await read(next,'snapshot');const token=await session(next);const r=await fetch(next+'/api/reset',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({confirm:true,revision:snapshot.revision})});assert.equal(r.status,200);await page.reload();assert.equal((await read(next,'trace/C-FAT-01')).case.state,'DRAFT');evidence.push(await screenshot(page,'B06-restart-reset'));
});

// Hard gates and quorum are driven through browser controls; API is only an independent oracle.
test('QA-B07-quorum-and-blocked-option', ['UVM-12','UVM-13','UVM-17','UVM-18','UVM-19'],async({page,base,evidence})=>{
 await enter(page,base,'case');await role(page,'EXPERT');await opt(page,'case','C-FAT-01');await page.waitForLoadState('networkidle');await command(page,'REPORT');await role(page,'OWNER');await command(page,'SCOPE');await role(page,'ASSESSOR');await command(page,'ASSESS',{fields:Object.fromEntries(['completion','delivery','receipt','urgency','scope'].map(k=>['score-'+k,6]))});
 const options=await read(base,'options/C-FAT-01');assert.equal(options.find(x=>x.id==='S-TRANSFER').feasibility.status,'BLOCKED');assert.equal(options.find(x=>x.id==='S-ALTERNATE').feasibility.status,'FEASIBLE');
 await role(page,'OWNER');await command(page,'ESCALATE',{selects:{level:'3'}});await role(page,'EXECUTIVE');await command(page,'ACK');
 // A blocked option can be hidden/disabled; it MUST NOT be available for approval if exposed.
 await opt(page,'action','APPROVE');const option=control(page,'solution').locator('option[value="S-TRANSFER"]');if(await option.count()&&!(await option.isDisabled())){await opt(page,'solution','S-TRANSFER');await fill(page,'reason','D4 negative approval');await fill(page,'scoreException','D4 independent test');const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/command')),click(page,'execute')]);assert.ok(!r.ok());await page.waitForLoadState('networkidle');}
 assert.equal((await read(base,'trace/C-FAT-01')).case.state,'ASSESSED');
 await command(page,'VOTE',{solution:'S-ALTERNATE',selects:{vote:'YES'}});assert.equal((await read(base,'trace/C-FAT-01')).case.state,'ASSESSED');
 await role(page,'COMMITTEE');await command(page,'VOTE',{solution:'S-ALTERNATE',selects:{vote:'YES'}});await role(page,'EXECUTIVE');await command(page,'APPROVE',{solution:'S-ALTERNATE',fields:{scoreException:'D4 documented educational preference'}});
 assert.equal((await read(base,'trace/C-FAT-01')).case.state,'APPROVED');evidence.push(await screenshot(page,'B07-quorum'));
});
test('QA-B08-bottom-up-registration', ['UVM-07','UVM-08','UVM-10','UVM-20'],async({page,base,evidence})=>{
 await enter(page,base,'workspace');await role(page,'EXPERT');await opt(page,'newOperation','OP-03-FAT');await opt(page,'newResource','R-FAT-ALT');await fill(page,'newTitle','D4 synthetic FAT obstruction');await fill(page,'newDelay',2);await fill(page,'newIssueReason','D4 test fixture occurrence');
 const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/command')),click(page,'newIssue')]);assert.equal(r.status(),200);await page.waitForLoadState('networkidle');
 const ss=await read(base,'snapshot');const issue=ss.issues.find(x=>x.title==='D4 synthetic FAT obstruction');assert.ok(issue);assert.equal(issue.data_class,'DEMO_SYNTHETIC');const c=ss.cases.find(c=>c.issueId===issue.id);assert.ok(c);assert.equal(c.state,'REPORTED');assert.equal((await read(base,'graph')).commitments.find(x=>x.id==='C3-CASH').forecastFinish,22);
 await role(page,'OWNER');await nav(page,'case');await opt(page,'commitment','C3-CASH');await click(page,'byCommit');await page.waitForLoadState('networkidle');assert.equal(await control(page,'case').inputValue(),c.id);evidence.push(await screenshot(page,'B08-bottom-up'));
});


test('QA-C01-top-down-new-investigation', ['WP01','UVM-07','UVM-08'],async({page,base,evidence})=>{
 await enter(page,base,'case');await role(page,'OWNER');
 const snap=await read(base,'snapshot'), graph=await read(base,'graph');
 const known=new Set(snap.cases.flatMap(c=>c.commitmentIds??[]));
 const id=graph.commitments.find(c=>c.id==='C-TOPDOWN-01'&&c.status==='AT_RISK'&&!known.has(c.id))?.id;
 assert.ok(id,'Training fixture for at-risk commitment without issue required');
 await opt(page,'commitment',id);await click(page,'byCommit');await page.waitForLoadState('networkidle');
 await visible(page,'topdownReason');await fill(page,'topdownReason','Independent D4 risk investigation');
 const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/topdown/open')),click(page,'topdownOpen')]);assert.ok(r.ok());await page.waitForLoadState('networkidle');
 const state=await read(base,'snapshot'),cases=state.cases.filter(c=>c.commitmentIds.includes(id));assert.equal(cases.length,1);
 const issue=state.issues.find(x=>x.id===cases[0].issueId);assert.equal(issue.causeStatus,'UNCONFIRMED');assert.equal(issue.resourceId,null);assert.equal(issue.delayDays,null);
 const next=await read(base,'graph');assert.equal(next.commitments.find(c=>c.id===id).forecastFinish,graph.commitments.find(c=>c.id===id).forecastFinish);
 await opt(page,'commitment',id);await click(page,'byCommit');await page.waitForLoadState('networkidle');assert.equal(await control(page,'case').inputValue(),cases[0].id);
 await visible(page,'causeOperation');await opt(page,'causeOperation','OP-P-1395-FAT');await opt(page,'causeResource','R-P-THERMAL-TEST');await fill(page,'causeDelay',2);await fill(page,'causeEvidence','D4 educational evidence');await fill(page,'causeReason','D4 confirms upstream resource');
 const [confirmed]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/topdown/confirm')),click(page,'confirmRiskCause')]);assert.ok(confirmed.ok());await page.waitForLoadState('networkidle');
 const final=await read(base,'snapshot'),afterIssue=final.issues.find(i=>i.id===issue.id);assert.equal(afterIssue.causeStatus,'CONFIRMED');assert.equal(afterIssue.resourceId,'R-P-THERMAL-TEST');assert.equal(afterIssue.delayDays,2);
 assert.equal((await read(base,'graph')).commitments.find(c=>c.id===id).late,3);
 evidence.push(await screenshot(page,'C01-topdown-provisional'));
});

test('QA-C02-lesson-informs-decision', ['WP03','UVM-11','UVM-18'],async({page,base,evidence})=>{
 await enter(page,base,'case');await role(page,'EXPERT');await opt(page,'case','C-FAT-01');await page.waitForLoadState('networkidle');await command(page,'REPORT');await role(page,'OWNER');await command(page,'SCOPE');
 await role(page,'ASSESSOR');await command(page,'ASSESS',{fields:Object.fromEntries(['completion','delivery','receipt','urgency','scope'].map(k=>['score-'+k,6]))});
 await command(page,'ADDITIONAL_INFO',{fields:{reviewText:'quality checked',evidence:'D4-Q'},selects:{accepted:'true'}});
 await role(page,'FINANCE');await command(page,'ADDITIONAL_INFO',{fields:{reviewText:'finance checked',evidence:'D4-F'},selects:{accepted:'true'}});
 await role(page,'OWNER');await visible(page,'knowledgeReviewForm');await opt(page,'knowledgeKey','legacy:LEGACY-S000325-7');await opt(page,'knowledgeOption','S-ALTERNATE');await opt(page,'knowledgeVerdict','ACCEPTED');
 await fill(page,'knowledgeRationale','Prior FAT case; matching topic but distinct identity');await fill(page,'knowledgePlan','Independently confirm capacity and maintain residual delay');
 const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/knowledge/review')),control(page,'knowledgeReviewForm').locator('button[type="submit"]').click()]);assert.ok(r.ok());await page.waitForLoadState('networkidle');
 const k=await read(base,'knowledge/case/C-FAT-01');assert.equal(k.reviews.at(-1).verdict,'ACCEPTED');assert.equal(k.reviews.at(-1).solutionId,'S-ALTERNATE');assert.equal((await read(base,'performance/P-DEMO-01')).ac,95);
 await command(page,'APPROVE',{solution:'S-ALTERNATE',fields:{scoreException:'D4 independently documented preference'}});
 const trace=await read(base,'trace/C-FAT-01');assert.ok(trace.case.approval.knowledgeReviews.some(x=>x.id===k.reviews.at(-1).id));assert.equal((await read(base,'performance/P-DEMO-01')).ac,95);
 evidence.push(await screenshot(page,'C02-knowledge-review'));await page.reload();await page.waitForLoadState('networkidle');assert.equal((await read(base,'knowledge/case/C-FAT-01')).reviews.at(-1).id,k.reviews.at(-1).id);
});

test('QA-C03-forecast-version-view', ['WP04','UVM-05','UVM-09'],async({page,base,evidence})=>{
 await enter(page,base);await role(page,'EXECUTIVE');await opt(page,'project','P-DEMO-01');await nav(page,'portfolio');await visible(page,'loadForecast');
 const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/forecast/P-DEMO-01')),click(page,'loadForecast')]);assert.ok(r.ok());
 const payload=await r.json();await page.waitForLoadState('networkidle');assert.deepEqual(JSON.parse(await control(page,'forecastHistory').innerText()),payload);
 assert.equal((await read(base,'performance/P-DEMO-01')).ac,95);evidence.push(await screenshot(page,'C03-forecast-versions'));
});

test('QA-C04-delegation-and-ack', ['WP05','UVM-12','UVM-19'],async({page,base,evidence})=>{
 await enter(page,base,'case');await role(page,'EXPERT');await opt(page,'case','C-FAT-01');await page.waitForLoadState('networkidle');await command(page,'REPORT');await role(page,'OWNER');
 await command(page,'DELEGATE',{selects:{delegateActor:'DEMO-PRODUCTION-ASSESSOR',delegateSuccessor:'DEMO-PRODUCTION-ASSESSOR-SUCCESSOR'},fields:{delegateDue:new Date(Date.now()+24*3600000).toISOString().slice(0,16)}});
 const assignment=(await read(base,'trace/C-FAT-01')).case.assignments.at(-1);assert.equal(assignment.status,'PENDING');assert.equal(assignment.actorId,'DEMO-PRODUCTION-ASSESSOR');
 await role(page,'PRODUCTION_ASSESSOR');await nav(page,'workspace');await visible(page,'pendingAssignments');await fill(page,'assignmentAckReason','D4 independent acceptance');
 const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/command')),page.locator('[data-ack-assignment="'+assignment.id+'"]').click()]);assert.ok(r.ok());await page.waitForLoadState('networkidle');
 const result=(await read(base,'trace/C-FAT-01')).case.assignments.find(a=>a.id===assignment.id);assert.equal(result.status,'ACKNOWLEDGED');assert.equal((await read(base,'trace/C-FAT-01')).case.state,'REPORTED');
 evidence.push(await screenshot(page,'C04-delegation'));
});
test('QA-C05-portfolio-recommendation-is-read-only', ['WP06','UVM-13','UVM-18'],async({page,base,evidence})=>{
 await enter(page,base,'portfolio');await role(page,'EXECUTIVE');await visible(page,'portfolioOptimizer');
 const initial=await read(base,'snapshot');const ids=(await control(page,'portfolioCases').locator('option').evaluateAll(xs=>xs.map(x=>x.value))).slice(0,2);assert.equal(ids.length,2);
 await opt(page,'portfolioCases',ids);await fill(page,'portfolioBudget','100');
 const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/portfolio/optimize')),control(page,'portfolioForm').locator('button[type="submit"]').click()]);assert.ok(r.ok());
 const payload=await r.json();await page.waitForLoadState('networkidle');assert.deepEqual(JSON.parse(await control(page,'portfolioResult').textContent()),payload);
 const final=await read(base,'snapshot');assert.equal(final.revision,initial.revision);assert.deepEqual(final.cases,initial.cases);
 evidence.push(await screenshot(page,'C05-portfolio-simulation'));
});
test('QA-C06-three-cycle-feedback', ['WP02','WP03','UVM-14','UVM-20'],async({page,base,evidence})=>{
 await enter(page,base);await role(page,'EXECUTIVE');
 for(const id of ['cyclePerformance','cycleIntervention','cycleLearning','feedbackLoop'])await visible(page,id);
 const initial=await read(base,'performance/P-DEMO-01');
 assert.equal(initial.ac,95);assert.equal(initial.ev,80);
 await nav(page,'knowledge');await visible(page,'historicalLessons');
 assert.match(await control(page,'historicalLessons').textContent(),/S000325/);
 await nav(page,'case');await opt(page,'case','C-FAT-01');await page.waitForLoadState('networkidle');
 await visible(page,'knowledgeCandidates');assert.match(await control(page,'knowledgeCandidates').textContent(),/S000325/);
 assert.equal((await read(base,'performance/P-DEMO-01')).ac,initial.ac);
 evidence.push(await screenshot(page,'C06-learning-feedback'));
});

let browser;
try{
 const mod=await import(process.env.PVPT_PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PVPT_PLAYWRIGHT_MODULE)).href:'playwright');
 const options={headless:true,...(process.env.PVPT_CHROMIUM?{executablePath:process.env.PVPT_CHROMIUM}:{})};browser=await mod.chromium.launch(options);manifest.browser=browser.version();
}catch(e){manifest.blocker=String(e.message);for(const t of tests)manifest.tests.push({id:t.id,requirements:t.requirements,status:'BLOCKED',reason:manifest.blocker});}
if(browser){for(const t of tests){let dir=await mkdtemp(join(tmpdir(),'pvpt-d4-')),server,context;const row={id:t.id,requirements:t.requirements,status:'NOT_RUN',evidence:[],startedAt:new Date().toISOString()};manifest.tests.push(row);try{
 const db=join(dir,'isolated.sqlite');server=await start(db);context=await browser.newContext({viewport:{width:1440,height:1000}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));await context.tracing.start({screenshots:true,snapshots:true,sources:true});await t.run({page,base:server.base,evidence:row.evidence,restart:async()=>{await server.stop();server=await start(db);return server.base}});assert.deepEqual(errors,[],'Uncaught page errors');row.status='PASS';
 }catch(e){row.status='FAIL';row.reason=String(e.stack||e);try{let pages=context?.pages()||[];if(pages.length)row.evidence.push(await screenshot(pages[0],t.id+'-failure'))}catch{}}
 finally{if(context){const zip=join(out,t.id+'.zip');try{await context.tracing.stop({path:zip});row.evidence.push(zip)}catch{}await context.close();}if(server)await server.stop();await rm(dir,{recursive:true,force:true});row.finishedAt=new Date().toISOString();}
}await browser.close();}
manifest.totals=Object.fromEntries(['PASS','FAIL','BLOCKED','NOT_RUN'].map(s=>[s,manifest.tests.filter(x=>x.status===s).length]));manifest.browserGate=manifest.tests.every(t=>t.status==='PASS')?'PASS':'HOLD';await artifact('browser-results.json',manifest);console.log(JSON.stringify({status:manifest.browserGate,totals:manifest.totals,blocker:manifest.blocker,artifact:join(out,'browser-results.json')},null,2));process.exitCode=manifest.browserGate==='PASS'?0:1;
