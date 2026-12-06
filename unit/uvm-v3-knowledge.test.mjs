import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createStore} from '../server/uvm-v3/store.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {createDemoHttp} from '../server/uvm-v3/http.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
test('historical lesson exactly preserved, distinct from live and survives reset and restart',t=>{
 const dir=mkdtempSync(join(tmpdir(),'pvpt-knowledge-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const path=join(dir,'db.sqlite');
 let db=createStore(path);const old=db.historicalLessons();assert.equal(old.length,1);assert.equal(db.read().lessons.length,0);
 const l=old[0]; assert.equal(l.legacy.scenario_id,'S000325');assert.equal(l.legacy.decision_revision,4);assert.equal(l.legacy.observation_revision,6);assert.equal(l.legacy.close_revision,7);assert.equal(l.text,l.legacy.text);assert.equal(l.applicability,l.legacy.applicability);assert.equal(l.source_sha256,createHash('sha256').update(readFileSync(new URL('../'+l.source_reference,import.meta.url))).digest('hex'));
 const replay=JSON.parse(readFileSync(new URL('../DEV/board-demo/evidence/board-replay-evidence.json',import.meta.url),'utf8'));
 assert.equal(replay.final.lessons.length,1);assert.equal(replay.final.lessons[0].text,l.text);assert.equal(replay.final.lessons[0].applicability,l.applicability);
 db.reset(0);db.close();db=createStore(path);assert.deepEqual(db.historicalLessons(),old);db.close();
});
test('failure observation generates an independently reviewed lesson, links survive reopen/restart and search',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'pvpt-learn-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const path=join(dir,'db.sqlite');let db=createStore(path);const s=createDemoService(db),id='C-FAT-01';
 const act=(who,action,extra={})=>s.command({action,caseId:id,revision:s.trace(id).case.revision,expectedRevision:s.snapshot().revision,reason:'Audit training scenario',...extra},PERSONAS[who]);
 act('EXPERT','REPORT');act('OWNER','SCOPE');act('ASSESSOR','ASSESS',{criteria:{completion:6,delivery:6,receipt:6,urgency:6,scope:6}});
 act('ASSESSOR','ADDITIONAL_INFO',{text:'Quality reviewed',approved:true,evidence:'QA-Q'});act('FINANCE','ADDITIONAL_INFO',{text:'Finance reviewed',approved:true,evidence:'QA-F'});
 act('OWNER','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'Educational decision'});
 act('OWNER','RESERVE');act('EXPERT','EXECUTE');assert.throws(()=>act('EXPERT','LEARN',{lesson:{id:'L-A',title:'Test',text:'Test'}}));
 act('EXPERT','OBSERVE',{observation:{evidence:'QA-FAIL',remainingDelayDays:3}});assert.throws(()=>act('EXPERT','LEARN',{lesson:{id:'L-A',title:'Test',text:'Test'}}));
 act('FINANCE','VERIFY',{accepted:true,evidence:'QA-VERIFIED-FAILED-OUTCOME'});
 assert.equal(s.currentGraph().commitments.find(c=>c.id==='C1-CASH').forecastFinish,35);
 act('EXPERT','LEARN',{lesson:{id:'L-FAIL-AUDIT',title:'Failure of alternate FAT',text:'No days recovered; retain residual risk.',applicability:'Only if alternate capacity causes no recovery.'}});
 assert.equal(s.trace(id).lessons[0].status,'PROPOSED');assert.throws(()=>act('OWNER','CLOSE'));
 act('OWNER','REVIEW_LESSON',{lessonId:'L-FAIL-AUDIT',accepted:true});act('OWNER','CLOSE');act('OWNER','REOPEN');assert.equal(s.trace(id).lessons[0].status,'VERIFIED');assert.equal(s.trace(id).lessons[0].commitmentIds.length,4);db.close();
 const server=createDemoHttp({dbPath:path});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base='http://127.0.0.1:'+server.address().port+'/api/';
 const unauth=await fetch(base+'knowledge');assert.equal(unauth.status,401);
 const token=(await (await fetch(base+'session',{method:'POST',body:JSON.stringify({role:'EXECUTIVE'})})).json()).token;
 const get=async x=>{const r=await fetch(base+x,{headers:{authorization:'Bearer '+token}});assert.equal(r.status,200);return r.json()};
 const archived=await get('knowledge?q=S000325');assert.equal(archived.historical.length,1);assert.equal(archived.live.length,0);
 for(const [by,id] of [['case','C-FAT-01'],['project','P-DEMO-01'],['issue','I-FAT-01'],['resource','R-FAT'],['commitment','C1-CASH']]){
  const r=await get('knowledge?by='+by+'&id='+id);assert.equal(r.live[0].id,'L-FAIL-AUDIT');assert.equal(r.historical.length,0);
 }
 const both=await get('knowledge?q=FAT');assert.equal(both.live.length,1);assert.equal(both.historical.length,1);
 const html=await (await fetch(base.replace('/api/',''))).text();assert.match(html,/id="historicalLessons"/);assert.match(html,/id="relatedLessons"/);
});
