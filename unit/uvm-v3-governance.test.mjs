import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeSeed} from '../server/uvm-v3/seed.mjs';
import {createStore} from '../server/uvm-v3/store.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {createDemoHttp} from '../server/uvm-v3/http.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
import {applyCommand} from '../server/uvm-v3/workflow.mjs';
import {deriveGovernanceContext,assignmentActive,deadlinePassed,activeReservation,dueDate} from '../server/uvm-v3/governance.mjs';
import {workspace,getScope} from '../server/uvm-v3/access.mjs';
const id='C-FAT-01';
const time='2026-12-06T08:00:00.000Z',due='2026-12-06T09:00:00.000Z',later='2026-12-06T10:00:00.000Z';
const seed=()=>{const s=makeSeed();s.resources.find(r=>r.id==='R-FAT').owner='PRODUCTION';return s};
function run(s,who,action,extra={},now=time){return applyCommand(s,{action,caseId:id,revision:s.cases.find(c=>c.id===id).revision,reason:'Governance educational test',...extra},PERSONAS[who],{now,...deriveGovernanceContext(s,s.cases.find(c=>c.id===id))})}
test('dynamic routing uses implicated resource owner and finance; rejects unrelated delegation',()=>{
 let s=seed(),c=s.cases.find(c=>c.id===id);
 assert.deepEqual(deriveGovernanceContext(s,c).affectedUnits,['QUALITY','PRODUCTION','FINANCE']);
 assert.throws(()=>run(s,'OWNER','DELEGATE',{actorId:PERSONAS.PROCUREMENT_ASSESSOR.id,due}),{status:403});
 assert.throws(()=>run(s,'OWNER','DELEGATE',{actorId:PERSONAS.PRODUCTION_ASSESSOR.id,successorId:'bogus',due}),{status:400});
 assert.throws(()=>run(s,'OWNER','DELEGATE',{actorId:PERSONAS.PRODUCTION_ASSESSOR.id,due:'2026-12-06T07:00:00.000Z'}),{status:400});
});
test('assignment acknowledgement, expiration, successor chaining and revocation are deterministic',()=>{
 let s=seed();const c=()=>s.cases.find(c=>c.id===id);
 const target=PERSONAS.PRODUCTION_ASSESSOR,successor=PERSONAS.PRODUCTION_ASSESSOR_SUCCESSOR;
 s=run(s,'OWNER','DELEGATE',{actorId:target.id,successorId:successor.id,due});
 const a=c().assignments[0];assert.equal(a.status,'PENDING');assert.equal(a.successorId,successor.id);
 assert.ok(!getScope(s,target).caseIds.has(id));
 // Pure deterministic clock test; real HTTP workspace inbox is exercised below.
 assert.throws(()=>run(s,'PROCUREMENT_ASSESSOR','ACK_ASSIGNMENT',{assignmentId:a.id}),{status:403});
 assert.throws(()=>run(s,'OWNER','TIMEOUT_ASSIGNMENT',{assignmentId:a.id}));
 s=run(s,'PRODUCTION_ASSESSOR','ACK_ASSIGNMENT',{assignmentId:a.id});
 assert.equal(c().assignments[0].status,'ACKNOWLEDGED');
 assert.equal(assignmentActive(c().assignments[0],target,time),true);
 assert.equal(assignmentActive(c().assignments[0],target,due),false);
 s=run(s,'OWNER','TIMEOUT_ASSIGNMENT',{assignmentId:a.id},later);
 assert.equal(c().assignments[0].status,'TIMED_OUT');const b=c().assignments[1];assert.equal(b.previousAssignmentId,a.id);assert.equal(b.actorId,successor.id);
 s=run(s,'PRODUCTION_ASSESSOR_SUCCESSOR','ACK_ASSIGNMENT',{assignmentId:b.id},later);assert.equal(c().assignments[1].status,'ACKNOWLEDGED');
 s=run(s,'OWNER','REVOKE_ASSIGNMENT',{assignmentId:b.id},later);assert.equal(c().assignments[1].status,'REVOKED');
 assert.equal(s.events.filter(e=>e.caseId===id).length,5);assert.equal(assignmentActive(c().assignments[1],successor,later),false);
});
test('assignment timeout without successor escalates; escalation timeout preserves history and reissues at max L3',()=>{
 let s=run(seed(),'EXPERT','REPORT'),c=()=>s.cases.find(c=>c.id===id);
 s=run(s,'OWNER','DELEGATE',{actorId:PERSONAS.PRODUCTION_ASSESSOR.id,due});
 s=run(s,'OWNER','TIMEOUT_ASSIGNMENT',{assignmentId:c().assignments[0].id},later);
 assert.equal(c().level,3);assert.equal(c().escalations[0].status,'PENDING_ACK');
 assert.throws(()=>run(s,'OWNER','ACK',{},later),{status:403});
 const past=c().escalations[0].due;
 s=run(s,'OWNER','TIMEOUT_ESCALATION',{},past);
 assert.equal(c().escalations[0].status,'TIMED_OUT');assert.equal(c().escalations[1].to,3);
 s=run(s,'EXECUTIVE','ACK',{},past);assert.equal(c().escalations[1].status,'ACKNOWLEDGED');
});
test('UTC expiry strictly enforced without trusting client clock',()=>{
 assert.equal(deadlinePassed(due,due),true);assert.equal(activeReservation({status:'RESERVED',expiresAt:due},time),true);assert.equal(activeReservation({status:'RESERVED',expiresAt:due},later),false);
 assert.throws(()=>dueDate('2026-12-06T09:00',time),{status:400});assert.throws(()=>dueDate(time,time),{status:400});
});
test('HTTP pending assignment does not leak case; acknowledged grant permits work; revoke removes access',async t=>{
 const server=createDemoHttp({dbPath:':memory:',seed:seed()});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port+'/api/';
 const req=(p,token,body)=>fetch(base+p,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})}});
 const login=async role=>(await(await req('session',null,{role})).json()).token;
 const owner=await login('OWNER'),target=await login('PRODUCTION_ASSESSOR');
 const cmd=async(token,action,extra)=>{const snap=await(await req('snapshot',owner)).json(),c=snap.cases.find(c=>c.id===id);return req('command',token,{action,caseId:id,revision:c.revision,expectedRevision:snap.revision,reason:'Governance demo',...extra})};
 assert.equal((await req('trace/'+id,target)).status,404);
 let r=await cmd(owner,'DELEGATE',{actorId:PERSONAS.PRODUCTION_ASSESSOR.id,due:new Date(Date.now()+3600000).toISOString()});assert.equal(r.status,200,await r.clone().text());
 assert.equal((await req('trace/'+id,target)).status,404);
 const pending=(await(await req('workspace',target)).json()).pendingAssignments;assert.equal(pending.length,1);
 r=await cmd(target,'ACK_ASSIGNMENT',{assignmentId:pending[0].assignmentId});assert.equal(r.status,200,await r.clone().text());assert.equal((await req('trace/'+id,target)).status,200);
 r=await cmd(owner,'REVOKE_ASSIGNMENT',{assignmentId:pending[0].assignmentId});assert.equal(r.status,200,await r.clone().text());assert.equal((await req('trace/'+id,target)).status,404);
});
