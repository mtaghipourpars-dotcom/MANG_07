import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDemoHttp} from '../server/uvm-v3/http.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('D4 integration: calculated risk investigation, verified knowledge and recommendation HTTP boundaries',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'pvpt-cycle-qa-'));const server=createDemoHttp({dbPath:join(dir,'database.sqlite')});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});t.after(()=>new Promise(r=>server.close(()=>{rmSync(dir,{recursive:true,force:true});r()})));
 const base='http://127.0.0.1:'+server.address().port+'/api/';
 async function req(path,token,body){const r=await fetch(base+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,payload:await r.json()};}
 assert.equal((await req('knowledge/case/C-FAT-01')).status,401);
 const token=(await req('session',null,{role:'EXECUTIVE'})).payload.token;
 const expert=(await req('session',null,{role:'EXPERT'})).payload.token;
 const snap=(await req('snapshot',token)).payload;
 const forecast=(await req('forecast/P-DEMO-01',token));assert.equal(forecast.status,200);
 const k=await req('knowledge/case/C-FAT-01',token);assert.equal(k.status,200);assert.ok(k.payload.candidates.some(x=>x.key==='legacy:LEGACY-S000325-7'&&x.matchReasons.includes('TOPIC_FAT_NOT_IDENTITY')));
 const before=(await req('graph',token)).payload.commitments.find(c=>c.id==='C-TOPDOWN-01');assert.equal(before.status,'AT_RISK');
 const body={commitmentId:before.id,reason:'Independent QA top-down',expectedRevision:snap.revision};
 assert.equal((await req('topdown/open',expert,body)).status,403);
 const opening=await req('topdown/open',token,body);assert.equal(opening.status,200);assert.equal(opening.payload.created,true);
 const repeat=await req('topdown/open',token,body);assert.equal(repeat.status,200);assert.equal(repeat.payload.created,false);assert.equal(repeat.payload.caseId,opening.payload.caseId);
 const changed=(await req('snapshot',token)).payload;assert.equal(changed.cases.filter(c=>c.commitmentIds.includes(before.id)).length,1);
 const after=(await req('graph',token)).payload.commitments.find(c=>c.id===before.id);assert.equal(after.forecastFinish,before.forecastFinish);
 const choices=[...new Set(changed.cases.filter(c=>c.solutionIds?.length).map(c=>c.id))].slice(0,2);assert.equal(choices.length,2);
 const p=await req('portfolio/optimize',token,{caseIds:choices,fundingBudget:100});assert.equal(p.status,200,JSON.stringify(p.payload));assert.deepEqual((await req('snapshot',token)).payload,changed);
});
