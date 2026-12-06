import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createStore} from './store.mjs';
import {createDemoService} from './service.mjs';
import {PERSONAS,DATA_CLASS,AS_OF} from './contract.mjs';
import {calculatePerformance} from './economics.mjs';
import {knowledgeForCase,reviewKnowledge} from './knowledge.mjs';
import {optimizePortfolio} from './portfolio-optimizer.mjs';
import {openRiskInvestigation,confirmRiskCause} from './topdown.mjs';
import {getScope,workspace,projectGraph,projectSnapshot,projectTrace,projectOptions,authorizeRead,authorizeCommand} from './access.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
export function createDemoHttp({dbPath=resolve(root,'.pvpt/uvm-v3.sqlite'),seed}={}){
 if(dbPath!==':memory:')mkdirSync(dirname(dbPath),{recursive:true});
 const store=createStore(dbPath,seed), service=createDemoService(store), sessions=new Map();
 const responseHeaders={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY'};
 const json=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8',...responseHeaders});res.end(JSON.stringify(value))};
 const body=async req=>{let bytes=0;const chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>100000)throw Object.assign(Error('payload too large'),{status:413});chunks.push(chunk)}try{const value=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');if(!value||typeof value!=='object'||Array.isArray(value))throw Error('object required');return value}catch{throw Object.assign(Error('Invalid JSON object'),{status:400})}};
 const server=createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost'),p=u.pathname;
   if(req.method==='GET'&&['/','/index.html'].includes(p)){res.writeHead(200,{'content-type':'text/html; charset=utf-8',...responseHeaders});return res.end(readFileSync(resolve(root,'demo/uvm-v3/index.html')))}
   if(req.method==='GET'&&p==='/api/health')return json(res,200,{status:'ok',data_class:DATA_CLASS});
   if(req.method==='POST'&&p==='/api/session'){
    const a=await body(req);if(!Object.hasOwn(PERSONAS,a.role))return json(res,400,{error:'Unknown demo role'});
    const token=randomUUID();sessions.set(token,PERSONAS[a.role]);return json(res,200,{token,actor:PERSONAS[a.role],data_class:DATA_CLASS});
   }
   const bearer=req.headers.authorization?.match(/^Bearer ([^ ]+)$/i);
   const actor=bearer?sessions.get(bearer[1]):null;
   if(!actor)return json(res,401,{error:'Select demo role'});
   const snap=service.snapshot(), scope=getScope(snap,actor);
   const knowledgeCase=p.match(/^\/api\/knowledge\/case\/([^/]+)$/);
   if(req.method==='GET'&&knowledgeCase)return json(res,200,knowledgeForCase(store,actor,decodeURIComponent(knowledgeCase[1])));
   if(req.method==='POST'&&p==='/api/knowledge/review')return json(res,200,reviewKnowledge(store,actor,await body(req)));
   if(req.method==='POST'&&p==='/api/portfolio/optimize'){
    if(actor.role!=='EXECUTIVE')return json(res,403,{error:'Executive portfolio scope required'});
    const cfg=await body(req);return json(res,200,optimizePortfolio(service.snapshot(),{caseIds:cfg.caseIds,fundingBudget:cfg.fundingBudget??null,maxCombinations:cfg.maxCombinations??2000,now:cfg.simulationDay,nowUtc:new Date().toISOString()}));
   }
   const forecast=p.match(/^\/api\/forecast\/([^/]+)$/);
   if(req.method==='GET'&&forecast){const id=decodeURIComponent(forecast[1]);authorizeRead(scope,'project',id);return json(res,200,service.forecastVersions(id));}
   if(req.method==='GET'&&p==='/api/knowledge'){
    const scoped=projectSnapshot(snap,scope), q=(u.searchParams.get('q')??'').trim().toLowerCase();
    const field=u.searchParams.get('by'), id=u.searchParams.get('id');
    const types={resource:'resource',project:'project',issue:'issue',commitment:'commitment',case:'case'};
    if(field&&!Object.hasOwn(types,field))return json(res,400,{error:'Unknown knowledge filter'});
    if(field&&(!id))return json(res,400,{error:'Missing knowledge filter id'});
    if(field)authorizeRead(scope,types[field],id);
    const matches=l=>!q||[l.id,l.title,l.text,l.applicability,l.topic,l.legacy?.scenario_id].filter(Boolean).some(x=>String(x).toLowerCase().includes(q));
    const live=scoped.lessons.filter(l=>{
      if(!field)return true;
      if(field==='project')return scoped.issues.find(i=>i.id===l.issueId)?.projectId===id;
      if(field==='commitment')return l.commitmentIds.includes(id);
      return l[field+'Id']===id;
    }).filter(matches);
    // Archived lessons have no V3 identity mapping; only topical search, never inferred FK.
    const historical=field?[]:store.historicalLessons().filter(matches);
    const resetArchive=field?[]:(store.resetLessons?.()??[]).filter(r=>scope.global||scope.within(r.unit)).filter(r=>matches(r.lesson));
    return json(res,200,{live,historical,resetArchive});
   }
   if(req.method==='POST'&&p==='/api/topdown/open')return json(res,200,openRiskInvestigation(store,service,actor,await body(req)));
   if(req.method==='POST'&&p==='/api/topdown/confirm')return json(res,200,confirmRiskCause(store,actor,await body(req)));
   if(req.method==='GET'&&p==='/api/workspace')return json(res,200,workspace(snap,actor));
   if(req.method==='GET'&&p==='/api/snapshot')return json(res,200,projectSnapshot(snap,scope));
   if(req.method==='GET'&&p==='/api/graph')return json(res,200,projectGraph(service.currentGraph(),scope));
   if(req.method==='GET'&&p==='/api/performance')return json(res,200,[...scope.projectIds].map(id=>calculatePerformance(snap,id,AS_OF)));
   if(req.method==='GET'&&p==='/api/alerts')return json(res,200,service.alerts().filter(a=>scope.projectIds.has(a.projectId)));
   const match=p.match(/^\/api\/(performance|options|trace)\/([^/]+)$/);
   if(req.method==='GET'&&match){const [_,kind,raw]=match,id=decodeURIComponent(raw);authorizeRead(scope,kind==='performance'?'project':'case',id);const result=service[kind](id);return json(res,200,kind==='trace'?projectTrace(result,scope):kind==='options'?projectOptions(result,scope):result)}
   const link=p.match(/^\/api\/trace-by\/(issue|commitment)\/([^/]+)$/);
   if(req.method==='GET'&&link){const [_,kind,raw]=link,id=decodeURIComponent(raw);authorizeRead(scope,kind,id);return json(res,200,service.traceBy(kind,id).filter(t=>scope.caseIds.has(t.case.id)).map(t=>projectTrace(t,scope)))}
   if(req.method==='POST'&&p==='/api/command'){const cmd=await body(req);const latest=service.snapshot();authorizeCommand(latest,getScope(latest,actor),cmd);const result=service.command(cmd,actor);return json(res,200,projectSnapshot(result,getScope(result,actor)))}
   if(req.method==='POST'&&p==='/api/reset'){const b=await body(req);if(actor.role!=='EXECUTIVE'||b.confirm!==true)return json(res,403,{error:'Executive confirmation required'});return json(res,200,service.reset(b.revision))}
   return json(res,404,{error:'Not found'});
  }catch(e){return json(res,(e.status??(/revision|conflict/i.test(e.message)?409:422)),{error:e.message})}
 });
 server.on('close',()=>store.close());return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const server=createDemoHttp({dbPath:process.env.PVPT_UVM_V3_DB||undefined});
 server.listen(Number(process.env.PORT||4398),'127.0.0.1',()=>console.log('PVPT V3 DEMO http://127.0.0.1:'+server.address().port));
 process.on('SIGINT',()=>server.close());process.on('SIGTERM',()=>server.close());
}
