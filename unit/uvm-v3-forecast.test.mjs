import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aggregateOccurrenceDelays,forecastDelays} from '../server/uvm-v3/forecast.mjs';
import {graphImpact,compareOption} from '../server/uvm-v3/resources.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {createStore} from '../server/uvm-v3/store.mjs';
import {makeSeed} from '../server/uvm-v3/seed.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
const e=(operationId,eventGroup,delay)=>({operationId,eventGroup,delay});
test('explicit overlap, independence, legacy conservative grouping, unknown mixed or missing evidence',()=>{
 assert.deepEqual(aggregateOccurrenceDelays([e('OP','A',2),e('OP','A',3),e('OP','B',4)]).delays,{OP:7});
 assert.deepEqual(aggregateOccurrenceDelays([e('OP',undefined,2),e('OP',undefined,3)]).delays,{OP:3});
 assert.deepEqual(aggregateOccurrenceDelays([e('OP',undefined,2),e('OP','B',3)]).delays,{OP:null});
 assert.deepEqual(aggregateOccurrenceDelays([e('OP','A',2),e('OP','B',null)]).delays,{OP:null});
});
test('same-op independent events sum, overlapping reports max and downstream commitments never multiply the delay',()=>{
 const s=makeSeed();const i=s.issues.find(i=>i.id==='I-FAT-01');i.eventGroup='OUTAGE';
 s.issues.push({...i,id:'OVERLAP',delayDays:5},{...i,id:'INDEPENDENT',eventGroup:'SETUP',delayDays:2});
 const base=graphImpact(s,forecastDelays(s));assert.equal(base.commitments.find(c=>c.id==='C1-CASH').forecastFinish,39);
 const recovery=compareOption(s,s.solutions.find(o=>o.id==='S-ALTERNATE'));
 // Fixing original 3-day report doesn't erase the other evidence of the same 5-day outage.
 assert.equal(recovery.withAction.commitments.find(c=>c.id==='C1-CASH').forecastFinish,39);
 assert.equal(recovery.affectedCommitments.find(c=>c.id==='C1-CASH').recoveredDays,0);
});
test('unconfirmed provisional cause does not invent or erase a causal delay',()=>{
 const s=makeSeed();const i=s.issues.find(i=>i.id==='I-FAT-01');s.issues.push({...i,id:'PROVISIONAL',causeStatus:'UNCONFIRMED',delayDays:null});
 assert.equal(graphImpact(s,forecastDelays(s)).commitments.find(c=>c.id==='C1-CASH').forecastFinish,35);
});
test('forecast versions are tied to immutable source snapshots across later transactions',t=>{
 const db=createStore();t.after(()=>db.close());const svc=createDemoService(db);
 const v0=svc.forecastVersions('P-DEMO-01')[0];
 assert.equal(v0.versionStatus,'ORIGINAL_FROZEN');assert.ok(db.history()[0].meta.forecast);
 db.transact(0,s=>{s.issues.find(x=>x.id==='I-FAT-01').delayDays=5});
 const versions=svc.forecastVersions('P-DEMO-01');
 assert.deepEqual(versions[0],v0);
 assert.equal(versions[0].commitments.find(c=>c.id==='C1-CASH').forecastFinish,35);
 assert.equal(versions[1].commitments.find(c=>c.id==='C1-CASH').forecastFinish,37);
 assert.equal(versions[1].revision,1);
});
test('portfolio joint simulation carries distinct intervention events; current accepted donor penalty appears once',()=>{
 const s=makeSeed();const i=s.issues.find(i=>i.id==='I-FAT-01');i.eventGroup='OUTAGE';
 s.issues.push({...i,id:'ISSUE2',eventGroup:'INDEPENDENT',delayDays:2});
 const a=s.solutions.find(o=>o.id==='S-TRANSFER'),b={issueId:'ISSUE2',recoveryDays:1};
 const graph=graphImpact(s,forecastDelays(s,{candidates:[a,b]}));
 assert.equal(graph.commitments.find(c=>c.id==='C1-CASH').forecastFinish,33);
 assert.equal(graph.commitments.find(c=>c.id==='C2-DEL').forecastFinish,25);
 const c=s.cases.find(c=>c.issueId===i.id);c.state='APPROVED';c.approval={option:a};
 const current=graphImpact(s,forecastDelays(s));assert.equal(current.commitments.find(c=>c.id==='C2-DEL').forecastFinish,25);
 assert.equal(compareOption(s,b).withoutAction.commitments.find(c=>c.id==='C2-DEL').forecastFinish,25);
});
import {collectionTiming} from '../server/uvm-v3/forecast.mjs';
test('one receipt event affected by two commitment records has one timing value, distinct receipts sum',()=>{
 const s=makeSeed(),cash=s.commitments.find(c=>c.id==='C1-CASH');cash.financialEventId='RECEIPT-1';
 s.commitments.push({...cash,id:'C-DUPLICATE'});
 const comp=compareOption(s,s.solutions.find(o=>o.id==='S-ALTERNATE'));
 const one=collectionTiming(s,comp,'P-DEMO-01');
 assert.equal(one.events.length,1);assert.equal(one.timingBenefit,cash.amount*cash.annualRate*2/365);
 s.commitments.find(c=>c.id==='C-DUPLICATE').financialEventId='RECEIPT-2';
 const two=collectionTiming(s,comp,'P-DEMO-01');
 assert.equal(two.events.length,2);assert.equal(two.timingBenefit,2*one.timingBenefit);
 delete cash.financialEventId;assert.equal(collectionTiming(s,comp,'P-DEMO-01').timingBenefit,null);
});
import {projectForecastVersion} from '../server/uvm-v3/forecast-version.mjs';
test('legacy historical inputs cannot masquerade as original materialized forecast',()=>{
 const h={revision:0,at:'2026-12-01',meta:{action:'SEED'},snapshot:makeSeed()};
 assert.equal(projectForecastVersion(h,'P-DEMO-01').versionStatus,'RECONSTRUCTED');
});
