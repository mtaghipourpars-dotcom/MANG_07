import {test} from 'node:test';import assert from 'node:assert/strict';
import {createStore} from '../server/uvm-v3/store.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
import {graphImpact,evaluateFeasibility,checkReservations} from '../server/uvm-v3/resources.mjs';
import {issueSeverity,classifyLevel,solutionScore} from '../server/uvm-v3/workflow.mjs';
const id='C-FAT-01';
function harness(t){const store=createStore();t.after(()=>store.close());const s=createDemoService(store);const act=(actor,action,extra={})=>s.command({action,caseId:id,revision:s.trace(id).case.revision,expectedRevision:s.snapshot().revision,reason:'QA synthetic evidence',...extra},typeof actor==='string'?PERSONAS[actor]:actor);return {s,store,act}}
function review(h){const {act}=h;act('EXPERT','REPORT');act('OWNER','SCOPE');act('ASSESSOR','ASSESS',{criteria:{completion:6,delivery:6,receipt:6,urgency:6,scope:6}});act('ASSESSOR','ADDITIONAL_INFO',{text:'quality checked',approved:true,evidence:'QA-QUALITY'});act('FINANCE','ADDITIONAL_INFO',{text:'finance checked',approved:true,evidence:'QA-FINANCE'});}
test('full lifecycle two entry points, separate approved forecast and actual, independent outcome and lesson',t=>{
 const h=harness(t),{s,act}=h;review(h);
 assert.throws(()=>act('OWNER','APPROVE',{solutionId:'S-TRANSFER',scoreException:'review'}));
 act('OWNER','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'documented educational preference'});
 assert.equal(s.performance('P-DEMO-01').ac,95);
 assert.throws(()=>act('EXPERT','EXECUTE'));
 act('OWNER','RESERVE');act('EXPERT','EXECUTE');
 assert.equal(s.performance('P-DEMO-01').ac,95);
 act('EXPERT','OBSERVE',{observation:{evidence:'QA-OBSERVED-01',postings:[{id:'QA-POST-OBS',projectId:'P-DEMO-01',wbsId:'WBS-01',orderId:'ORD-01',amount:2,date:'2026-12-01'}],confirmations:[{id:'QA-FAT-CONF',operationId:'OP-01-FAT',quantity:100,date:'2026-12-01'}]}});
 assert.equal(s.performance('P-DEMO-01').ac,95);
 assert.throws(()=>act('EXPERT','VERIFY',{accepted:true,evidence:'QA'}));
 act('FINANCE','VERIFY',{accepted:true,evidence:'QA-VERIFY'});
 assert.equal(s.performance('P-DEMO-01').ac,97);assert.equal(s.performance('P-DEMO-01').ev,85);
 assert.throws(()=>act('FINANCE','VERIFY',{accepted:true,evidence:'QA'}));
 act('EXPERT','LEARN',{lesson:{id:'QA-LESSON',title:'FAT',text:'Alternative capacity'}});
 act('OWNER','REVIEW_LESSON',{lessonId:'QA-LESSON',accepted:true});
 act('OWNER','CLOSE');assert.equal(s.trace(id).case.state,'CLOSED');
 assert.equal(s.traceBy('issue','I-FAT-01')[0].case.id,s.traceBy('commitment','C1-CASH')[0].case.id);
 assert.equal(s.trace(id).lessons[0].status,'VERIFIED');
 act('OWNER','REOPEN');assert.equal(s.trace(id).case.state,'SCOPED');assert.equal(s.trace(id).lessons.length,1);
});
test('scope and revision guards, decline/no action and close',t=>{
 const h=harness(t),{s,act}=h;
 assert.throws(()=>act({id:'OTHER',role:'EXPERT',unit:'OTHER'},'REPORT'));
 act('EXPERT','REPORT');assert.throws(()=>act('OWNER','SCOPE',{revision:0}));
 act('OWNER','SCOPE');act('ASSESSOR','ASSESS');act('OWNER','DECLINE',{noAction:true});act('OWNER','CLOSE');
 assert.equal(s.trace(id).case.state,'CLOSED');assert.equal(s.trace(id).case.decline.noAction,true);
});
test('resource network cycles, delay and unknown inputs',t=>{
 const {s}=harness(t);const snap=s.snapshot();
 assert.throws(()=>graphImpact({...snap,dependencies:[...snap.dependencies,{from:'OP-01-CASH',to:'OP-01-MFG'}]}));
 const alt=snap.solutions.find(o=>o.id==='S-ALTERNATE');
 assert.equal(evaluateFeasibility(snap,{...alt,qualified:false}).status,'BLOCKED');
 assert.equal(evaluateFeasibility(snap,{...alt,cost:null}).status,'WAIT_EVIDENCE');
 assert.equal(evaluateFeasibility(snap,{...alt,cashAvailable:false}).status,'BLOCKED');
});
test('ISS unknown does not become zero; authority and severity independent',()=>{
 const x=issueSeverity({completion:10,delivery:10,receipt:10,urgency:10,scope:10});
 assert.equal(x.value,10);assert.equal(classifyLevel({score:x,units:['QUALITY']}).level,1);
 assert.equal(classifyLevel({score:1,units:['QUALITY','FINANCE']}).level,2);
 assert.equal(issueSeverity({completion:1}).value,null);
 assert.equal(solutionScore({},false).status,'BLOCKED');
});
test('new bottom-up issue registers on actual linked resource; commitment entry points back to same case',t=>{
 const {s}=harness(t);const actor={...PERSONAS.EXPERT,unit:'QUALITY'};
 const input={action:'REGISTER_ISSUE',issue:{id:'I-NEW',title:'educational wind FAT',projectId:'P-DEMO-03',operationId:'OP-03-FAT',resourceId:'R-FAT-ALT',delayDays:2},caseId:'C-NEW',unit:'QUALITY',commitmentIds:['C3-COMP','C3-DEL','C3-CASH'],reason:'new QA'};
 s.command(input,actor);const a=s.trace('C-NEW');assert.equal(a.case.state,'REPORTED');assert.equal(s.currentGraph().commitments.find(c=>c.id==='C3-CASH').forecastFinish,22);
 s.command({action:'OPEN_COMMITMENT',commitmentId:'C3-CASH',reason:'top-down QA'},PERSONAS.OWNER);
 assert.equal(s.traceBy('commitment','C3-CASH').length,1);assert.equal(s.traceBy('issue','I-NEW')[0].case.id,'C-NEW');
 assert.throws(()=>s.command({...input,issue:{...input.issue,id:'I-BAD',resourceId:'R-COPPER'},caseId:'C-BAD'},actor));
 assert.equal(s.snapshot().issues.some(i=>i.id==='I-BAD'),false);
});
test('L3 governance requires quorum, not mere executive selection',t=>{
 const h=harness(t),{act,s}=h;review(h);act('OWNER','ESCALATE',{level:3});act('EXECUTIVE','ACK');
 assert.throws(()=>act('EXECUTIVE','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'QA'}));
 act('EXECUTIVE','VOTE',{vote:'YES',solutionId:'S-ALTERNATE'});
 assert.throws(()=>act('EXECUTIVE','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'QA'}));
 act('COMMITTEE','VOTE',{vote:'YES',solutionId:'S-ALTERNATE'});
 act('EXECUTIVE','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'QA'});
 assert.equal(s.trace(id).case.state,'APPROVED');
});
test('scope is derived from dependency graph, unrelated link denied',t=>{
 const {s,act}=harness(t);act('EXPERT','REPORT');
 assert.throws(()=>act('OWNER','SCOPE',{commitmentIds:['C3-CASH']}));
 act('OWNER','SCOPE');assert.ok(s.trace(id).commitments.some(c=>c.id==='C1-CASH'));
});
