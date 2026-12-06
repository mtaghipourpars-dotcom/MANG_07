import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDemoHttp} from '../server/uvm-v3/http.mjs';
test('three-cycle HTTP: performance -> intervention -> reuse prior knowledge -> approved decision -> verified performance',async t=>{
 const server=createDemoHttp({dbPath:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port+'/api/', tokens={};
 async function req(path,who='EXECUTIVE',body){if(!tokens[who])tokens[who]=(await (await fetch(base+'session',{method:'POST',body:JSON.stringify({role:who})})).json()).token;
  return fetch(base+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+tokens[who],'content-type':'application/json'},body:body?JSON.stringify(body):undefined});}
 async function ok(path,who,body){const res=await req(path,who,body);const j=await res.json();assert.ok(res.ok,JSON.stringify(j));return j;}
 const id='C-FAT-01';const original=await ok('performance/P-DEMO-01');assert.equal(original.ac,95);
 const bundle=await ok('portfolio/optimize','EXECUTIVE',{caseIds:[id],fundingBudget:2});assert.ok(bundle.recommendation);
 const before=await ok('knowledge/case/'+id);assert.ok(before.candidates.some(l=>l.key==='legacy:LEGACY-S000325-7'));assert.equal(before.mayReview,false);
 async function act(role,action,extra={}){const snap=await ok('snapshot',role);const c=snap.cases.find(x=>x.id===id);return ok('command',role,{action,caseId:id,revision:c.revision,expectedRevision:snap.revision,reason:'three-cycle synthetic integration',...extra})}
 await act('EXPERT','REPORT');await act('OWNER','SCOPE');await act('ASSESSOR','ASSESS',{criteria:{completion:6,delivery:6,receipt:6,urgency:6,scope:6}});
 await act('ASSESSOR','ADDITIONAL_INFO',{text:'Quality',approved:true,evidence:'INTEGRATION-Q'});await act('FINANCE','ADDITIONAL_INFO',{text:'Finance',approved:true,evidence:'INTEGRATION-F'});
 const k=await ok('knowledge/case/'+id,'OWNER');assert.equal(k.mayReview,true);
 const r=await ok('knowledge/review','OWNER',{caseId:id,lessonKey:'legacy:LEGACY-S000325-7',solutionId:'S-ALTERNATE',verdict:'ACCEPTED',rationale:'Same FAT topic, verify availability',applicationPlan:'Verify qualification and reserve alternate capacity',revision:k.caseRevision,expectedRevision:k.snapshotRevision});assert.equal(r.reviews.length,1);
 assert.equal((await ok('performance/P-DEMO-01')).ac,95);
 await act('OWNER','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'Educational evidence'});const trace=await ok('trace/'+id);assert.equal(trace.case.approval.knowledgeReviews[0].verdict,'ACCEPTED');
 await act('OWNER','RESERVE');await act('EXPERT','EXECUTE');await act('EXPERT','OBSERVE',{observation:{evidence:'INTEGRATION-OBS',remainingDelayDays:1,postings:[{id:'INTEGRATION-POST',projectId:'P-DEMO-01',wbsId:'WBS-01',orderId:'ORD-01',amount:2,date:'2026-12-01'}]}});
 assert.equal((await ok('performance/P-DEMO-01')).ac,95);
 await act('FINANCE','VERIFY',{accepted:true,evidence:'INTEGRATION-VERIFY'});assert.equal((await ok('performance/P-DEMO-01')).ac,97);
 const after=await ok('knowledge/case/'+id);assert.equal(after.metrics.approvedAcceptedCount,1);assert.equal(after.metrics.verifiedOutcome.remainingDelayDays,1);assert.equal(after.metrics.valueAttributedToLesson,null);
 const f=await ok('forecast/P-DEMO-01');assert.ok(f.length>=2);

 const deny=await req('portfolio/optimize','EXPERT',{caseIds:[id],fundingBudget:2});assert.equal(deny.status,403);
});
