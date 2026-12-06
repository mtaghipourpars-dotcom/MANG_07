import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createStore} from '../server/uvm-v3/store.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {createDemoHttp} from '../server/uvm-v3/http.mjs';
import {openRiskInvestigation,confirmRiskCause} from '../server/uvm-v3/topdown.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
const target='C-TOPDOWN-01', owner=PERSONAS.OWNER, expert=PERSONAS.EXPERT;
const cmd={commitmentId:target,expectedRevision:0,reason:'Investigate measured schedule discrepancy'};
test('Top-down opening uses calculated risk, preserves unknown cause and is idempotent',()=>{
 const db=createStore();try{const svc=createDemoService(db);
 const before=svc.currentGraph().commitments.find(c=>c.id===target);
 assert.equal(before.status,'AT_RISK');assert.equal(before.late,1);
 assert.throws(()=>openRiskInvestigation(db,svc,expert,cmd),{status:403});
 assert.throws(()=>openRiskInvestigation(db,svc,owner,{...cmd,commitmentId:'C3-CASH'}),{code:'NOT_AT_RISK'});
 assert.throws(()=>openRiskInvestigation(db,svc,owner,{...cmd,expectedRevision:1}),{code:'STALE_REVISION'});
 const result=openRiskInvestigation(db,svc,owner,cmd);
 assert.equal(result.created,true);assert.equal(result.caseId,'TD:'+target);
 const trace=svc.trace(result.caseId);
 assert.equal(trace.issue.resourceId,null);assert.equal(trace.issue.delayDays,null);assert.equal(trace.issue.causeStatus,'UNCONFIRMED');
 assert.deepEqual(trace.issue.riskEvidence,{kind:'CALCULATED_COMMITMENT_RISK',snapshotRevision:0,asOf:'2026-12-01',commitmentId:target,dueDay:42,forecastFinish:43,late:1,status:'AT_RISK'});
 assert.equal(trace.case.state,'REPORTED');assert.equal(trace.events[0].action,'OPEN_RISK_INVESTIGATION');
 // The observation is not another source of delay.
 assert.deepEqual(svc.currentGraph().commitments.find(c=>c.id===target),before);
 assert.equal(svc.traceBy('commitment',target)[0].case.id,svc.traceBy('issue',trace.issue.id)[0].case.id);
 assert.deepEqual(openRiskInvestigation(db,svc,owner,cmd),{created:false,caseId:result.caseId,revision:1});
 assert.equal(db.read().cases.filter(c=>c.id===result.caseId).length,1);assert.equal(db.read().revision,1);
 assert.throws(()=>svc.command({action:'ADD_SOLUTION',caseId:result.caseId,revision:1,reason:'bad',solution:{id:'BAD',title:'bad',issueId:trace.issue.id,cost:1,recoveryDays:1}},owner),{code:'CAUSE_REQUIRED'});
 }finally{db.close()}
});
test('Confirm cause on same case requires evidence and upstream operation/resource pair; persists restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pvpt-topdown-')),path=join(dir,'test.sqlite');let db=createStore(path);
 try{let svc=createDemoService(db);const initial=openRiskInvestigation(db,svc,owner,cmd),caseId=initial.caseId;
 const input={caseId,revision:1,expectedRevision:1,operationId:'OP-P-1395-FAT',resourceId:'R-P-THERMAL-TEST',delayDays:2,evidence:'WP01 synthetic exercise measured downtime',reason:'Confirm documented upstream cause'};
 assert.throws(()=>confirmRiskCause(db,expert,input),{status:403});
 assert.throws(()=>confirmRiskCause(db,owner,{...input,evidence:''}),{status:400});
 assert.throws(()=>confirmRiskCause(db,owner,{...input,operationId:'OP-P-1395-SHIP',resourceId:'R-P-THERMAL-TEST'}),{code:'INVALID_LINK'});
 assert.throws(()=>confirmRiskCause(db,owner,{...input,resourceId:'R-FAT'}),{code:'INVALID_LINK'});
 const result=confirmRiskCause(db,owner,input);
 assert.equal(result.caseId,caseId);
 let trace=svc.trace(caseId);assert.equal(trace.case.state,'SCOPED');assert.equal(trace.issue.causeStatus,'CONFIRMED');assert.equal(trace.issue.causeEvidence,input.evidence);assert.equal(trace.case.revision,2);
 assert.equal(trace.case.commitmentIds.includes('C-P-1395-CASH'),true);
 assert.equal(svc.currentGraph().commitments.find(c=>c.id===target).late,3);
 assert.throws(()=>confirmRiskCause(db,owner,{...input,revision:2,expectedRevision:2}),{code:'INVALID_STATE'});
 db.close();db=createStore(path);svc=createDemoService(db);trace=svc.trace(caseId);assert.equal(trace.issue.causeEvidence,input.evidence);assert.equal(trace.events.at(-1).action,'CONFIRM_RISK_CAUSE');assert.equal(trace.case.commitmentIds.includes(target),true);
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
});
test('Top-down localhost HTTP uses persona permissions; no fake client risk',async t=>{
 const server=createDemoHttp({dbPath:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port+'/api/';
 const session=async role=>(await (await fetch(base+'session',{method:'POST',body:JSON.stringify({role})})).json()).token;
 const post=(path,token,body)=>fetch(base+path,{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify(body)});
 const get=(path,token)=>fetch(base+path,{headers:{authorization:'Bearer '+token}});
 const o=await session('OWNER'),e=await session('EXPERT');
 assert.equal((await post('topdown/open',e,cmd)).status,403);
 assert.equal((await post('topdown/open',o,{...cmd,commitmentId:'C3-CASH',late:99})).status,409);
 const result=await post('topdown/open',o,cmd);assert.equal(result.status,200);const body=await result.json();
 const trace=await (await get('trace/'+encodeURIComponent(body.caseId),o)).json();assert.equal(trace.issue.causeStatus,'UNCONFIRMED');
 assert.equal((await get('graph',o)).status,200);
 const html=await (await fetch(base.replace('/api/',''))).text();assert.match(html,/topdownOpen/);assert.match(html,/confirmRiskCause/);
});
