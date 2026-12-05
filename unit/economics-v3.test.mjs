import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatePerformance,calculateProgress,aggregateActualCost,evaluateEconomicOption,effectiveness} from '../server/uvm-v3/economics.mjs';
const date='2026-12-01', projectId='P-DEMO-ECO';
const confirmation=(id,operationId,quantity,extras={})=>({id,operationId,quantity,date,verified:true,...extras});
const posting=(id,amount,extras={})=>({id,projectId,amount,date,currency:'M_TOMAN',kind:'SOURCE',verified:true,...extras});
const snapshot=()=>({
  projects:[{id:projectId,bac:100,confirmationsComplete:false,postingsComplete:false}],
  operations:[
    {id:'A',projectId,wbsId:'W1',orderId:'O1',plannedQty:1,weight:60,budget:60,plannedFraction:1,earnedMethod:'PERCENT'},
    {id:'B',projectId,wbsId:'W2',orderId:'O1',plannedQty:2,weight:20,budget:40,plannedFraction:.5,earnedMethod:'PERCENT'}
  ],
  confirmations:[confirmation('C1','A',1),confirmation('C2','B',1)],
  postings:[posting('F1',70),posting('F2',25)]
});
const perf=(s=snapshot(),asOf=date,opt={})=>calculatePerformance(s,projectId,asOf,opt);
const cost=(s=snapshot(),asOf=date,opt={})=>aggregateActualCost(s,projectId,asOf,opt);
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, `${a} ≈ ${b}`);
test('golden conventional same as plan + economic red',()=>{
  const r=perf();
  assert.deepEqual([r.pp,r.plannedPp,r.evp,r.cp,r.pv,r.ev,r.ac,r.bac,r.cv,r.sv,r.spi],[80,80,80,95,80,80,95,100,-15,0,1]);
  approx(r.cpi,80/95);approx(r.etc,23.75);approx(r.eac,118.75);approx(r.vac,-18.75);approx(r.tcpi,4);
  assert.equal(r.forecastMethod,'CPI_CONSTANT');assert.equal(r.complete,true);
});
test('physical progress and earned value independently weighted',()=>{
 const s=snapshot();s.operations[0].weight=20;s.operations[1].weight=40;
 const r=perf(s);assert.equal(r.pp,60);assert.equal(r.evp,80);
});
test('confirmation as-of excludes future',()=>{
 const s=snapshot();s.confirmations.push(confirmation('future','B',1,{date:'2026-12-02'}));
 assert.equal(perf(s).pp,80);assert.equal(perf(s,'2026-12-02').pp,100);
});
test('explicit zero confirmed is valid evidence',()=>{
 const s=snapshot();s.confirmations[1].quantity=0;const r=perf(s);assert.equal(r.pp,60);assert.equal(r.ev,60);assert.equal(r.complete,true);
});
test('missing confirmation is unknown, not zero',()=>{
 const s=snapshot();s.confirmations.pop();const r=perf(s);assert.equal(r.pp,null);assert.equal(r.ev,null);assert.equal(r.pv,80);assert.equal(r.ac,95);assert.equal(r.cpi,null);
});
test('complete evidence ledger explicitly confirms absence means zero',()=>{
 const s=snapshot();s.confirmations.pop();s.projects[0].confirmationsComplete=true;assert.equal(perf(s).pp,60);
});
test('unverified confirmation prevents passing as zero/actual',()=>{
 const s=snapshot();s.confirmations[1].verified=false;assert.equal(perf(s).pp,null);
});
test('duplicate identical confirmation id applied once',()=>{
 const s=snapshot();s.confirmations.push({...s.confirmations[0]});assert.equal(perf(s).pp,80);
});
test('conflicting confirmation identity invalidates affected scope',()=>{
 const s=snapshot();s.confirmations.push({...s.confirmations[0],quantity:0});assert.equal(perf(s).pp,null);
});
test('partial confirmation reversal decreases progress',()=>{
 const s=snapshot();s.confirmations.push(confirmation('R1','B',.5,{reversalOf:'C2'}));assert.equal(perf(s).pp,70);
});
test('over-reversal of confirmation invalid',()=>{
 const s=snapshot();s.confirmations.push(confirmation('R1','B',.75,{reversalOf:'C2'}),confirmation('R2','B',.75,{reversalOf:'C2'}));
 assert.equal(perf(s).pp,null);
});
test('orphan confirmation reversal invalid',()=>{
 const s=snapshot();s.confirmations.push(confirmation('R1','B',.5,{reversalOf:'MISSING'}));assert.equal(perf(s).ev,null);
});
test('cross-operation reversal invalid',()=>{
 const s=snapshot();s.confirmations.push(confirmation('R1','B',.5,{reversalOf:'C1'}));assert.equal(perf(s).pp,null);
});
test('confirmed quantity above planned means unknown instead of overcount',()=>{
 const s=snapshot();s.confirmations[1].quantity=3;assert.equal(perf(s).ev,null);
});
test('zero planned quantity invalidates PP',()=>{
 const s=snapshot();s.operations[1].plannedQty=0;assert.equal(perf(s).pp,null);
});
test('unknown weight invalidates PP, but not EV',()=>{
 const s=snapshot();delete s.operations[1].weight;assert.equal(perf(s).pp,null);assert.equal(perf(s).ev,80);
});
test('zero total physical weight yields unknown',()=>{
 const s=snapshot();s.operations.forEach(o=>o.weight=0);assert.equal(perf(s).pp,null);
});
test('aggregate parent operation ignored, avoids double counting',()=>{
 const s=snapshot();s.operations.push({id:'ROOT',projectId,plannedQty:2,weight:100,budget:100,earnedMethod:'PERCENT',plannedFraction:.8});
 s.operations.forEach(o=>{if(o.id!=='ROOT')o.parentId='ROOT';});assert.equal(perf(s).pp,80);assert.equal(perf(s).ev,80);
});
test('BAC and leaf budgets must reconcile; PP remains independent',()=>{
 const s=snapshot();s.projects[0].bac=110;const r=perf(s);assert.equal(r.ev,null);assert.equal(r.pv,null);assert.equal(r.pp,80);
});
test('explicit time-phased plan snapshot selected as-of',()=>{
 const s=snapshot();s.operations[1].planByDate=[{date:'2026-11-30',fraction:.25},{date:'2026-12-02',fraction:1}];
 assert.equal(perf(s).pv,70);assert.equal(perf(s,'2026-12-02').pv,100);assert.equal(s.operations[1].plannedFraction,.5);
});
test('missing plan fraction yields independent PP and EV',()=>{
 const s=snapshot();delete s.operations[1].plannedFraction;const r=perf(s);assert.equal(r.pv,null);assert.equal(r.pp,80);assert.equal(r.ev,80);assert.equal(r.spi,null);
});
test('0/100 earned rule differs from physical fraction',()=>{
 const s=snapshot();s.operations[1].earnedMethod='0/100';assert.equal(perf(s).ev,60);assert.equal(perf(s).pp,80);
});
test('50/50 earned rule at partial completion',()=>{
 const s=snapshot();s.confirmations[1].quantity=.25;s.operations[1].earnedMethod='50/50';assert.equal(perf(s).ev,80);assert.equal(perf(s).pp,65);
});
test('unknown earned method yields unknown EV',()=>{
 const s=snapshot();s.operations[1].earnedMethod='OTHER';assert.equal(perf(s).ev,null);
});
test('actual ledger excludes other project and future',()=>{
 const s=snapshot();s.postings.push(posting('OTHER',999,{projectId:'P-OTHER'}),posting('FUTURE',999,{date:'2026-12-02'}));
 assert.equal(cost(s).ac,95);
});
test('duplicate identical cost posting id applied once',()=>{
 const s=snapshot();s.postings.push({...s.postings[0]});assert.equal(cost(s).ac,95);
});
test('conflicting posting identity invalidates AC',()=>{
 const s=snapshot();s.postings.push({...s.postings[0],amount:71});assert.equal(cost(s).ac,null);
});
test('posting reversal positive magnitude cancels original',()=>{
 const s=snapshot();s.postings.push(posting('REV',25,{kind:'REVERSAL',reversalOf:'F2'}));assert.equal(cost(s).ac,70);
});
test('posting reversal signed amount cancels original',()=>{
 const s=snapshot();s.postings.push(posting('REV',-25,{kind:'REVERSAL',reversalOf:'F2'}));assert.equal(cost(s).ac,70);
});
test('cost reversal orphan and reversal without link invalid',()=>{
 const s=snapshot();s.postings.push(posting('REV',1,{kind:'REVERSAL',reversalOf:'X'}));assert.equal(cost(s).ac,null);
 const t=snapshot();t.postings.push(posting('REV',-1,{kind:'REVERSAL'}));assert.equal(cost(t).ac,null);
});
test('over-reversal across prior/current period invalidates period',()=>{
 const s=snapshot();s.postings=[posting('ORIG',20,{date:'2026-11-01'}),posting('R1',15,{date:'2026-11-20',kind:'REVERSAL',reversalOf:'ORIG'}),posting('R2',10,{kind:'REVERSAL',reversalOf:'ORIG'})];
 assert.equal(cost(s,date,{period:'2026-12'}).ac,null);
 s.postings[2].amount=5;assert.equal(cost(s,date,{period:'2026-12'}).ac,-5);assert.equal(cost(s).ac,0);
});
test('only documented matched transfer excluded',()=>{
 const s=snapshot();s.postings.push(posting('INT',70,{kind:'INTERNAL',matchedDocument:'F1'}));const r=cost(s);assert.equal(r.ac,95);assert.deepEqual(r.excluded,[{id:'INT',reason:'MATCHED_INTERNAL_TRANSFER'}]);
 s.postings.at(-1).matchedDocument='ABSENT';assert.equal(cost(s).ac,null);
});
test('unmatched currency leaves aggregate unknown with partial evidence',()=>{
 const s=snapshot();s.postings.push(posting('EUR',5,{currency:'EUR'}));const r=cost(s);assert.equal(r.ac,null);assert.equal(r.partialAc,95);
});
test('unverified cost evidence is not accepted as actual',()=>{
 const s=snapshot();s.postings.push(posting('NOV',4,{verified:false}));assert.equal(cost(s).ac,null);
});
test('approval/encumbrance/forecast documents do not change AC or CPI',()=>{
 const s=snapshot();const a=perf(s);s.postings.push(posting('COMMIT',10,{kind:'COMMITTED'}),posting('EST',10,{kind:'FORECAST'}));const b=perf(s);assert.equal(b.ac,a.ac);assert.equal(b.cpi,a.cpi);
});
test('observed confirmed posting changes AC and CPI',()=>{
 const s=snapshot();s.postings.push(posting('OBS',2.5));const r=perf(s);assert.equal(r.ac,97.5);approx(r.cpi,80/97.5);
});
test('actual cost missing vs complete zero; zero denominator CPI unknown',()=>{
 const s=snapshot();s.postings=[];assert.equal(perf(s).ac,null);s.projects[0].postingsComplete=true;const r=perf(s);assert.equal(r.ac,0);assert.equal(r.cpi,null);assert.equal(r.cp,0);
});
test('cost period drill-down cannot contaminate cumulative EVM',()=>{
 const s=snapshot();s.postings[0].date='2026-11-01';assert.equal(cost(s,date,{period:'2026-12'}).ac,25);
 assert.throws(()=>perf(s,date,{period:'2026-12'}),/USE_CUMULATIVE/);
});
test('CPI favorable, unfavorable and neutral',()=>{
 const s=snapshot();s.postings=[posting('F',40)];assert.equal(perf(s).cpi,2);
 s.postings[0].amount=80;assert.equal(perf(s).cpi,1);
 s.postings[0].amount=100;assert.equal(perf(s).cpi,.8);
});
test('engineering ETC overrides CPI forecast without altering actual',()=>{
 const s=snapshot();const before=perf(s);const after=perf(s,date,{etc:10});assert.equal(after.eac,105);assert.equal(after.cpi,before.cpi);assert.equal(after.ac,before.ac);assert.equal(after.forecastMethod,'ENGINEERING_ETC');
});
test('earned budget complete yields ETC zero; BAC exceeded AC not fake profit',()=>{
 const s=snapshot();s.confirmations[1].quantity=2;s.postings=[posting('F',110)];const r=perf(s);
 assert.equal(r.ev,100);assert.equal(r.etc,0);assert.equal(r.eac,110);assert.equal(r.vac,-10);assert.equal(r.tcpi,null);
});
test('invalid as-of or missing project rejected',()=>{
 assert.throws(()=>perf(snapshot(),'2026-02-30'),/INVALID_AS_OF/);
 assert.throws(()=>calculateProgress(snapshot(),'P-UNKNOWN',date),/UNKNOWN_PROJECT/);
});
test('pure functions preserve frozen baseline and source records',()=>{
 const s=snapshot(),before=JSON.stringify(s);perf(s);assert.equal(JSON.stringify(s),before);
});
test('economic option action vs no-action, separate cost and cash timing',()=>{
 const r=evaluateEconomicOption({ac:95,etcWithout:24,etcWith:19,solutionCost:2,principal:50,annualRate:.365,recoveredDays:2});
 assert.equal(r.eacWithout,119);assert.equal(r.eacWith,116);assert.equal(r.costBenefit,3);approx(r.timingBenefit,.1);approx(r.netValue,3.1);assert.equal(r.complete,true);
});
test('included intervention cost not double counted',()=>{
 const r=evaluateEconomicOption({ac:95,etcWithout:24,etcWith:21,solutionCost:2,costIncluded:true});
 assert.equal(r.eacWith,116);assert.equal(r.costBenefit,3);assert.equal(r.netValue,null);
});
test('cash principal not itself benefit; signed delay retained',()=>{
 const r=evaluateEconomicOption({ac:95,etcWithout:24,etcWith:24,solutionCost:0,principal:100,annualRate:.365,recoveredDays:-1});
 approx(r.timingBenefit,-.1);approx(r.netValue,-.1);
});
test('unknown cost or cash assumptions stay unknown',()=>{
 const r=evaluateEconomicOption({ac:95,etcWithout:24,etcWith:null,solutionCost:2,principal:100});
 assert.equal(r.eacWith,null);assert.equal(r.netValue,null);assert.equal(r.complete,false);assert.ok(r.issues.includes('COST_BASIS_REQUIRED'));assert.ok(r.issues.includes('CASH_BASIS_REQUIRED'));
});
test('effectiveness only comparable positive approved benefit',()=>{
 assert.equal(effectiveness(3,6),.5);assert.equal(effectiveness(-3,6),-.5);assert.equal(effectiveness(3,0),null);assert.equal(effectiveness(null,6),null);
});
