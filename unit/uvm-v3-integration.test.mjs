// Independent cross-domain QA; expected values are calculated from educational seed, not engine output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createStore } from '../server/uvm-v3/store.mjs';
import { createDemoService } from '../server/uvm-v3/service.mjs';

const PROJECT = 'P-DEMO-01';
const CASE = 'C-FAT-01';
const ISSUE = 'I-FAT-01';
const ALT = 'S-ALTERNATE';
const TRANSFER = 'S-TRANSFER';
const COMMITMENT = 'C1-CASH';
const DAY = '2026-12-01';
function closeTo(actual, expected, label) {
  assert.equal(typeof actual,'number',label);
  assert.ok(Math.abs(actual-expected)<0.00011,`${label}: ${actual} vs ${expected}`);
}
function fresh(t) {
  const store = createStore();
  t.after(()=>store.close());
  return {store,service:createDemoService(store)};
}
function lookup(rows,id) {
  const value=rows.find(r=>r.id===id);
  assert.ok(value,`missing required ID: ${id}`);
  return value;
}
function projection(trace) {
  return {
    caseId:trace.case.id, issueId:trace.issue.id,
    commitments:trace.commitments.map(c=>c.id).sort(),
    solutions:trace.solutions.map(s=>s.id).sort(),
  };
}

test('V3-I01 golden EVM and PP are calculated; healthy project is visible without issue', t=>{
  const {service}=fresh(t);
  const p=service.performance(PROJECT,DAY);
  for(const [k,v] of Object.entries({bac:100,pv:80,ev:80,ac:95,pp:80,evp:80,cp:95,cpi:80/95,spi:1,eac:118.75,cv:-15,sv:0,vac:-18.75})) {
    closeTo(p[k],v,k);
  }
  const s=service.snapshot();
  assert.ok(lookup(s.projects,'P-DEMO-03'));
  assert.equal(s.issues.some(i=>i.projectId==='P-DEMO-03'),false);
  assert.equal(service.performance('P-DEMO-03',DAY).bac,lookup(s.projects,'P-DEMO-03').bac);
});

test('V3-I02 adding a source cost changes AC, CPI and EAC without changing EV/PP/PV', t=>{
  const {store,service}=fresh(t);
  const before=service.performance(PROJECT,DAY), snapshot=service.snapshot();
  const source=snapshot.postings.find(r=>r.projectId===PROJECT&&r.verified);
  assert.ok(source,'seed must provide an authenticated educational FI/CO-like source');
  store.transact(snapshot.revision, draft=>{
    draft.postings.push({...source,id:'QA-POST-10',amount:5,date:DAY});
    return draft;
  },{actor:'QA-TEST',action:'ADD_EDUCATIONAL_POSTING'});
  const after=service.performance(PROJECT,DAY);
  closeTo(after.ac,100,'AC');
  closeTo(after.cpi,.8,'CPI');
  closeTo(after.eac,125,'EAC');
  for(const k of ['ev','pp','pv','bac']) closeTo(after[k],before[k],k);
});

test('V3-I03 graph propagation and alternate/transfer gates share a single seed case', t=>{
  const {service}=fresh(t);
  const issues=service.snapshot().issues;
  const issue=lookup(issues,ISSUE);
  const baseline=service.graph({});
  const troubled=service.graph({[issue.operationId]:3});
  const baseComp=lookup(baseline.commitments,'C1-COMP');
  const lateComp=lookup(troubled.commitments,'C1-COMP');
  closeTo(baseComp.forecastFinish,20,'baseline FAT');
  closeTo(lateComp.forecastFinish,23,'late FAT');
  closeTo(lookup(troubled.commitments,'C1-DEL').forecastFinish,27,'late delivery');
  closeTo(lookup(troubled.commitments,COMMITMENT).forecastFinish,35,'late collection');
  const key=lookup(baseline.keyResources,'R-FAT');
  assert.ok(key.projectIds.includes(PROJECT)&&key.projectIds.includes('P-DEMO-02'),'shared resource is linked to both projects');
  assert.ok(key.operationIds.includes(issue.operationId),'shared resource links to affected operation');
  const variants=service.options(CASE);
  const alt=lookup(variants,ALT), blocked=lookup(variants,TRANSFER);
  assert.equal(alt.feasibility.status,'FEASIBLE');
  assert.equal(blocked.feasibility.status,'BLOCKED');
  assert.equal(blocked.feasibility.gate,'BLOCKED_DONOR');
  const comparison=alt.feasibility.comparison;
  closeTo(lookup(comparison.withoutAction.commitments,'C1-COMP').forecastFinish,23,'FAT no action');
  closeTo(lookup(comparison.withAction.commitments,'C1-COMP').forecastFinish,21,'FAT alternate');
  closeTo(lookup(comparison.withAction.commitments,COMMITMENT).forecastFinish,33,'collection alternate');
});

test('V3-I04 issue and commitment traversal resolve exactly the same case and solutions',t=>{
  const {service}=fresh(t);
  const direct=projection(service.trace(CASE));
  const viaIssue=service.traceBy('issue',ISSUE);
  const viaCommitment=service.traceBy('commitment',COMMITMENT);
  assert.equal(viaIssue.length,1);
  assert.equal(viaCommitment.length,1);
  assert.deepEqual(projection(viaIssue[0]),direct);
  assert.deepEqual(projection(viaCommitment[0]),direct);
  assert.equal(direct.caseId,CASE);
  assert.equal(direct.issueId,ISSUE);
  assert.deepEqual(direct.solutions,['S-ALTERNATE','S-EXPEDITE','S-TRANSFER']);
  assert.ok(direct.commitments.includes(COMMITMENT));
});

test('V3-I06 invalid references and failed transaction do not alter stored data', t=>{
  const {store,service}=fresh(t);
  const s=service.snapshot();
  assert.throws(()=>service.trace('DOES-NOT-EXIST'));
  assert.throws(()=>service.performance('DOES-NOT-EXIST',DAY));
  assert.throws(()=>store.transact(s.revision,draft=>{
    draft.solutions.push({...draft.solutions[0],id:'QA-ORPHAN',issueId:'DOES-NOT-EXIST'});
    return draft;
  },{actor:'QA-TEST',action:'INVALID_REF'}));
  assert.deepEqual(service.snapshot(),s);
});

test('V3-I06 SQLite persistence, optimistic revision and verified reset', t=>{
  const dir=mkdtempSync(join(tmpdir(),'pvpt-v3-qa-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'demo.sqlite');
  let store=createStore(path);
  try {
    let service=createDemoService(store);
    const start=service.snapshot();
    const originalTrace=projection(service.trace(CASE));
    const posting=start.postings.find(r=>r.projectId===PROJECT&&r.verified);
    store.transact(start.revision,draft=>{
      draft.postings.push({...posting,id:'QA-PERSIST-SOURCE',amount:5,date:DAY});
      return draft;
    },{actor:'QA-TEST',action:'ADD_EDUCATIONAL_POSTING'});
    const saved=service.snapshot();
    assert.ok(saved.revision>start.revision);
    assert.throws(()=>store.transact(start.revision,()=>{throw Error('stale callback must not run');}));
    store.close();
    store=createStore(path);
    service=createDemoService(store);
    assert.equal(service.snapshot().revision,saved.revision);
    closeTo(service.performance(PROJECT,DAY).ac,100,'persisted AC');
    assert.deepEqual(projection(service.trace(CASE)),originalTrace);
    const reset=service.reset(saved.revision);
    assert.ok(reset.revision>saved.revision);
    closeTo(service.performance(PROJECT,DAY).ac,95,'reset AC');
  } finally {store.close();}
});
