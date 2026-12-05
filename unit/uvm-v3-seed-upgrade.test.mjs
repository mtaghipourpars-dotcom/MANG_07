import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createStore} from '../server/uvm-v3/store.mjs';
import {makeSeed} from '../server/uvm-v3/seed.mjs';
function priorSeed(){
 const s=makeSeed(),ids=new Set(['P-DEMO-01','P-DEMO-02','P-DEMO-03']);
 const ops=new Set(s.operations.filter(r=>ids.has(r.projectId)).map(r=>r.id));
 const keep={products:x=>!x.id.startsWith('REF-PRODUCT-'),projects:x=>ids.has(x.id),wbs:x=>ids.has(x.projectId),orders:x=>ids.has(x.projectId),operations:x=>ops.has(x.id),confirmations:x=>ops.has(x.operationId),postings:x=>ids.has(x.projectId),resources:x=>!x.id.startsWith('R-P-'),dependencies:x=>ops.has(x.from)&&ops.has(x.to),commitments:x=>ids.has(x.projectId),issues:x=>x.id==='I-FAT-01',solutions:x=>x.issueId==='I-FAT-01',cases:x=>x.id==='C-FAT-01',events:()=>false,reservations:()=>false,lessons:()=>false};
 return Object.fromEntries(Object.entries(s).map(([k,v])=>[k,v.filter(keep[k]).map(x=>({...x,snapshot_id:'pvpt-uvm-v3-seed-1'}))]));
}
test('existing demo seed upgrades atomically, keeps user event, and is idempotent',t=>{
 const dir=mkdtempSync(join(tmpdir(),'pvpt-upgrade-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const db=join(dir,'v3.sqlite');
 let store=createStore(db,priorSeed());store.transact(0,s=>{s.events.push({id:'USER-QA-1',caseId:'C-FAT-01',action:'QA'})});const before=store.read();store.close();
 store=createStore(db);const after=store.read();assert.equal(after.revision,2);assert.equal(after.projects.length,makeSeed().projects.length);assert.deepEqual(after.events,before.events);assert.deepEqual(after.cases.find(c=>c.id==='C-FAT-01'),before.cases[0]);assert.equal(store.history().at(-1).meta.action,'SEED_UPGRADE');store.close();
 store=createStore(db);assert.equal(store.read().revision,2);store.close();
});
