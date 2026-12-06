// Top-down inquiry is an observed commitment risk, not an invented causal issue.
// All relations, forecast evidence and permissions are derived from a current DB snapshot.
import {getScope,authorizeRead} from './access.mjs';
import {WorkflowError} from './workflow.mjs';
import {DATA_CLASS,AS_OF} from './contract.mjs';
const fail=(code,message,status=409)=>{throw new WorkflowError(code,message,status)};
const txt=x=>typeof x==='string'&&x.trim().length>0;
const allow=(actor,...roles)=>{if(!actor?.id||!roles.includes(actor.role))fail('FORBIDDEN','Role not authorized for top-down investigation',403)};
function ensureRevision(snapshot,command){
  if(!Number.isSafeInteger(command.expectedRevision))fail('BAD_INPUT','Expected snapshot revision required',400);
  if(snapshot.revision!==command.expectedRevision)fail('STALE_REVISION','Snapshot revision has changed');
}
export function upstreamOperations(s,operationId){
  const reached=new Set([operationId]);let changed=true;
  while(changed){changed=false;for(const edge of s.dependencies)if(reached.has(edge.to)&&!reached.has(edge.from)){reached.add(edge.from);changed=true}}
  return reached;
}
function downstreamCommitments(s,operationId){
  const reached=new Set([operationId]);let changed=true;
  while(changed){changed=false;for(const edge of s.dependencies)if(reached.has(edge.from)&&!reached.has(edge.to)){reached.add(edge.to);changed=true}}
  return s.commitments.filter(c=>reached.has(c.operationId)).map(c=>c.id);
}
function audit(s,caseRow,actor,action,reason,previousState){
  s.events.push({id:'WF:'+caseRow.id+':'+caseRow.revision,caseId:caseRow.id,revision:caseRow.revision,action,actorId:actor.id,actorRole:actor.role,at:new Date().toISOString(),reason,previousState,state:caseRow.state,data_class:DATA_CLASS});
}
function visibleExisting(s,scope,commitmentId){
  const all=s.cases.filter(c=>c.commitmentIds.includes(commitmentId));
  const visible=all.filter(c=>scope.caseIds.has(c.id));
  // Never disclose whether an out-of-scope case exists.
  if(all.length&&!visible.length)fail('NOT_FOUND','No investigation available in active workspace',404);
  if(visible.length>1)fail('AMBIGUOUS_CASE','Select the linked case in the trace view');
  return visible[0];
}
export function openRiskInvestigation(store,service,actor,command){
  allow(actor,'OWNER','ASSESSOR','EXECUTIVE');
  if(!txt(command?.commitmentId)||!txt(command.reason))fail('BAD_INPUT','Commitment and reason required',400);
  const s=store.read(),scope=getScope(s,actor);
  authorizeRead(scope,'commitment',command.commitmentId);
  const existing=visibleExisting(s,scope,command.commitmentId);
  // Idempotent retry, including lost HTTP response and stale revision after successful open.
  if(existing)return {caseId:existing.id,created:false,revision:s.revision};
  ensureRevision(s,command);
  const commitment=s.commitments.find(c=>c.id===command.commitmentId);
  const risk=service.currentGraph().commitments.find(c=>c.id===commitment.id);
  if(risk?.status!=='AT_RISK'||!Number.isFinite(risk.late)||risk.late<=0)fail('NOT_AT_RISK','Only a calculated AT_RISK commitment may start this route');
  const project=s.projects.find(p=>p.id===commitment.projectId);
  const unit=project?.unit;
  if(!unit||!scope.within(unit))fail('FORBIDDEN','Investigation must be assigned to commitment project unit',403);
  const id='TD:'+commitment.id,issueId='TD-I:'+commitment.id;
  if(s.cases.some(c=>c.id===id)||s.issues.some(i=>i.id===issueId))fail('DUPLICATE_ID','Reserved investigation identity collision');
  const evidence={kind:'CALCULATED_COMMITMENT_RISK',snapshotRevision:s.revision,asOf:AS_OF,
    commitmentId:commitment.id,dueDay:risk.dueDay,forecastFinish:risk.forecastFinish,late:risk.late,status:risk.status};
  const next=store.transact(s.revision,d=>{
    d.issues.push({id:issueId,title:'ریسک تعهد — علت در دست بررسی / Commitment risk — cause unconfirmed',projectId:commitment.projectId,
      operationId:commitment.operationId,resourceId:null,delayDays:null,causeStatus:'UNCONFIRMED',unit,owner:unit,origin:'TOP_DOWN',riskEvidence:evidence,
      data_class:DATA_CLASS,source_reference:'computed commitment graph at revision '+s.revision});
    const c={id,issueId,unit,state:'REPORTED',revision:1,level:1,commitmentIds:[commitment.id],solutionIds:[],selectedSolutionId:null,
      origin:'TOP_DOWN',createdBy:actor.id,originCommitmentId:commitment.id,riskEvidence:evidence,data_class:DATA_CLASS};
    d.cases.push(c);audit(d,c,actor,'OPEN_RISK_INVESTIGATION',command.reason,null);
    return d;
  },{actor:actor.id,action:'OPEN_RISK_INVESTIGATION',reason:command.reason});
  return {caseId:id,created:true,revision:next.revision};
}
export function confirmRiskCause(store,actor,command){
  allow(actor,'OWNER','ASSESSOR');
  if(!txt(command?.caseId)||!txt(command.operationId)||!txt(command.resourceId)||!txt(command.evidence)||!txt(command.reason)||
     !Number.isFinite(command.delayDays)||command.delayDays<0)fail('BAD_INPUT','Evidence, operation, resource and measured nonnegative delay are required',400);
  const s=store.read(),scope=getScope(s,actor);authorizeRead(scope,'case',command.caseId);
  ensureRevision(s,command);
  const c=s.cases.find(x=>x.id===command.caseId);
  if(command.revision!==c.revision)fail('STALE_REVISION','Case revision has changed');
  const i=s.issues.find(x=>x.id===c.issueId);
  if(c.origin!=='TOP_DOWN'||i.causeStatus!=='UNCONFIRMED'||!['REPORTED','SCOPED'].includes(c.state))fail('INVALID_STATE','Only an unconfirmed top-down cause may be confirmed');
  authorizeRead(scope,'operation',command.operationId);authorizeRead(scope,'resource',command.resourceId);
  const commitment=s.commitments.find(x=>x.id===c.originCommitmentId);
  const op=s.operations.find(x=>x.id===command.operationId);
  if(!op||op.projectId!==commitment.projectId||!upstreamOperations(s,commitment.operationId).has(op.id)||!op.resourceIds.includes(command.resourceId))fail('INVALID_LINK','The operation/resource must be a valid upstream dependency of this commitment',422);
  // A separate registered cause affecting the same risk must be resolved through its
  // existing canonical case rather than silently copied as a second active issue.
  if(s.cases.some(x=>x.id!==c.id&&x.commitmentIds.includes(commitment.id)&&!['CLOSED','DECLINED'].includes(x.state)&&s.issues.some(k=>k.id===x.issueId&&k.operationId===op.id&&k.resourceId===command.resourceId)))fail('CAUSE_ALREADY_REGISTERED','An active case already covers this confirmed cause');
  const affected=downstreamCommitments(s,op.id);
  const next=store.transact(s.revision,d=>{
    const di=d.issues.find(x=>x.id===i.id),dc=d.cases.find(x=>x.id===c.id);
    Object.assign(di,{title:'علت تأییدشده ریسک تعهد / Confirmed commitment risk cause',operationId:op.id,resourceId:command.resourceId,
      delayDays:command.delayDays,causeStatus:'CONFIRMED',causeEvidence:command.evidence,causeConfirmedBy:actor.id,causeConfirmedAt:new Date().toISOString()});
    dc.commitmentIds=affected;const prev=dc.state;dc.state='SCOPED';dc.revision++;
    audit(d,dc,actor,'CONFIRM_RISK_CAUSE',command.reason,prev);
    return d;
  },{actor:actor.id,action:'CONFIRM_RISK_CAUSE',reason:command.reason});
  return {caseId:c.id,created:false,revision:next.revision};
}
