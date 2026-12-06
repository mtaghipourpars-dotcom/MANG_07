import {deriveGovernanceContext,activeReservation,dueDate} from './governance.mjs';
import {calculatePerformance,evaluateEconomicOption} from './economics.mjs';
import {graphImpact,evaluateFeasibility} from './resources.mjs';
import {forecastDelays,collectionTiming} from './forecast.mjs';
import {projectForecastVersion} from './forecast-version.mjs';
import {applyCommand} from './workflow.mjs';
import {AS_OF,DATA_CLASS,ROLES,PERSONAS} from './contract.mjs';
const find=(a,id,label)=>{const row=a.find(x=>x.id===id);if(!row)throw Error(label+' not found: '+id);return row};
function evaluations(s,caseId){
 const c=find(s.cases,caseId,'case');const issue=find(s.issues,c.issueId,'issue');
 return s.solutions.filter(o=>o.issueId===issue.id && (!c.solutionIds||c.solutionIds.includes(o.id))).map(solution=>{
  const feasibility=evaluateFeasibility(s,solution,{caseId,now:new Date().toISOString()});
  const perf=calculatePerformance(s,issue.projectId,AS_OF);
  const base=evaluateEconomicOption({ac:perf.ac,etcWithout:solution.etcWithout??null,etcWith:solution.etcWith??null,solutionCost:solution.cost??null,costIncluded:solution.costIncluded??false});
  const timing=collectionTiming(s,feasibility.comparison,issue.projectId,c.commitmentIds);
  const economic={...base,timingBenefit:timing.timingBenefit,netValue:base.costBenefit===null||timing.timingBenefit===null?null:base.costBenefit+timing.timingBenefit,complete:base.costBenefit!==null&&timing.timingBenefit!==null,issues:[...base.issues,...timing.issues],financialEvents:timing.events};
  return {id:solution.id,title:solution.title,solution,feasibility,economic,feasible:feasibility.status==='FEASIBLE'?true:feasibility.status==='BLOCKED'?false:null};
 });
}
export function createDemoService(store){
 function snapshot(){return store.read()}
 function trace(caseId){const s=snapshot(),c=find(s.cases,caseId,'case');return {case:c,issue:find(s.issues,c.issueId,'issue'),commitments:s.commitments.filter(x=>c.commitmentIds.includes(x.id)),solutions:s.solutions.filter(x=>x.issueId===c.issueId),events:s.events.filter(x=>x.caseId===c.id),lessons:s.lessons.filter(x=>x.caseId===c.id),reservations:s.reservations.filter(x=>x.caseId===c.id)}}
 function currentGraph(){const s=snapshot();return graphImpact(s,forecastDelays(s));}
 // New versions store the actual point-in-time projection; historical input-only
 // snapshots remain untouched and their visible reconstruction is labelled.
 function forecastVersions(projectId){
  return store.history().filter(h=>h.snapshot.projects.some(p=>p.id===projectId)).map(h=>projectForecastVersion(h,projectId));
 }
 function alerts(){const s=snapshot(),g=currentGraph();return [...s.projects.flatMap(p=>{const x=calculatePerformance(s,p.id,AS_OF);return x.cpi===null?[{type:'DATA_REQUIRED',projectId:p.id}]:x.cpi<.9?[{type:'CPI',projectId:p.id,value:x.cpi,threshold:.9}]:[]}),...g.commitments.filter(c=>c.status==='AT_RISK').map(c=>({type:'COMMITMENT',projectId:c.projectId,commitmentId:c.id,days:c.late}))].map(a=>({...a,data_class:DATA_CLASS}));}
 function deriveCommitments(s,issue){
  const reached=new Set([issue.operationId]);
  let changed=true;while(changed){changed=false;for(const edge of s.dependencies)if(reached.has(edge.from)&&!reached.has(edge.to)){reached.add(edge.to);changed=true}}
  return s.commitments.filter(c=>reached.has(c.operationId)).map(c=>c.id);
 }
 function command(cmd,actor){
  if(!actor?.id||!ROLES.includes(actor.role))throw Error('role required');
  const s=snapshot(),c=s.cases.find(x=>x.id===cmd.caseId), now=new Date().toISOString();
  const expected=cmd.expectedRevision??s.revision;
  if(cmd.action==='REGISTER_ISSUE'){
    if(!cmd.issue)throw Error('issue required');
    const linked=deriveCommitments(s,cmd.issue);
    if(cmd.commitmentIds?.some(id=>!linked.includes(id)))throw Error('unrelated commitment');
    cmd={...cmd,commitmentIds:linked};
  }
  if(cmd.action==='SCOPE'&&c&&cmd.commitmentIds){
    const linked=deriveCommitments(s,find(s.issues,c.issueId,'issue'));
    if(cmd.commitmentIds.some(id=>!linked.includes(id)))throw Error('unrelated commitment');
  }
  return store.transact(expected,draft=>{
   if(cmd.action==='RESERVE'){
    if(!c||c.state!=='APPROVED'||cmd.revision!==c.revision||actor.role!=='OWNER'||(!(actor.units??[actor.unit]).includes(c.unit)&&actor.unit!=='DEMO'&&!c.assignments?.some(a=>a.actorId===actor.id&&a.status==='ACKNOWLEDGED'&&(!a.due||Date.parse(a.due)>Date.parse(now)))))throw Error('reservation requires approved case, owner and current revision');
    const o=find(draft.solutions,c.selectedSolutionId,'solution');const gate=evaluateFeasibility(draft,o,{caseId:c.id,now});
    if(gate.status!=='FEASIBLE')throw Error('reservation blocked');
    const demands=gate.reservations??[];
    if(!demands.length)throw Error('no reservation demand');
    if(draft.reservations.some(r=>r.caseId===c.id&&activeReservation(r,now)))throw Error('already reserved');
    for(const r of draft.reservations.filter(r=>r.caseId===c.id&&r.status==='RESERVED'&&!activeReservation(r,now)))r.status='EXPIRED';
    const expiresAt=cmd.expiresAt?dueDate(cmd.expiresAt,now):null;
    for(const [i,r] of demands.entries())draft.reservations.push({...r,expiresAt,id:c.id+'-RES-'+c.revision+'-'+i,caseId:c.id,solutionId:o.id,status:'RESERVED',data_class:DATA_CLASS});
    const d=find(draft.cases,c.id,'case');d.revision++;draft.events.push({id:c.id+'-RES-'+d.revision,caseId:c.id,action:'RESERVE',actor:actor.id,revision:d.revision,reason:cmd.reason??'Demo resource reservation',data_class:DATA_CLASS});
    return draft;
   }
   const list=c?evaluations(draft,c.id):[];const evaluationsById=Object.fromEntries(list.map(o=>[o.id,{...o,feasible:o.feasible}]));
   const context={evaluations:evaluationsById,...deriveGovernanceContext(draft,c,evaluationsById),now,reservationRequired:!!draft.solutions.find(o=>o.id===c?.selectedSolutionId)?.resourceId,hasReservation:draft.reservations.some(r=>r.caseId===c?.id&&activeReservation(r,now))};
   if(cmd.action==='VERIFY' && c?.verification?.accepted===true)throw Error('observation already verified');
   if(cmd.action==='OBSERVE'&&cmd.observation?.remainingDelayDays!=null&&(!Number.isFinite(cmd.observation.remainingDelayDays)||cmd.observation.remainingDelayDays<0))throw Error('invalid observed delay');
   const next=applyCommand(draft,cmd,actor,context);
   if(cmd.action==='VERIFY'&&cmd.accepted===true){
    const reviewed=find(next.cases,cmd.caseId,'case');
    const ob=reviewed.observation;
    for(const row of ob.postings??[]){if(row.projectId!==find(next.issues,reviewed.issueId,'issue').projectId||!row.id||!Number.isFinite(row.amount)||row.amount<0||row.date!==AS_OF)throw Error('invalid observation posting');next.postings.push({...row,kind:'SOURCE',currency:'M_TOMAN',verified:true,data_class:DATA_CLASS,source_reference:String(ob.evidence)});}
    for(const row of ob.confirmations??[]){const op=find(next.operations,row.operationId,'operation');if(op.projectId!==find(next.issues,reviewed.issueId,'issue').projectId||!row.id||!Number.isFinite(row.quantity)||row.quantity<0||row.date!==AS_OF)throw Error('invalid observation confirmation');next.confirmations.push({...row,verified:true,data_class:DATA_CLASS,source_reference:String(ob.evidence)});}
   }
   if(['CLOSE','REOPEN'].includes(cmd.action))for(const r of next.reservations.filter(r=>r.caseId===cmd.caseId&&r.status==='RESERVED'))r.status=activeReservation(r,now)?'RELEASED':'EXPIRED';
   return next;
  },{actor:actor.id,action:cmd.action,reason:cmd.reason??null});
 }
 return {snapshot,currentGraph,forecastVersions,alerts,performance:(id,asOf=AS_OF)=>calculatePerformance(snapshot(),id,asOf),graph:(delays={})=>graphImpact(snapshot(),{delays}),options:id=>evaluations(snapshot(),id),trace,traceBy:(kind,id)=>snapshot().cases.filter(c=>kind==='issue'?c.issueId===id:kind==='commitment'?c.commitmentIds.includes(id):false).map(c=>trace(c.id)),command,reset:revision=>store.reset(revision)};
}
