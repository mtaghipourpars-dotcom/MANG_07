import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createStore} from '../server/uvm-v3/store.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
import {knowledgeForCase,reviewKnowledge} from '../server/uvm-v3/knowledge.mjs';

const CASE='C-FAT-01';
function assess(s){
 const act=(who,action,extra={})=>s.command({action,caseId:CASE,revision:s.trace(CASE).case.revision,expectedRevision:s.snapshot().revision,reason:'WP03 educational knowledge scenario',...extra},PERSONAS[who]);
 act('EXPERT','REPORT');act('OWNER','SCOPE');act('ASSESSOR','ASSESS',{criteria:{completion:6,delivery:6,receipt:6,urgency:6,scope:6}});
 act('ASSESSOR','ADDITIONAL_INFO',{text:'Quality reviewed',approved:true,evidence:'WP03-Q'});act('FINANCE','ADDITIONAL_INFO',{text:'Finance reviewed',approved:true,evidence:'WP03-F'});
 return act;
}
function review(store,patch={}){
 const s=store.read(),c=s.cases.find(c=>c.id===CASE);
 return {caseId:CASE,lessonKey:'legacy:LEGACY-S000325-7',solutionId:'S-ALTERNATE',verdict:'ACCEPTED',rationale:'Prior FAT review applies',applicationPlan:'Review capacity and track one residual day',revision:c.revision,expectedRevision:s.revision,...patch};
}
test('previous verified knowledge is advisory, explicitly reviewed and frozen with the selected decision',()=>{
 const store=createStore();try{
 const s=createDemoService(store),act=assess(s);
 const k=knowledgeForCase(store,PERSONAS.OWNER,CASE);
 assert.ok(k.candidates.some(x=>x.key==='legacy:LEGACY-S000325-7'&&x.matchReasons.includes('TOPIC_FAT_NOT_IDENTITY')));
 assert.throws(()=>reviewKnowledge(store,PERSONAS.EXPERT,review(store)),/role/);
 assert.throws(()=>reviewKnowledge(store,PERSONAS.OWNER,review(store,{applicationPlan:''})),/requires/);
 assert.throws(()=>reviewKnowledge(store,PERSONAS.OWNER,review(store,{lessonKey:'legacy:FALSE'})),/not available/);
 assert.throws(()=>reviewKnowledge(store,{id:'OTHER',role:'OWNER',unit:'OUTSIDE'},review(store)),/not found/);
 const initial=review(store);
 const perf=s.performance('P-DEMO-01'),opts=s.options(CASE);
 let after=reviewKnowledge(store,PERSONAS.OWNER,initial);
 assert.equal(after.reviews.length,1);assert.equal(after.reviews[0].verdict,'ACCEPTED');assert.equal(after.reviews[0].applicationPlan,initial.applicationPlan);
 assert.throws(()=>reviewKnowledge(store,PERSONAS.OWNER,initial),/Stale/);
 assert.deepEqual(s.performance('P-DEMO-01'),perf);assert.deepEqual(s.options(CASE),opts);
 assert.throws(()=>store.transact(store.read().revision,d=>{d.cases.find(x=>x.id===CASE).knowledgeReviews[0].verdict='REJECTED';return d;}),/cannot be rewritten/);
 // A rejected review on another option must not enter the selected decision.
 reviewKnowledge(store,PERSONAS.OWNER,review(store,{solutionId:'S-EXPEDITE',verdict:'REJECTED',rationale:'Different remedy',applicationPlan:null}));
 assert.throws(()=>act('OWNER','APPROVE',{solutionId:'S-TRANSFER',scoreException:'not allowed'}),/not feasible/);
 act('OWNER','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'WP03 selected after human review'});
 const approval=s.trace(CASE).case.approval;
 assert.equal(approval.knowledgeReviews.length,1);assert.equal(approval.knowledgeReviews[0].lessonKey,initial.lessonKey);
 assert.equal(approval.knowledgeReviews[0].verdict,'ACCEPTED');
 assert.equal(knowledgeForCase(store,PERSONAS.OWNER,CASE).metrics.approvedAcceptedCount,1);
 assert.equal(knowledgeForCase(store,PERSONAS.OWNER,CASE).metrics.valueAttributedToLesson,null);
 assert.throws(()=>reviewKnowledge(store,PERSONAS.OWNER,review(store)),/current assessment/);
 act('OWNER','RESERVE');act('EXPERT','EXECUTE');act('EXPERT','OBSERVE',{observation:{evidence:'WP03-OBS',remainingDelayDays:1}});
 assert.equal(knowledgeForCase(store,PERSONAS.OWNER,CASE).metrics.verifiedOutcome,null);
 act('FINANCE','VERIFY',{accepted:true,evidence:'WP03-VERIFIED'});
 assert.equal(knowledgeForCase(store,PERSONAS.OWNER,CASE).metrics.verifiedOutcome.remainingDelayDays,1);
 assert.equal(knowledgeForCase(store,PERSONAS.OWNER,CASE).metrics.recurrenceReduction,null);
 }finally{store.close()}
});
test('reset archives prior lesson provenance and makes only reviewed applicable source reusable after restart',t=>{
 const dir=mkdtempSync(join(tmpdir(),'wp03-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const path=join(dir,'db.sqlite');let store=createStore(path);
 const s=createDemoService(store),act=assess(s);
 act('OWNER','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'wp03'});
 act('OWNER','RESERVE');act('EXPERT','EXECUTE');act('EXPERT','OBSERVE',{observation:{evidence:'WP03-OBS',remainingDelayDays:1}});act('FINANCE','VERIFY',{accepted:true,evidence:'WP03-VERIFY'});
 act('EXPERT','LEARN',{lesson:{id:'WP03-L',title:'Prior learning',text:'Keep one residual day',applicability:'Alternate FAT'}});
 act('OWNER','REVIEW_LESSON',{lessonId:'WP03-L',accepted:true});act('OWNER','CLOSE');act('OWNER','REOPEN');
 assert.ok(knowledgeForCase(store,PERSONAS.OWNER,CASE).candidates.some(x=>x.key==='live:WP03-L'));
 const before=store.read();store.reset(before.revision);assert.equal(store.read().lessons.length,0);store.close();
 // Simulate a pre-WP03 database: immutable history exists, archive table did not.
 const raw=new DatabaseSync(path);raw.exec('DROP TABLE reset_lessons');raw.close();store=createStore(path);
 const rows=store.resetLessons();assert.equal(rows.length,1);assert.equal(rows[0].lesson.id,'WP03-L');assert.equal(rows[0].observation.remainingDelayDays,1);assert.equal(rows[0].verification.accepted,true);
 const k=knowledgeForCase(store,PERSONAS.OWNER,CASE);
 assert.ok(k.candidates.some(x=>x.key==='reset:'+rows[0].id&&x.matchReasons.includes('SAME_RESOURCE')));
 const s2=createDemoService(store);assess(s2);const result=reviewKnowledge(store,PERSONAS.OWNER,review(store,{lessonKey:'reset:'+rows[0].id,verdict:'REJECTED',rationale:'Current capacity differs'}));
 assert.equal(result.reviews[0].verdict,'REJECTED');assert.equal(result.reviews[0].applicationPlan,null);
 store.close();
});
