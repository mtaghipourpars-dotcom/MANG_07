import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createStore} from './store.mjs';
import {createDemoService} from './service.mjs';
import {PERSONAS,DATA_CLASS} from './contract.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
export function createDemoHttp({dbPath=resolve(root,'.pvpt/uvm-v3.sqlite')}={}){
 if(dbPath!==':memory:')mkdirSync(dirname(dbPath),{recursive:true});
 const store=createStore(dbPath), service=createDemoService(store), sessions=new Map();
 const json=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(value))};
 const body=async req=>{let b='';for await(const chunk of req){b+=chunk;if(b.length>100000)throw Error('payload too large')}return JSON.parse(b||'{}')};
 const server=createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost'),p=u.pathname;
   if(req.method==='GET'&&['/','/index.html'].includes(p)){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});return res.end(readFileSync(resolve(root,'demo/uvm-v3/index.html')))}
   if(req.method==='GET'&&p==='/api/health')return json(res,200,{status:'ok',data_class:DATA_CLASS});
   if(req.method==='POST'&&p==='/api/session'){
    const a=await body(req);if(!Object.hasOwn(PERSONAS,a.role))return json(res,400,{error:'Unknown demo role'});
    const token=randomUUID();sessions.set(token,PERSONAS[a.role]);return json(res,200,{token,actor:PERSONAS[a.role],data_class:DATA_CLASS});
   }
   const actor=sessions.get(req.headers.authorization?.replace(/^Bearer /,''));
   if(!actor)return json(res,401,{error:'Select demo role'});
   if(req.method==='GET'&&p==='/api/snapshot')return json(res,200,service.snapshot());
   if(req.method==='GET'&&p==='/api/graph')return json(res,200,service.currentGraph());
   if(req.method==='GET'&&p==='/api/alerts')return json(res,200,service.alerts());
   const match=p.match(/^\/api\/(performance|options|trace)\/([^/]+)$/);
   if(req.method==='GET'&&match)return json(res,200,service[match[1]](decodeURIComponent(match[2])));
   const link=p.match(/^\/api\/trace-by\/(issue|commitment)\/([^/]+)$/);
   if(req.method==='GET'&&link)return json(res,200,service.traceBy(link[1],decodeURIComponent(link[2])));
   if(req.method==='POST'&&p==='/api/command')return json(res,200,service.command(await body(req),actor));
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
