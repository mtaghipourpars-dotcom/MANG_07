import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeSeed,demo} from '../server/uvm-v3/seed.mjs';
import {createDemoHttp} from '../server/uvm-v3/http.mjs';
import {getScope,workspace,projectSnapshot,authorizeCommand} from '../server/uvm-v3/access.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
function seed(){
 const s=makeSeed();
 // Two projects intentionally outside QUALITY resource and case scope, still inside full portfolio.
 for(const op of s.operations.filter(o=>['P-DEMO-02','P-DEMO-03'].includes(o.projectId)))op.resourceIds=op.resourceIds.filter(id=>!['R-FAT','R-FAT-ALT','R-QA','R-METHOD'].includes(id));
 const o=s.operations.find(x=>x.id==='OP-03-MFG');
 s.issues.push(demo({id:'HIDDEN-ISSUE',projectId:o.projectId,operationId:o.id,resourceId:'R-WIND',title:'Restricted issue',delayDays:1,unit:'PRODUCTION'}));
 s.cases.push(demo({id:'HIDDEN-CASE',issueId:'HIDDEN-ISSUE',commitmentIds:['C3-COMP','C3-DEL','C3-CASH'],solutionIds:[],state:'DRAFT',revision:0,level:1,unit:'PRODUCTION'}));
 // Another department's case on a visible project must remain hidden.
 s.issues.push(demo({id:'RESTRICTED-ON-VISIBLE',projectId:'P-DEMO-01',operationId:'OP-01-FAT',resourceId:'R-FAT',title:'Restricted cross-unit issue',delayDays:0,unit:'PROCUREMENT'}));
 s.cases.push(demo({id:'RESTRICTED-CASE',issueId:'RESTRICTED-ON-VISIBLE',commitmentIds:['C1-CASH'],solutionIds:[],state:'DRAFT',revision:0,level:1,unit:'PROCUREMENT'}));
 return s;
}
test('four workplaces and three distinct cartables; assignments grant explicit access',()=>{
 const s=seed(), roles=['EXPERT','OWNER','ASSESSOR','EXECUTIVE'];
 const ws=roles.map(r=>workspace(s,PERSONAS[r]));
 assert.equal(new Set(ws.map(x=>x.workspace)).size,4);assert.equal(new Set(ws.map(x=>x.cartable)).size,3);
 assert.deepEqual(ws.map(x=>x.level),[1,2,2,3]);
 const actor=PERSONAS.EXPERT;
 assert.ok(!getScope(s,actor).caseIds.has('HIDDEN-CASE'));
 s.cases.find(c=>c.id==='HIDDEN-CASE').assignments=[{actorId:actor.id,status:'PENDING'}];
 assert.ok(!getScope(s,actor).caseIds.has('HIDDEN-CASE'));
 s.cases.find(c=>c.id==='HIDDEN-CASE').assignments[0].status='ACKNOWLEDGED';
 const scope=getScope(s,actor);assert.ok(scope.caseIds.has('HIDDEN-CASE'));assert.ok(scope.projectIds.has('P-DEMO-03'));
 const view=projectSnapshot(s,scope);assert.ok(view.cases.some(c=>c.id==='HIDDEN-CASE'));
});
test('all HTTP reads and mutation responses enforce server session scope, donor blocker preserved',async t=>{
 const server=createDemoHttp({dbPath:':memory:',seed:seed()});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port;
 const req=(p,token,b)=>fetch(base+p,{...(b?{method:'POST',body:JSON.stringify(b)}:{}),headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})}});
 const login=async role=>(await (await req('/api/session',null,{role})).json()).token;
 const ex=await login('EXPERT'),exec=await login('EXECUTIVE');
 assert.equal((await req('/api/workspace')).status,401);assert.equal((await req('/api/snapshot','forged-token')).status,401);
 const snap=await (await req('/api/snapshot',ex)).json();
 assert.ok(!snap.projects.some(p=>p.id==='P-DEMO-03'));
 assert.ok(!snap.cases.some(c=>c.id==='HIDDEN-CASE'));assert.ok(!snap.issues.some(i=>i.id==='HIDDEN-ISSUE'));
 assert.ok(!snap.postings.some(p=>p.projectId==='P-DEMO-03'));
 const perf=await (await req('/api/performance',ex)).json();
 assert.equal(perf.length,snap.projects.length);assert.ok(perf.some(p=>p.ac===95));
 const g=await (await req('/api/graph',ex)).json();
 assert.ok(!g.operations.some(o=>o.projectId==='P-DEMO-03'));assert.ok(!g.commitments.some(c=>c.projectId==='P-DEMO-03'));
 for(const r of g.keyResources)assert.ok(!r.projectIds.includes('P-DEMO-03'));
 const alerts=await (await req('/api/alerts',ex)).json();assert.ok(!alerts.some(a=>a.projectId==='P-DEMO-03'));
 for(const p of ['/api/performance/P-DEMO-03','/api/trace/HIDDEN-CASE','/api/options/HIDDEN-CASE','/api/trace-by/issue/HIDDEN-ISSUE','/api/trace-by/commitment/C3-CASH'])assert.equal((await req(p,ex)).status,404,p);
 for(const p of ['/api/performance/P-DEMO-03','/api/trace/HIDDEN-CASE','/api/options/HIDDEN-CASE','/api/trace-by/issue/HIDDEN-ISSUE','/api/trace-by/commitment/C3-CASH'])assert.equal((await req(p,exec)).status,200,p);
 const paths=await (await req('/api/trace-by/commitment/C1-CASH',ex)).json();
 assert.deepEqual(paths.map(x=>x.case.id),['C-FAT-01']);
 assert.equal((await req('/api/trace/RESTRICTED-CASE',ex)).status,404);
 const options=await (await req('/api/options/C-FAT-01',ex)).json();
 const transfer=options.find(o=>o.id==='S-TRANSFER');
 assert.equal(transfer.feasibility.status,'BLOCKED');assert.equal(transfer.feasibility.gate,'BLOCKED_DONOR');
 assert.ok(!JSON.stringify(transfer).includes('C2-DEL'));assert.ok(!JSON.stringify(transfer).includes('P-DEMO-02'));assert.ok(transfer.feasibility.comparison.restrictedDonorCount>0);
 const forged=await req('/api/command',ex,{action:'APPROVE',caseId:'C-FAT-01',revision:0,actor:{role:'EXECUTIVE'},reason:'forgery'});assert.equal(forged.status,403);
 const hidden=await req('/api/command',ex,{action:'REPORT',caseId:'HIDDEN-CASE',revision:0,reason:'outside'});assert.equal(hidden.status,404);
 const result=await (await req('/api/command',ex,{action:'REPORT',caseId:'C-FAT-01',revision:0,expectedRevision:snap.revision,reason:'in-scope'})).json();
 assert.ok(!result.projects.some(p=>p.id==='P-DEMO-03'));assert.ok(!result.cases.some(c=>c.id==='HIDDEN-CASE'));
 const full=await (await req('/api/snapshot',exec)).json();assert.ok(full.cases.some(c=>c.id==='HIDDEN-CASE'));
});
test('registration and top-down entries cannot inject unrelated projects or units',()=>{
 const s=seed(),owner=getScope(s,PERSONAS.OWNER), executive=getScope(s,PERSONAS.EXECUTIVE);
 const base={action:'REGISTER_ISSUE',caseId:'X',unit:'PRODUCTION',issue:{projectId:'P-DEMO-01',operationId:'OP-01-FAT',resourceId:'R-FAT'}};
 assert.throws(()=>authorizeCommand(s,owner,base),{status:403});
 assert.throws(()=>authorizeCommand(s,owner,{...base,unit:'QUALITY',issue:{projectId:'P-DEMO-03',operationId:'OP-03-MFG',resourceId:'R-WIND'}}),{status:404});
 assert.throws(()=>authorizeCommand(s,executive,{action:'OPEN_COMMITMENT',commitmentId:'C3-CASH',issueId:'I-FAT-01'}),{status:403});
});
