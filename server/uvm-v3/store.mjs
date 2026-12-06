import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {makeSeed, demo, SEED_VERSION} from './seed.mjs';
import {freezeForecast} from './forecast-version.mjs';

export class StoreError extends Error {
  constructor(message, status=422, code='INVALID_MODEL') { super(message); this.name='StoreError'; this.status=status; this.code=code; }
}

const TABLES = {
  products: [],
  projects: [['productId','products',true]],
  wbs: [['projectId','projects',true],['parentId','wbs',false]],
  orders: [['projectId','projects',true],['wbsId','wbs',true]],
  resources: [],
  operations: [['projectId','projects',true],['wbsId','wbs',true],['orderId','orders',true]],
  confirmations: [['operationId','operations',true],['reversalOf','confirmations',false]],
  postings: [['projectId','projects',true],['wbsId','wbs',true],['orderId','orders',true],['reversalOf','postings',false]],
  dependencies: [['from','operations',true],['to','operations',true]],
  commitments: [['projectId','projects',true],['operationId','operations',true]],
  issues: [['projectId','projects',true],['resourceId','resources',false],['operationId','operations',false]],
  solutions: [['issueId','issues',true],['resourceId','resources',false],['donorCommitmentId','commitments',false]],
  cases: [['issueId','issues',true],['selectedSolutionId','solutions',false]],
  events: [['caseId','cases',false]],
  reservations: [['caseId','cases',true],['resourceId','resources',true]],
  lessons: [['caseId','cases',true],['issueId','issues',false],['resourceId','resources',false]]
};
export const COLLECTIONS=Object.freeze(Object.keys(TABLES));
const LINKS=[
  ['operation_resources','operations','resourceIds','resources'],
  ['case_commitments','cases','commitmentIds','commitments'],
  ['case_solutions','cases','solutionIds','solutions'],
  ['lesson_commitments','lessons','commitmentIds','commitments'],
  ['case_lessons','cases','lessonIds','lessons']
];
const IMMUTABLE = ['products','confirmations','postings','events'];
const SOURCE_CLASSES=new Set(['PUBLIC_VERIFIED','INTERNAL_VERIFIED','USER_APPROVED_ASSUMPTION','DEMO_SYNTHETIC','UNKNOWN']);
const quoted = name => '"' + name + '"'; // internal, fixed schema identifiers only
const fail=(msg)=>{throw new StoreError(msg);};
const copy = obj => JSON.parse(JSON.stringify(obj));
function canonicalSnapshot(snapshot) {
  if (!snapshot || typeof snapshot!=='object') fail('Snapshot object required');
  const out={};
  for(const col of COLLECTIONS) {
    if(!Array.isArray(snapshot[col]))fail('Missing collection '+col);
    out[col]=snapshot[col].map(item=>{
      if(!item || typeof item!=='object' || Array.isArray(item))fail('Invalid row: '+col);
      const row=copy(item);
      // New educational events/commands may supply camelCase dataClass; normalize and mark source.
      const cls=row.data_class??row.dataClass??'DEMO_SYNTHETIC';
      if(!SOURCE_CLASSES.has(cls))fail('Unknown provenance class: '+cls);
      if(cls==='PUBLIC_VERIFIED'&&col!=='products')fail('Public catalogue cannot establish project facts: '+col);
      if(cls==='INTERNAL_VERIFIED')fail('Demo storage cannot import internal verified records');
      const normalized={...demo(row),data_class:cls};
      return normalized;
    });
  }
  return out;
}

export function validateSnapshot(snapshot) {
  const ids=Object.fromEntries(COLLECTIONS.map(c=>[c,new Map()]));
  for(const c of COLLECTIONS) {
    if(!Array.isArray(snapshot[c]))fail('Missing collection '+c);
    for(const row of snapshot[c]) {
      if(typeof row.id!=='string'||!row.id.trim())fail('Invalid id '+c);
      if(ids[c].has(row.id))fail('Duplicate id '+c+'/'+row.id);
      ids[c].set(row.id,row);
      if(!SOURCE_CLASSES.has(row.data_class))fail('Invalid provenance '+c+'/'+row.id);
      if(!row.source_reference||!row.as_of)fail('Missing source reference '+c+'/'+row.id);
    }
  }
  for(const [col, refs] of Object.entries(TABLES)){
    for(const row of snapshot[col])for(const [field,target,required] of refs){
      const v=row[field];
      if(v==null){ if(required)fail('Missing FK '+col+'/'+row.id+'/'+field); continue; }
      if(typeof v!=='string'||!ids[target].has(v))fail('Orphan FK '+col+'/'+row.id+'/'+field+' -> '+target+'/'+v);
    }
  }
  for(const [,col,field,target] of LINKS){
    for(const row of snapshot[col]){
      const array=row[field]??[];
      if(!Array.isArray(array)||new Set(array).size!==array.length)fail('Invalid links '+col+'/'+row.id+'/'+field);
      for(const v of array)if(typeof v!=='string'||!ids[target].has(v))fail('Orphan link '+col+'/'+row.id+'/'+field+' -> '+v);
    }
  }
  const sameProject=(col, row, field, target)=>{
    if(row[field]!=null&&ids[target].get(row[field])?.projectId!==row.projectId)fail('Cross-project ownership mismatch '+col+'/'+row.id+'/'+field);
  };
  for(const row of snapshot.wbs){sameProject('wbs',row,'parentId','wbs'); if(row.parentId===row.id)fail('WBS self cycle');}
  for(const row of snapshot.orders)sameProject('orders',row,'wbsId','wbs');
  for(const row of snapshot.operations){
    sameProject('operations',row,'wbsId','wbs');sameProject('operations',row,'orderId','orders');
    if(ids.orders.get(row.orderId).wbsId!==row.wbsId)fail('Operation WBS and order disagree');
  }
  for(const row of snapshot.postings){
    sameProject('postings',row,'wbsId','wbs');sameProject('postings',row,'orderId','orders');
    if(ids.orders.get(row.orderId).wbsId!==row.wbsId)fail('Posting WBS and order disagree');
    if(row.reversalOf===row.id)fail('Posting reverses itself');
  }
  for(const row of snapshot.confirmations){
    if(row.reversalOf!=null&&ids.confirmations.get(row.reversalOf).operationId!==row.operationId)fail('Cross-operation reversal');
    if(row.reversalOf===row.id)fail('Confirmation reverses itself');
  }
  for(const row of snapshot.commitments){sameProject('commitments',row,'operationId','operations');if(row.financialEventId!=null&&(typeof row.financialEventId!=='string'||!row.financialEventId.trim()||row.financialEventId.length>200))fail('Invalid financial event id');}
  const stages=new Set(['DRAFT','REPORTED','SCOPED','ASSESSED','APPROVED','EXECUTED','OBSERVED','CLOSED','DECLINED']);
  for(const row of snapshot.issues){if(row.eventGroup!=null&&(typeof row.eventGroup!=='string'||!row.eventGroup.trim()||row.eventGroup.length>200))fail('Invalid issue event group');sameProject('issues',row,'operationId','operations');if(row.operationId&&row.resourceId&&!ids.operations.get(row.operationId).resourceIds.includes(row.resourceId))fail('Issue resource not used by affected operation');}
  for(const row of snapshot.cases){
    if(!stages.has(row.state)||!Number.isSafeInteger(row.revision)||row.revision<0)fail('Invalid case state/revision '+row.id);
    for(const id of row.solutionIds??[])if(ids.solutions.get(id).issueId!==row.issueId)fail('Case/solution issue mismatch '+id);
    if(row.selectedSolutionId!=null&&!(row.solutionIds??[]).includes(row.selectedSolutionId))fail('Selected solution outside case '+row.id);
  }
  for(const row of snapshot.lessons){
    if(row.issueId!=null&&ids.cases.get(row.caseId).issueId!==row.issueId)fail('Lesson/case issue mismatch');
  }
  for(const row of snapshot.reservations){
    if(!Number.isFinite(row.start)||!Number.isFinite(row.end)||row.end<=row.start||!Number.isFinite(row.quantity)||row.quantity<=0)fail('Invalid reservation interval or quantity '+row.id);
  }
  return snapshot;
}
function assertNoDeletionOrRewrite(before, after) {
  for(const col of COLLECTIONS){
    const map=new Map(after[col].map(row=>[row.id,row]));
    for(const row of before[col]){
      if(!map.has(row.id))fail('Delete/identity rewrite forbidden: '+col+'/'+row.id);
      if(col==='cases'){const oldReviews=row.knowledgeReviews??[],newReviews=map.get(row.id).knowledgeReviews??[];if(!isDeepStrictEqual(oldReviews,newReviews.slice(0,oldReviews.length)))fail('Knowledge review history cannot be rewritten');}
      if(col==='lessons'){const strip=({status,reviewerId,reviewRevision,...rest})=>rest; if(!isDeepStrictEqual(strip(row),strip(map.get(row.id))))fail('Lesson content cannot be rewritten');}
      if(IMMUTABLE.includes(col)&&!isDeepStrictEqual(row,map.get(row.id)))fail('Append-only entity changed: '+col+'/'+row.id);
    }
  }
}
// Preserve every reset snapshot. Old V3 databases already contain immutable reset
// history; restore archived lessons from that history without guessing evidence.
function archiveResetLessons(db,before,revision,archivedAt){
  for(const lesson of before.lessons??[]){
    const id=revision+':'+lesson.id;
    if(db.prepare('SELECT id FROM reset_lessons WHERE id=?').get(id))continue;
    const c=before.cases.find(c=>c.id===lesson.caseId);
    if(!c)fail('Missing archived lesson case');
    const issue=before.issues.find(i=>i.id===lesson.issueId);
    const context=[c,...(c.history??[])].find(x=>x.approval?.revision===lesson.approvalRevision&&x.observation?.revision===lesson.observationRevision)??{};
    const row={id,archivedAt,snapshotRevision:revision,unit:c.unit,projectId:issue?.projectId??null,lesson,approval:context.approval??null,observation:context.observation??null,verification:context.verification??null,data_class:'DEMO_SYNTHETIC'};
    db.prepare('INSERT INTO reset_lessons(id,payload) VALUES(?,?)').run(id,JSON.stringify(row));
  }
}
function migrate(db) {
  // Refuse any existing non-V3 SQLite. Inspection precedes all schema mutations.
  const names=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(x=>x.name);
  if(names.length && !names.includes('uvm_meta'))throw new StoreError('Refusing non-V3 database',409,'WRONG_DATABASE');
  if(names.includes('uvm_meta')){
    const meta=db.prepare('SELECT marker,version FROM uvm_meta WHERE id=1').get();
    if(meta?.marker!=='PVPT_UVM_V3_DEMO'||meta.version!==1)throw new StoreError('Unsupported demo database',409,'SCHEMA_VERSION');
  }
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout=3000;');
  db.exec('BEGIN IMMEDIATE');
  try{
    db.exec("CREATE TABLE IF NOT EXISTS uvm_meta(id INTEGER PRIMARY KEY CHECK(id=1), marker TEXT NOT NULL CHECK(marker='PVPT_UVM_V3_DEMO'), version INTEGER NOT NULL, revision INTEGER NOT NULL CHECK(revision>=0)); CREATE TABLE IF NOT EXISTS uvm_history(revision INTEGER PRIMARY KEY, at TEXT NOT NULL, meta TEXT NOT NULL CHECK(json_valid(meta)), snapshot TEXT NOT NULL CHECK(json_valid(snapshot)));");
    for(const [col,refs] of Object.entries(TABLES)){
      const columns=refs.map(([field,target,required])=>quoted(field)+' TEXT '+(required?'NOT NULL ':'')+'REFERENCES '+quoted(target)+'(id) DEFERRABLE INITIALLY DEFERRED');
      db.exec('CREATE TABLE IF NOT EXISTS '+quoted(col)+'(id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), position INTEGER NOT NULL'+(columns.length?', '+columns.join(', '):'')+')');
    }
    for(const [name,col,,target] of LINKS)db.exec('CREATE TABLE IF NOT EXISTS '+quoted(name)+'(owner_id TEXT NOT NULL REFERENCES '+quoted(col)+'(id) DEFERRABLE INITIALLY DEFERRED, target_id TEXT NOT NULL REFERENCES '+quoted(target)+'(id) DEFERRABLE INITIALLY DEFERRED, PRIMARY KEY(owner_id,target_id))');
    db.exec("INSERT OR IGNORE INTO uvm_meta(id,marker,version,revision) VALUES(1,'PVPT_UVM_V3_DEMO',1,0)");
    db.exec("CREATE TRIGGER IF NOT EXISTS uvm_history_update_guard BEFORE UPDATE ON uvm_history BEGIN SELECT RAISE(ABORT,'history immutable'); END; CREATE TRIGGER IF NOT EXISTS uvm_history_delete_guard BEFORE DELETE ON uvm_history BEGIN SELECT RAISE(ABORT,'history immutable'); END;");
    db.exec("CREATE TABLE IF NOT EXISTS historical_lessons(id TEXT PRIMARY KEY, payload TEXT NOT NULL CHECK(json_valid(payload))); CREATE TRIGGER IF NOT EXISTS historical_lessons_no_update BEFORE UPDATE ON historical_lessons BEGIN SELECT RAISE(ABORT,'historical lesson immutable'); END; CREATE TRIGGER IF NOT EXISTS historical_lessons_no_delete BEFORE DELETE ON historical_lessons BEGIN SELECT RAISE(ABORT,'historical lesson immutable'); END;");
    db.exec("CREATE TABLE IF NOT EXISTS reset_lessons(id TEXT PRIMARY KEY, payload TEXT NOT NULL CHECK(json_valid(payload))); CREATE TRIGGER IF NOT EXISTS reset_lessons_no_update BEFORE UPDATE ON reset_lessons BEGIN SELECT RAISE(ABORT,'reset lesson immutable'); END; CREATE TRIGGER IF NOT EXISTS reset_lessons_no_delete BEFORE DELETE ON reset_lessons BEGIN SELECT RAISE(ABORT,'reset lesson immutable'); END;");
    for(const row of db.prepare("SELECT r.at,p.revision,p.snapshot FROM uvm_history r JOIN uvm_history p ON p.revision=r.revision-1 WHERE json_extract(r.meta,'$.action')='RESET_DEMO'").all())archiveResetLessons(db,JSON.parse(row.snapshot),row.revision,row.at);
    const archived=JSON.parse(readFileSync(new URL('./legacy-lessons.json',import.meta.url),'utf8'));
    for(const row of archived){
      const old=db.prepare('SELECT payload FROM historical_lessons WHERE id=?').get(row.id);
      if(old&&!isDeepStrictEqual(JSON.parse(old.payload),row))fail('Historical lesson conflict '+row.id);
      if(!old)db.prepare('INSERT INTO historical_lessons(id,payload) VALUES(?,?)').run(row.id,JSON.stringify(row));
    }
    db.exec('COMMIT');
  }catch(error){ db.exec('ROLLBACK');throw error; }
}
function writeSnapshot(db,snapshot) {
  // Rebuild relation view in a single deferred-FK transaction; prior revisions remain immutable.
  // Upserts ensure identities remain, and explicit reset is the only path that can remove records.
  for(const [name] of LINKS)db.exec('DELETE FROM '+quoted(name));
  for(const col of [...COLLECTIONS].reverse())db.exec('DELETE FROM '+quoted(col));
  for(const [col,refs] of Object.entries(TABLES)){
    const fields=['id','payload','position',...refs.map(r=>r[0])];
    const q=db.prepare('INSERT INTO '+quoted(col)+'('+fields.map(quoted).join(',')+') VALUES('+fields.map(()=>'?').join(',')+')');
    snapshot[col].forEach((row,i)=>q.run(row.id,JSON.stringify(row),i,...refs.map(([field])=>row[field]??null)));
  }
  for(const [name,col,field] of LINKS){
    const q=db.prepare('INSERT INTO '+quoted(name)+'(owner_id,target_id) VALUES(?,?)');
    for(const row of snapshot[col])for(const target of row[field]??[])q.run(row.id,target);
  }
}
export function createStore(path=':memory:', seed) {
  const defaultSeed=seed===undefined;
  seed??=makeSeed();
  const db=new DatabaseSync(path);
  try { migrate(db); } catch(error) { db.close(); throw error; }
  const seedSnapshot=validateSnapshot(canonicalSnapshot(seed));
  function currentRevision(){return db.prepare('SELECT revision FROM uvm_meta WHERE id=1').get().revision;}
  function read(){
    const out={revision:currentRevision()};
    for(const col of COLLECTIONS)out[col]=db.prepare('SELECT payload FROM '+quoted(col)+' ORDER BY position,id').all().map(x=>JSON.parse(x.payload));
    return out;
  }
  function save(snapshot,revision,meta){
    writeSnapshot(db,snapshot);
    db.prepare('UPDATE uvm_meta SET revision=? WHERE id=1').run(revision);
    db.prepare('INSERT INTO uvm_history(revision,at,meta,snapshot) VALUES(?,?,?,?)').run(revision,new Date().toISOString(),JSON.stringify({...meta,forecast:freezeForecast(snapshot)}),JSON.stringify({...snapshot,revision}));
  }
  function atomic(fn){
    db.exec('BEGIN IMMEDIATE');
    try { const result=fn(); db.exec('COMMIT'); return result; }
    catch(error){try{db.exec('ROLLBACK');}catch{} throw error;}
  }
  try{
    atomic(()=>{
      const first=db.prepare('SELECT snapshot FROM uvm_history WHERE revision=0').get();
      if(!first){save(seedSnapshot,0,{action:'SEED',seedVersion:SEED_VERSION,data_class:'DEMO_SYNTHETIC'});return;}
      // Upgrade only an identifiable default V3 seed-1 database, not custom fixtures.
      const baseline=JSON.parse(first.snapshot);
      const priorSeed=baseline.projects.length===3&&baseline.projects.every(p=>p.snapshot_id==='pvpt-uvm-v3-seed-1'&&/^P-DEMO-0[123]$/.test(p.id));
      const migration=db.prepare("SELECT revision FROM uvm_history WHERE json_extract(meta,'$.action')='SEED_UPGRADE' AND json_extract(meta,'$.seedVersion')=?").get(SEED_VERSION);
      if(!defaultSeed||!priorSeed||migration)return;
      const before=read(),next=copy(before);
      // Legacy IDs are immutable; reject conflicting identities introduced by users.
      for(const col of COLLECTIONS){
        const oldIds=new Set(baseline[col].map(r=>r.id));
        const existing=new Map(before[col].map(r=>[r.id,r]));
        for(const row of seedSnapshot[col]){
          if(existing.has(row.id)){
            if(!oldIds.has(row.id)&&!isDeepStrictEqual(existing.get(row.id),row))fail('Seed upgrade ID collision '+col+'/'+row.id);
          }else next[col].push(row);
        }
      }
      const upgraded=validateSnapshot(canonicalSnapshot(next));
      assertNoDeletionOrRewrite(before,upgraded);
      save(upgraded,before.revision+1,{action:'SEED_UPGRADE',seedVersion:SEED_VERSION,data_class:'DEMO_SYNTHETIC'});
    });
  }catch(error){db.close();throw error;}
  const expect = rev => {
    if(!Number.isSafeInteger(rev)||rev!==currentRevision())throw new StoreError('Stale snapshot revision; reload first',409,'REVISION_CONFLICT');
  };
  return {
    read,
    historicalLessons(){return db.prepare('SELECT payload FROM historical_lessons ORDER BY id').all().map(r=>JSON.parse(r.payload));},
    resetLessons(){return db.prepare('SELECT payload FROM reset_lessons ORDER BY id').all().map(r=>JSON.parse(r.payload));},
    history(){ return db.prepare('SELECT revision,at,meta,snapshot FROM uvm_history ORDER BY revision').all().map(r=>({...r,meta:JSON.parse(r.meta),snapshot:JSON.parse(r.snapshot)})); },
    transact(expectedRevision,mutate,meta={}){
      return atomic(()=>{
        expect(expectedRevision);
        if(typeof mutate!=='function')fail('Mutator required');
        const before=read(), draft=copy(before), returned=mutate(draft);
        if(returned&&typeof returned.then==='function')fail('Async mutator is not supported');
        const next=validateSnapshot(canonicalSnapshot(returned&&Array.isArray(returned.projects)?returned:draft));
        assertNoDeletionOrRewrite(before,next);
        save(next,expectedRevision+1,{...meta,data_class:'DEMO_SYNTHETIC'});
        return read();
      });
    },
    reset(expectedRevision){
      return atomic(()=>{
        expect(expectedRevision);
        const before=read();
        archiveResetLessons(db,before,expectedRevision,new Date().toISOString());
        save(seedSnapshot,expectedRevision+1,{action:'RESET_DEMO',data_class:'DEMO_SYNTHETIC'});return read();
      });
    },
    close(){db.close();}
  };
}
