import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeSeed} from '../server/uvm-v3/seed.mjs';
import {PORTFOLIO_PATTERNS} from '../server/uvm-v3/portfolio.mjs';
import {createStore, validateSnapshot} from '../server/uvm-v3/store.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {graphImpact,evaluateFeasibility} from '../server/uvm-v3/resources.mjs';
import {calculatePerformance} from '../server/uvm-v3/economics.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../data/'+n,import.meta.url),'utf8'));
const refs=read('reference-datasets.json'),original=read('product-project-fixture.json'),seed=makeSeed();
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('D4 portfolio: exact source-row coverage, no conflation of units and macro component work packages',()=>{
 const kind=k=>seed.projects.filter(p=>p.referenceKind===k);
 assert.equal(kind('HISTORICAL_UNIT_REFERENCE').length,refs.company1404DetailedUnits.length);
 for(const r of refs.company1404DetailedUnits)assert.equal(kind('HISTORICAL_UNIT_REFERENCE').filter(p=>p.referenceId===r.serial&&p.referenceMonth===r.need_date).length,1);
 assert.equal(kind('HISTORICAL_BUSD_REFERENCE').length,refs.company1404Busducts.length);
 for(const r of refs.company1404Busducts)assert.equal(kind('HISTORICAL_BUSD_REFERENCE').filter(p=>p.referenceId===r.id&&p.referenceMonth===r.delivery_date).length,1);
 const wind=refs.company1404MacroPlan.filter(p=>p.family_id==='WIND_TURBINES');
 const tokens=wind.flatMap(x=>x.months.flatMap(m=>String(m).split(/[،,]/).map(v=>v.trim()).filter(v=>v&&v!=='-').map(t=>x.sub_en+'/'+t)));
 assert.equal(kind('HISTORICAL_MACRO_COMPONENT').length,tokens.length);
 assert.deepEqual(kind('HISTORICAL_MACRO_COMPONENT').map(p=>p.referenceId).sort(),tokens.sort());
 for(const p of refs.ceoProjects)assert.ok(seed.projects.some(x=>x.id===p.project_id));
 for(const p of original.projects)assert.ok(seed.projects.some(x=>x.id===p.project_id));
 const linkedIds=seed.commitments.flatMap(c=>c.referenceLinks??[]).map(x=>x.id);
 for(const row of [...refs.ceoCommitments,...original.commitments])assert.ok(linkedIds.includes(row.commitment_id));
 for(const row of refs.ceoCashStages)assert.ok(linkedIds.includes(row.stage_id));
 const issueRefs=seed.issues.flatMap(i=>i.referenceLinks??[]).map(x=>x.id);
 for(const row of refs.ceoIssues)assert.ok(issueRefs.includes(row.id));
 for(const p of original.products)assert.ok(seed.products.some(x=>x.id===p.product_id));
 for(const row of refs.company1404MacroPlan.filter(p=>p.code!=='—'))assert.ok(seed.products.some(p=>p.name===row.code||p.modelCode===row.code));
 assert.equal(seed.products.filter(p=>p.data_class==='PUBLIC_VERIFIED').length,original.products.filter(p=>p.data_class==='PUBLIC_VERIFIED').length);
 assert.equal(kind('MACRO_MODEL_ONLY_NOT_COUNTED_AS_HISTORICAL_UNIT').length,1);
 assert.ok(seed.products.every(p=>seed.projects.some(j=>j.productId===p.id)),'all product models are exercised by a demo project');
 assert.ok(seed.projects.every(p=>p.data_class==='DEMO_SYNTHETIC'));
 assert.ok(seed.projects.filter(p=>p.referenceKind).every(p=>p.referenceStatus==='REPOSITORY_REFERENCE_ONLY'&&p.source_reference==='server/uvm-v3/portfolio.mjs'));
 assert.deepEqual(seed,makeSeed());
 validateSnapshot(seed);
});
test('D4 portfolio: six families and four wind component patterns are executable and source-specific',()=>{
 assert.equal(PORTFOLIO_PATTERNS.length,10);
 assert.equal(new Set(seed.products.map(p=>p.familyId)).size,6);
 assert.equal(new Set(seed.projects.filter(p=>p.patternId).map(p=>p.patternId)).size,6);
 for(const pattern of PORTFOLIO_PATTERNS){
  assert.equal(pattern.stages.reduce((n,s)=>n+s.weight,0),100);
  assert.equal(pattern.stages.reduce((n,s)=>n+s.share,0),100);
 }
 for(const kind of ['Hub & Nacelle','Blade','Gearbox','Tower']){
  const p=seed.projects.find(p=>p.patternVariant===kind);
  assert.ok(p);
  assert.equal(seed.operations.find(o=>o.projectId===p.id&&o.id.endsWith('-MFG')).title,PORTFOLIO_PATTERNS.find(x=>x.id==='WIND-'+kind).stages.find(x=>x.key==='MFG').title);
 }
 assert.equal(new Set(seed.issues.map(x=>seed.resources.find(r=>r.id===x.resourceId).type)).size,5);
});
const graph=graphImpact(seed);
for(const p of seed.projects)test('D4 portfolio: traceable baseline and cost calculation '+p.id,()=>{
 const cs=seed.commitments.filter(c=>c.projectId===p.id);
 assert.ok(cs.some(c=>c.type==='COMPLETION'));
 assert.ok(cs.some(c=>c.type==='DELIVERY'));
 assert.ok(cs.some(c=>c.type==='COLLECTION'));
 const ops=seed.operations.filter(o=>o.projectId===p.id);
 assert.ok(ops.length>=3);near(ops.reduce((n,o)=>n+o.budget,0),p.bac);
 assert.ok(ops.every(o=>seed.wbs.some(w=>w.id===o.wbsId&&w.projectId===p.id)&&seed.orders.some(r=>r.id===o.orderId&&r.wbsId===o.wbsId)));
 const performance=calculatePerformance(seed,p.id,'2026-12-01');
 assert.ok(performance.pp>=0&&performance.pp<=100);
 assert.ok(performance.ev>=0&&performance.ev<=p.bac);
 assert.ok(Number.isFinite(performance.pv)&&Number.isFinite(performance.ac)&&Number.isFinite(performance.cpi)&&Number.isFinite(performance.eac));
 assert.ok(performance.issues.length===0,JSON.stringify(performance.issues));
  // WP01 adds exactly one clearly synthetic deadline discrepancy to exercise Top-down.
 assert.ok(graph.commitments.filter(c=>c.projectId===p.id&&c.id!=='C-TOPDOWN-01').every(c=>c.status==='ON_TRACK'));
 if(p.id==='P-1395'){const td=graph.commitments.find(c=>c.id==='C-TOPDOWN-01');assert.equal(td.status,'AT_RISK');assert.equal(td.baselineLate,1);assert.equal(td.forecastFinish,43);assert.equal(td.dueDay,42);}
 assert.ok(graph.keyResources.some(r=>r.projectIds.includes(p.id)&&r.classification==='KEY'));
});
test('D4 portfolio: options derive schedule effects and same trace in both directions for each seed case',t=>{
 const store=createStore();t.after(()=>store.close());const service=createDemoService(store);
 for(const c of seed.cases){
  const issue=seed.issues.find(i=>i.id===c.issueId);
  const op=seed.operations.find(o=>o.id===issue.operationId);
  assert.ok(seed.confirmations.find(x=>x.operationId===op.id).quantity<op.plannedQty,'affected operation is not already complete');
  assert.ok(service.traceBy('issue',issue.id).some(x=>x.case.id===c.id));
  for(const commitmentId of c.commitmentIds)assert.ok(service.traceBy('commitment',commitmentId).some(x=>x.case.id===c.id));
  const result=service.options(c.id);
  assert.ok(result.some(o=>o.feasibility.status==='FEASIBLE'));
  assert.ok(result.some(o=>o.feasibility.status==='BLOCKED'));
  if(c.id!=='C-FAT-01')assert.ok(result.some(o=>o.feasibility.status==='WAIT_EVIDENCE'));
  const feasible=result.find(o=>o.feasibility.status==='FEASIBLE');
  assert.ok(feasible.economic.complete);
  assert.ok(feasible.feasibility.comparison.affectedCommitments.some(x=>x.recoveredDays>0));
 }
 const future=service.currentGraph();
 assert.ok(future.commitments.some(c=>c.status==='AT_RISK'));
 assert.ok(future.commitments.some(c=>c.status==='ON_TRACK'));
});
