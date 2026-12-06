import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeSeed} from '../server/uvm-v3/seed.mjs';
import {optimizePortfolio} from '../server/uvm-v3/portfolio-optimizer.mjs';
import {evaluateFeasibility} from '../server/uvm-v3/resources.mjs';
const CASES=['C-FAT-01','CASE-P-1405'];
const read=(s,criteria={})=>optimizePortfolio(s,{caseIds:CASES,fundingBudget:10,...criteria});
const solution=(s,id)=>s.solutions.find(x=>x.id===id);
const chosen=r=>r.recommendation.choices.map(x=>x.solutionId);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('WP06: optimize two cases, retain explicit no-action, avoid donor, preserve inputs',()=>{
 const s=makeSeed(),before=structuredClone(s),r=read(s);
 assert.equal(r.status,'FEASIBLE_RECOMMENDATION');
 assert.deepEqual(chosen(r),['S-ALTERNATE','S-P-1405-LOCAL']);
 assert.equal(r.totalCombinations,'16');assert.equal(r.counts.evaluated,16);
 assert.equal(r.counts.feasible+r.counts.blocked+r.counts.waitEvidence,16);
 assert.equal(r.optimalWithinModeledSearch,true);assert.equal(r.requiresHumanApproval,true);
 assert.equal(r.recommendation.costBenefit,6);
 near(r.recommendation.timingBenefit,2*40*.3*2/365);
 assert.equal(r.recommendation.solutionCost,4);assert.ok(r.excluded.some(x=>x.solutionId==='S-TRANSFER'&&x.blockers.some(b=>b.code==='BLOCKED_DONOR')));
 assert.ok(r.noAction.every(x=>x.action==='NO_ACTION'));assert.deepEqual(s,before);
});
test('WP06: combined machine reservations block overlapping intervals; adjacent pass',()=>{
 const s=makeSeed(),o=solution(s,'S-P-1405-LOCAL');Object.assign(o,{resourceId:'R-FAT-ALT',start:20,end:21,quantity:1,unit:'SLOT'});
 assert.equal(evaluateFeasibility(s,o).status,'FEASIBLE');
 let r=read(s);assert.ok(r.exclusionCounts['BLOCKED_CAPACITY:R-FAT-ALT']>0);
 assert.deepEqual(chosen(r),['S-EXPEDITE','S-P-1405-LOCAL']);
 o.start=21;o.end=22;r=read(s);
 assert.deepEqual(chosen(r),['S-ALTERNATE','S-P-1405-LOCAL']);
});
test('WP06: global budget shared, unknown budget not ranked, explicit zero baseline',()=>{
 const s=makeSeed();
 let r=read(s,{fundingBudget:2});assert.equal(r.recommendation.selectedCount,1);assert.equal(r.recommendation.solutionCost,2);assert.ok(r.exclusionCounts.SHARED_FUNDING_BUDGET_EXCEEDED>0);
 r=read(s,{fundingBudget:null});assert.equal(r.status,'WAIT_EVIDENCE');assert.equal(r.fundingBasis,'UNKNOWN');assert.equal(r.recommendation.selectedCount,0);assert.ok(r.exclusionCounts.SHARED_FUNDING_BUDGET_REQUIRED>0);
 r=read(s,{fundingBudget:0});assert.equal(r.recommendation.selectedCount,0);assert.equal(r.counts.rankedInterventions,0);
});
test('WP06: consumable cash & material, current commitments, expired reservations',()=>{
 const s=makeSeed(),a=solution(s,'S-ALTERNATE'),b=solution(s,'S-P-1405-LOCAL');
 for(const x of [a,b])x.reservations=[{resourceId:'R-CASH',quantity:12,unit:'M_TOMAN'},{resourceId:'R-COPPER',quantity:60,unit:'KG'}];
 let r=read(s);assert.ok(r.exclusionCounts['BLOCKED_STOCK:R-CASH']>0);assert.ok(r.exclusionCounts['BLOCKED_STOCK:R-COPPER']>0);
 s.reservations.push({id:'r',resourceId:'R-CASH',quantity:10,unit:'M_TOMAN',status:'RESERVED',caseId:'OTHER',expiresAt:9});
 r=read(s,{now:8});assert.ok(r.excluded.some(x=>x.solutionId==='S-ALTERNATE'&&x.blockers.some(b=>b.code==='BLOCKED_STOCK')));
 r=read(s,{now:9});assert.ok(!r.excluded.some(x=>x.solutionId==='S-ALTERNATE'));
 r=read(s);assert.ok(r.excluded.some(x=>x.solutionId==='S-ALTERNATE'&&x.unknowns.some(b=>b.code==='UNKNOWN_RESERVATION_TIME')));
});
test('WP06: individual donor within float, aggregate donor penalty exceeds promised date',()=>{
 const s=makeSeed(),a=solution(s,'S-ALTERNATE'),b=solution(s,'S-P-1405-LOCAL');
 for(const id of ['C2-COMP','C2-DEL','C2-CASH'])s.commitments.find(c=>c.id===id).dueDay+=2;
 for(const x of [a,b])Object.assign(x,{donorCommitmentId:'C2-DEL',donorDelayDays:1.5});
 assert.equal(evaluateFeasibility(s,a).status,'FEASIBLE');assert.equal(evaluateFeasibility(s,b).status,'FEASIBLE');
 const r=read(s);assert.ok(r.exclusionCounts['BLOCKED_DONOR:C2-DEL']>0);
 assert.notDeepEqual(chosen(r),['S-ALTERNATE','S-P-1405-LOCAL']);
});
test('WP06: same receipt is counted once across distinct prerequisite commitments',()=>{
 const s=makeSeed();
 for(const id of ['C1-CASH','C-P-1405-CASH'])Object.assign(s.commitments.find(c=>c.id===id),{financialEventId:'SHARED-RECEIPT',amount:40,annualRate:.3});
 const r=read(s);assert.equal(r.recommendation.collectionEvents.length,1);
 assert.equal(r.recommendation.collectionEvents[0].eventId,'SHARED-RECEIPT');assert.equal(r.recommendation.collectionEvents[0].commitmentIds.length,2);
 near(r.recommendation.timingBenefit,40*.3*2/365);
});
test('WP06: conflicting monetary evidence, unknown cost, no feasible, deterministic tie and truncation',()=>{
 let s=makeSeed();for(const id of ['C1-CASH','C-P-1405-CASH'])s.commitments.find(c=>c.id===id).financialEventId='SHARED';
 s.commitments.find(c=>c.id==='C-P-1405-CASH').amount=41;
 let r=read(s);assert.ok(r.exclusionCounts['UNKNOWN_OR_CONFLICTING_COLLECTION_BASIS:SHARED']>0);
 s=makeSeed();const a=solution(s,'S-ALTERNATE');a.etcWith=null;r=read(s,{caseIds:['C-FAT-01']});
 assert.ok(r.exclusionCounts.COST_BASIS_REQUIRED>0);assert.equal(chosen(r)[0],'S-EXPEDITE');
 s=makeSeed();for(const x of s.solutions.filter(x=>x.issueId==='I-FAT-01'))x.qualified=false;
 r=read(s,{caseIds:['C-FAT-01']});assert.equal(r.status,'NO_FEASIBLE_INTERVENTION');assert.equal(r.recommendation.selectedCount,0);
 s=makeSeed();const b=solution(s,'S-EXPEDITE');Object.assign(b,{...solution(s,'S-ALTERNATE'),id:b.id});r=read(s,{caseIds:['C-FAT-01']});assert.equal(chosen(r)[0],'S-ALTERNATE');
 const r2=read(s,{caseIds:['CASE-P-1405','C-FAT-01'],maxCombinations:1});assert.equal(r2.status,'SEARCH_LIMIT_REACHED');assert.equal(r2.truncated,true);assert.equal(r2.optimalWithinModeledSearch,false);assert.equal(r2.counts.evaluated,1);
});
test('WP06: preserve no-action if interventions negative, reject overlapping project ETC',()=>{
 const s=makeSeed();for(const x of s.solutions.filter(x=>x.issueId==='I-FAT-01'))x.etcWith=1000;
 const r=read(s,{caseIds:['C-FAT-01']});assert.equal(r.status,'NO_ACTION_PREFERRED');assert.equal(r.recommendation.selectedCount,0);
 const i={...s.issues.find(x=>x.id==='I-FAT-01'),id:'I-2'};s.issues.push(i);const o={...solution(s,'S-ALTERNATE'),id:'S-2',issueId:i.id};s.solutions.push(o);
 s.cases.push({...s.cases.find(x=>x.id==='C-FAT-01'),id:'CASE-2',issueId:i.id,solutionIds:[o.id]});
 const r2=read(s,{caseIds:['CASE-2','C-FAT-01']});assert.ok(r2.exclusionCounts.OVERLAPPING_PROJECT_COST_BASIS>0);
});
test('WP06: separate UTC and relative expiry clocks, ambiguity in receipt identity',()=>{
 const s=makeSeed();
 s.reservations.push({id:'r',resourceId:'R-FAT-ALT',quantity:1,start:20,end:21,unit:'SLOT',status:'RESERVED',caseId:'OTHER',expiresAt:'2026-12-05T09:00:00.000Z'});
 let r=read(s,{now:10,nowUtc:'2026-12-05T08:59:59.000Z'});assert.ok(r.excluded.some(x=>x.solutionId==='S-ALTERNATE'&&x.blockers.some(b=>b.code==='BLOCKED_CAPACITY')));
 r=read(s,{now:10,nowUtc:'2026-12-05T09:00:00.000Z'});assert.ok(!r.excluded.some(x=>x.solutionId==='S-ALTERNATE'));
 r=read(s,{now:10});assert.ok(r.excluded.some(x=>x.solutionId==='S-ALTERNATE'&&x.unknowns.some(b=>b.code==='UNKNOWN_RESERVATION_TIME')));
 s.reservations=[];s.commitments.push({...s.commitments.find(x=>x.id==='C1-CASH'),id:'SECOND-C1-CASH'});
 r=read(s,{caseIds:['C-FAT-01']});assert.ok(r.exclusionCounts['AMBIGUOUS_COLLECTION_IDENTITY:P-DEMO-01']>0);assert.equal(r.recommendation.selectedCount,0);
});
