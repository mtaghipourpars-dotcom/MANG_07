import {assignmentActive,pendingAssignment,applyGovernance,dueDate,deadlinePassed,activeReservation} from './governance.mjs';
// Educational workflow: independent state, governance level and option lifecycle.
// No user-supplied calculation is accepted as an authoritative economic result.
export const WORKFLOW_POLICY = Object.freeze({
  id: 'DEMO-POLICY-1', issuethresholds: [4, 7.5],
  iss: Object.freeze({completion:.25,delivery:.25,receipt:.25,urgency:.15,scope:.10}),
  is: Object.freeze({severity:.20,urgency:.20,financial:.20,scope:.15,strategic:.15,irreversibility:.10}),
  ss: Object.freeze({effectiveness:.25,costUtility:.20,feasibility:.15,speed:.15,riskUtility:.10,sideEffectUtility:.10,strategicFit:.05})
});
export class WorkflowError extends Error {
  constructor(code,message,status=409) { super(message); this.name='WorkflowError'; this.code=code; this.status=status; }
}
const fail=(code,message,status)=>{throw new WorkflowError(code,message,status)};
const unique=a=>[...new Set(a)];
const clamp=n=>Math.min(10,Math.max(0,n));
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function normalizeImpact(value,tolerance) {
  if(!finite(tolerance)||tolerance<=0) return null;
  if(Array.isArray(value)) return value.length===2&&value.every(finite)&&value[0]<=value[1] ? value.map(v=>clamp(10*v/tolerance)):null;
  return finite(value) ? clamp(10*value/tolerance):null;
}
export function weightedScore(components,weights) {
  if (!components||!weights) return {value:null,range:null,missing:[],status:'WAIT_EVIDENCE'};
  const keys=Object.keys(weights);
  if(!keys.length||keys.some(k=>!finite(weights[k])||weights[k]<=0)||Math.abs(Object.values(weights).reduce((a,b)=>a+b,0)-1)>1e-9) fail('INVALID_POLICY','Policy weights must sum to 1',400);
  let lo=0, hi=0;const missing=[];
  for(const k of keys) {
    const x=components[k], pair=Array.isArray(x)?x:[x,x];
    if(pair.length!==2||pair.some(v=>!finite(v)||v<0||v>10)||pair[0]>pair[1]) { missing.push(k);continue; }
    lo+=pair[0]*weights[k];hi+=pair[1]*weights[k];
  }
  if(missing.length)return {value:null,range:null,missing,status:'WAIT_EVIDENCE'};
  const round=x=>Math.round(x*1e9)/1e9;
  lo=round(lo);hi=round(hi);
  return {value:lo===hi?lo:null,range:[lo,hi],missing:[],status:lo===hi?'COMPLETE':'RANGE'};
}
export const issueSeverity=components=>weightedScore(components,WORKFLOW_POLICY.iss);
export const stakeholderScore=components=>weightedScore(components,WORKFLOW_POLICY.is);
export function solutionScore(components,feasible) {
  if(feasible===false)return {value:null,range:null,missing:[],status:'BLOCKED'};
  if(feasible!==true)return {value:null,range:null,missing:[],status:'WAIT_EVIDENCE'};
  return weightedScore(components,WORKFLOW_POLICY.ss);
}
export function classifyLevel({score=null,units=[],hardL3=false,outsideUnitAuthority=false}={}) {
  // Severity triggers a review, not authority by itself. Scope is independent.
  const count=unique(units).length;
  const hard=hardL3?3:(count>=2||outsideUnitAuthority)?2:1;
  const scoreValue=typeof score==='number'?score:score?.value;
  if(!finite(scoreValue))return {level:hard===3?3:null,minimumLevel:hard,severityProposal:null,status:'PENDING_REVIEW'};
  const proposed=scoreValue>=7.5?3:scoreValue>=4?2:1;
  return {level:hard,minimumLevel:hard,severityProposal:proposed,status:'REVIEW_REQUIRED'};
}
export function aggregateStakeholderScores(rows,requiredIds) {
  const ids=unique(requiredIds??[]);
  const map=new Map();
  for(const r of rows??[]) {
    if(map.has(r.reviewerId))fail('DUPLICATE_REVIEW','Duplicate reviewer',400);
    map.set(r.reviewerId,r);
  }
  const missing=ids.filter(id=>!map.has(id));
  const known=ids.map(id=>map.get(id)).filter(Boolean);
  if(missing.length||!ids.length||known.some(r=>!finite(r.score)||r.score<0||r.score>10||!finite(r.weight)||r.weight<=0))
    return {value:null,variance:null,missing,status:'WAIT_EVIDENCE'};
  const weight=known.reduce((s,r)=>s+r.weight,0),mean=known.reduce((s,r)=>s+r.score*r.weight,0)/weight;
  return {value:mean,variance:known.reduce((s,r)=>s+r.weight*(r.score-mean)**2,0)/weight,missing:[],status:'COMPLETE'};
}

const roles=['EXPERT','OWNER','ASSESSOR','EXECUTIVE'];
const txt=v=>typeof v==='string'&&v.trim().length>0;
const record=(a,id,what)=>a?.find(x=>x.id===id)??fail('NOT_FOUND',what+' not found',404);
const check=(ok,code,message,status)=>{if(!ok)fail(code,message,status)};
function checkActor(actor) {
  check(actor&&txt(actor.id)&&roles.includes(actor.role),'FORBIDDEN','Invalid demo actor',403);
}
function role(actor,...allowed) {
  check(allowed.includes(actor.role),'FORBIDDEN','Actor role not authorized',403);
}
function scope(actor,c) {
  if(actor.role==='EXECUTIVE')return;
  const units=actor.units??(actor.unit?[actor.unit]:[]);
  if(units.includes('*'))return;
  // An actor without a unit is not privileged: assignments can explicitly grant access.
  check(units.includes(c.unit)||c.assignments?.some(a=>assignmentActive(a,actor)),
    'FORBIDDEN','Outside assigned scope',403);
}
const version=c=>Number.isInteger(c.revision)?c.revision:0;
function state(c,...s){check(s.includes(c.state),'INVALID_STATE','Transition is not allowed from '+c.state)}
function reason(command){check(txt(command.reason),'REASON_REQUIRED','A reason is required',400)}
function requireEvidence(evidence){check(txt(evidence)||(Array.isArray(evidence)&&evidence.length&&evidence.every(txt)),'EVIDENCE_REQUIRED','A source evidence reference is required',400)}
function dataClass(obj){return {...obj,dataClass:'DEMO_SYNTHETIC'}}
function checkedCommitments(s,ids){
  check(Array.isArray(ids)&&ids.length>0,'COMMITMENT_REQUIRED','At least one commitment is required',400);
  return unique(ids).map(id=>record(s.commitments,id,'Commitment').id);
}
function createCase(s,command,actor){
  role(actor,'EXPERT','OWNER','ASSESSOR','EXECUTIVE');
  const issue=record(s.issues,command.issueId,'Issue');
  const existing=s.cases.find(c=>c.issueId===issue.id);
  if(existing){scope(actor,existing);return existing;}
  const ids=checkedCommitments(s,command.commitmentIds);
  const unit=command.unit??issue.unit;
  check(txt(unit)&&txt(command.id),'BAD_INPUT','Case id and unit are required',400);
  check(!s.cases.some(c=>c.id===command.id),'DUPLICATE_ID','Case id already exists',409);
  const c=dataClass({id:command.id,issueId:issue.id,unit,commitmentIds:ids,
    solutionIds:s.solutions.filter(o=>o.issueId===issue.id).map(o=>o.id),state:'DRAFT',revision:0,level:1,createdBy:actor.id});
  scope(actor,c);s.cases.push(c);return c;
}
function addEvent(s,c,actor,command,previousState,context) {
  s.events??=[];
  s.events.push(dataClass({id:'WF:'+c.id+':'+c.revision,caseId:c.id,action:command.action,
    actorId:actor.id,actorRole:actor.role,at:context.now??new Date().toISOString(),
    reason:command.reason??null,previousState,state:c.state,revision:c.revision}));
}
function assessment(s,c,context,command,actor) {
  check(c.solutionIds.length>0,'NO_OPTIONS','No candidate solutions',409);
  const source=context.evaluations;
  check(source&&typeof source==='object','ASSESSMENT_REQUIRED','Server calculations are required',409);
  const options=c.solutionIds.map(id=>{
    const opt=record(s.solutions,id,'Solution');
    check(opt.issueId===c.issueId,'INVALID_LINK','Solution is not a candidate for this issue',409);
    const e=source instanceof Map?source.get(id):source[id];
    check(e&&[true,false,null].includes(e.feasible),'ASSESSMENT_REQUIRED','Missing option evaluation: '+id,409);
    const criteria=e.criteria??command.solutionCriteria?.[id];
    return {id,evaluation:structuredClone(e),score:solutionScore(criteria,e.feasible)};
  });
  const iss=issueSeverity(command.criteria);
  const routing=classifyLevel({score:iss,units:context.affectedUnits??[c.unit],hardL3:context.hardL3===true,outsideUnitAuthority:context.outsideUnitAuthority===true});
  c.level=Math.max(c.level??1,routing.minimumLevel);
  return {revision:c.revision+1,basisRevision:s.revision??null,policyId:WORKFLOW_POLICY.id,reviewerId:actor.id,iss,routing,requiredReviewUnits:unique(context.requiredReviewUnits??[]),options};
}
function approvedOption(s,c,command,context,actor) {
  const id=command.solutionId;
  const opt=record(s.solutions,id,'Solution');
  check(c.solutionIds.includes(id)&&opt.issueId===c.issueId,'INVALID_LINK','Selected solution is not linked to case issue',409);
  const reviewed=c.assessment?.options?.find(x=>x.id===id);
  check(reviewed?.evaluation.feasible===true,'INFEASIBLE','Reviewed option is not feasible');
  const fresh=context.evaluations instanceof Map?context.evaluations.get(id):context.evaluations?.[id];
  check(fresh?.feasible===true,'INFEASIBLE','Current option is not feasible');
  // Context is calculated by server. A changed evaluation requires re-assessment,
  // even when both results are feasible.
  check(JSON.stringify(fresh)===JSON.stringify(reviewed.evaluation),'STALE_ASSESSMENT','Option evidence changed; assess again');
  check(reviewed.score.status==='COMPLETE'||txt(command.scoreException),'SCORE_REQUIRED','Complete score or documented exception required');
  check(actor.id!==c.assessment.reviewerId,'SELF_APPROVAL','Independent decision required',403);
  if(c.level>=3){
    role(actor,'EXECUTIVE');
    const eligible=context.committeeMembers??[];
    const quorum=context.quorum??2;
    const support=(c.votes??[]).filter(v=>eligible.includes(v.actorId)&&v.solutionId===id&&v.assessmentRevision===c.assessment.revision&&v.vote==='YES');
    check(unique(support.map(v=>v.actorId)).length>=quorum,'QUORUM_REQUIRED','Committee quorum not met');
  }else if(c.level===2){
    role(actor,'OWNER','EXECUTIVE');
    const required=unique([...(context.requiredReviewUnits??[]),...(c.assessment?.requiredReviewUnits??[])]);
    check(required.length>0&&required.every(u=>(c.additionalInfo??[]).filter(v=>v.unit===u&&v.assessmentRevision===c.assessment.revision).at(-1)?.approved===true),'STAKEHOLDER_REVIEW_REQUIRED','Cross-unit approval incomplete');
  }else role(actor,'OWNER','EXECUTIVE');
  return {option:opt,reviewed};
}
// Pure command application; persistence and independent server-calculated feasibility live outside.
export function applyCommand(snapshot,command,actor,context={}){
  checkActor(actor);
  check(command&&txt(command.action),'BAD_INPUT','Action required',400);
  const s=structuredClone(snapshot);
  command={...command,action:command.action.toUpperCase()};
  s.cases??=[];s.issues??=[];s.solutions??=[];s.events??=[];s.lessons??=[];
  if(command.action==='CREATE_CASE') {
    reason(command); const size=s.cases.length;const c=createCase(s,command,actor);
    if(s.cases.length!==size)addEvent(s,c,actor,command,null,context);
    return s;
  }
  if(command.action==='REGISTER_ISSUE'){
    role(actor,'EXPERT','OWNER','ASSESSOR');
    reason(command);
    const i=command.issue;
    check(i&&txt(i.id)&&txt(i.title)&&txt(i.resourceId)&&txt(i.operationId)&&txt(i.projectId),'BAD_INPUT','Issue identity and resource/operation/project required',400);
    check(i.delayDays===null||finite(i.delayDays)&&i.delayDays>=0,'BAD_INPUT','Delay must be nonnegative or unknown',400);
    record(s.resources,i.resourceId,'Resource');record(s.operations,i.operationId,'Operation');record(s.projects,i.projectId,'Project');
    check(!s.issues.some(x=>x.id===i.id),'DUPLICATE_ID','Issue exists');
    const issue=dataClass({...i,unit:command.unit??i.unit});s.issues.push(issue);
    const c=createCase(s,{id:command.caseId,issueId:i.id,commitmentIds:command.commitmentIds,unit:command.unit},actor);
    c.state='REPORTED';c.revision=1;addEvent(s,c,actor,command,'DRAFT',context);return s;
  }
  if(command.action==='OPEN_COMMITMENT'){
    role(actor,'OWNER','ASSESSOR','EXECUTIVE');reason(command);
    record(s.commitments,command.commitmentId,'Commitment');
    const candidates=s.cases.filter(c=>c.commitmentIds.includes(command.commitmentId)&&(!command.issueId||c.issueId===command.issueId));
    check(candidates.length<=1,'AMBIGUOUS_CASE','Select an issue when several cases affect a commitment',409);
    if(candidates.length){scope(actor,candidates[0]);return s;}
    check(command.issueId,'ISSUE_REQUIRED','Choose or register the causal issue',400);
    const count=s.cases.length;const c=createCase(s,{id:command.caseId,issueId:command.issueId,commitmentIds:[command.commitmentId],unit:command.unit},actor);
    if(s.cases.length!==count)addEvent(s,c,actor,command,null,context);return s;
  }
  const c=record(s.cases,command.caseId,'Case');
  const now=context.now??new Date().toISOString();
  if(command.action!=='ACK_ASSIGNMENT'||!pendingAssignment(c,actor,command.assignmentId,now))scope(actor,c);reason(command);
  check(command.revision===version(c),'STALE_REVISION','Expected current case revision');
  const prev=c.state;
  switch(command.action){
    case 'DELEGATE': case 'ACK_ASSIGNMENT': case 'REVOKE_ASSIGNMENT': case 'TIMEOUT_ASSIGNMENT':
      state(c,'DRAFT','REPORTED','SCOPED','ASSESSED','APPROVED','EXECUTED','OBSERVED');
      applyGovernance(c,command,actor,now,context);break;
    case 'REPORT':
      role(actor,'EXPERT','OWNER','ASSESSOR');state(c,'DRAFT');
      c.state='REPORTED';c.reporterId=actor.id;break;
    case 'SCOPE':
      role(actor,'OWNER','ASSESSOR');state(c,'REPORTED','SCOPED');
      if(command.commitmentIds)c.commitmentIds=checkedCommitments(s,command.commitmentIds);
      check(c.commitmentIds.length>0,'COMMITMENT_REQUIRED','No affected commitments');
      c.state='SCOPED';break;
    case 'ADD_SOLUTION':{
      check(record(s.issues,c.issueId,'Issue').causeStatus!=='UNCONFIRMED','CAUSE_REQUIRED','Confirm a causal resource and operation before proposing interventions');
      role(actor,'EXPERT','OWNER','ASSESSOR');state(c,'REPORTED','SCOPED','ASSESSED');
      const o=command.solution;
      check(o&&txt(o.id)&&txt(o.title)&&o.issueId===c.issueId,'INVALID_LINK','Solution must belong to this case issue',400);
      check(!s.solutions.some(x=>x.id===o.id),'DUPLICATE_ID','Solution exists');
      check(o.cost===null||finite(o.cost)&&o.cost>=0,'BAD_INPUT','Cost nonnegative or unknown',400);
      check(o.recoveryDays===null||finite(o.recoveryDays)&&o.recoveryDays>=0,'BAD_INPUT','Recovery nonnegative or unknown',400);
      s.solutions.push(dataClass(o));c.solutionIds.push(o.id);c.state='SCOPED';break;
    }
    case 'ASSESS':
      role(actor,'ASSESSOR');state(c,'SCOPED','ASSESSED');
      c.assessment=assessment(s,c,context,command,actor);c.state='ASSESSED';break;
    case 'ADDITIONAL_INFO':
      role(actor,'ASSESSOR','OWNER');state(c,'ASSESSED');
      check(txt(command.text),'BAD_INPUT','Additional information required',400);
      requireEvidence(command.evidence);
      c.additionalInfo??=[];c.additionalInfo.push(dataClass({actorId:actor.id,unit:actor.unit,assessmentRevision:c.assessment.revision,revision:c.revision+1,text:command.text,approved:command.approved===true,evidence:command.evidence}));break;
    case 'ESCALATE':{
      role(actor,'OWNER','ASSESSOR','EXECUTIVE');state(c,'REPORTED','SCOPED','ASSESSED','APPROVED','EXECUTED','OBSERVED');
      const target=Number(command.level);
      check([1,2,3].includes(target)&&target!==c.level,'INVALID_LEVEL','Different valid level required',400);
      if(target<c.level)role(actor,'EXECUTIVE');
      const min=c.assessment?.routing?.minimumLevel??1;
      check(target>=min,'INVALID_LEVEL','Cannot reduce below scope minimum');
      c.escalations??=[];c.escalations.push({from:c.level,to:target,actorId:actor.id,reason:command.reason,revision:c.revision+1,at:now,due:dueDate(command.due,now,24),status:'PENDING_ACK'});
      c.level=target;break;
    }
    case 'ACK':
      role(actor,'OWNER','ASSESSOR','EXECUTIVE');check(c.escalations?.at(-1)?.status==='PENDING_ACK','INVALID_STATE','No pending escalation');
      const e=c.escalations.at(-1);if(e.to===3)role(actor,'EXECUTIVE');
      check(e.actorId!==actor.id,'SELF_ACK','Independent routing acknowledgement required',403);
      check(!deadlinePassed(e.due,now),'DEADLINE_EXPIRED','Escalation deadline elapsed');
      e.status='ACKNOWLEDGED';e.ackBy=actor.id;e.ackAt=now;break;
    case 'TIMEOUT_ESCALATION':{
      role(actor,'OWNER','EXECUTIVE');const e=c.escalations?.at(-1);
      check(e?.status==='PENDING_ACK'&&deadlinePassed(e.due,now),'INVALID_STATE','Escalation timeout not due');
      e.status='TIMED_OUT';e.timeoutAt=now;e.timeoutBy=actor.id;
      const to=Math.min(3,c.level+1);c.escalations.push({from:c.level,to,actorId:actor.id,reason:command.reason,revision:c.revision+1,at:now,due:dueDate(command.due,now,24),status:'PENDING_ACK'});c.level=to;
      break;
    }
    case 'VOTE':
      role(actor,'EXECUTIVE');state(c,'ASSESSED');check(c.level===3,'INVALID_LEVEL','No committee required');
      check((context.committeeMembers??[]).includes(actor.id),'FORBIDDEN','Not a committee member',403);
      check(['YES','NO','ABSTAIN'].includes(command.vote)&&c.solutionIds.includes(command.solutionId),'BAD_INPUT','Invalid vote or option',400);
      c.votes??=[];check(!c.votes.some(v=>v.actorId===actor.id&&v.assessmentRevision===c.assessment.revision),'DUPLICATE_VOTE','Already voted on this assessment');
      c.votes.push(dataClass({actorId:actor.id,solutionId:command.solutionId,vote:command.vote,reason:command.reason,assessmentRevision:c.assessment.revision,signatureStatus:'SIMULATED'}));break;
    case 'APPROVE':{
      state(c,'ASSESSED');check(!['PENDING_ACK','TIMED_OUT'].includes(c.escalations?.at(-1)?.status),'ACK_REQUIRED','Acknowledge pending escalation before approval');const {option,reviewed}=approvedOption(s,c,command,context,actor);
      // Freeze the latest explicit review per lesson for this option and assessment.
      // Advisory evidence only: no auto-selection or change to hard feasibility gates.
      const knowledgeReviews=[...new Map((c.knowledgeReviews??[]).filter(r=>r.assessmentRevision===c.assessment.revision&&r.solutionId===option.id).map(r=>[r.lessonKey,r])).values()];
      c.selectedSolutionId=option.id;
      c.approval=dataClass({revision:c.revision+1,actorId:actor.id,assessmentRevision:c.assessment.revision,solutionId:option.id,option:structuredClone(option),evaluation:structuredClone(reviewed.evaluation),score:reviewed.score,scoreException:command.scoreException??null,reason:command.reason,knowledgeReviews:structuredClone(knowledgeReviews)});
      c.state='APPROVED';break;
    }
    case 'DECLINE':
      role(actor,'OWNER','EXECUTIVE');state(c,'ASSESSED'); if(c.level===3)role(actor,'EXECUTIVE');
      c.decline=dataClass({revision:c.revision+1,actorId:actor.id,reason:command.reason,noAction:command.noAction===true});
      c.state='DECLINED';break;
    case 'EXECUTE':{
      role(actor,'EXPERT','OWNER');state(c,'APPROVED');
      const option=c.approval?.option;
      check(option&&c.selectedSolutionId===option.id,'APPROVAL_REQUIRED','Selected option not approved');
      const required=context.reservationRequired??Boolean(option.resourceId&&option.start!=null&&option.end!=null);
      if(required)check(context.hasReservation===true||(s.reservations??[]).some(r=>r.caseId===c.id&&r.solutionId===option.id&&activeReservation(r,now)),'RESERVATION_REQUIRED','Capacity reservation not secured');
      c.execution=dataClass({revision:c.revision+1,actorId:actor.id,approvalRevision:c.approval.revision,solutionId:option.id,reason:command.reason});c.state='EXECUTED';break;
    }
    case 'OBSERVE':
      role(actor,'EXPERT','OWNER');state(c,'EXECUTED');requireEvidence(command.observation?.evidence);
      c.observation=dataClass({...structuredClone(command.observation),actorId:actor.id,revision:c.revision+1,approvalRevision:c.approval.revision,executionRevision:c.execution.revision});c.state='OBSERVED';break;
    case 'VERIFY':
      role(actor,'ASSESSOR','OWNER','EXECUTIVE');state(c,'OBSERVED');
      check(actor.id!==c.observation.actorId&&actor.id!==c.execution.actorId,'SELF_VERIFY','Independent observation review required',403);
      requireEvidence(command.evidence);
      check(typeof command.accepted==='boolean','BAD_INPUT','Verification decision required',400);
      c.verification=dataClass({revision:c.revision+1,actorId:actor.id,observationRevision:c.observation.revision,accepted:command.accepted,evidence:command.evidence});break;
    case 'LEARN':{
      role(actor,'EXPERT','OWNER');state(c,'OBSERVED');
      check(c.verification?.accepted===true,'VERIFICATION_REQUIRED','Observation must be verified');
      const l=command.lesson;check(l&&txt(l.id)&&txt(l.title)&&txt(l.text),'BAD_INPUT','Lesson id, title and text required',400);
      check(!s.lessons.some(x=>x.id===l.id),'DUPLICATE_ID','Lesson exists');
      const issue=record(s.issues,c.issueId,'Issue');
      s.lessons.push(dataClass({id:l.id,title:l.title,text:l.text,...(typeof l.applicability==='string'&&l.applicability.trim()?{applicability:l.applicability.trim()}:{}),caseId:c.id,issueId:c.issueId,commitmentIds:[...c.commitmentIds],resourceId:issue.resourceId,
        observationRevision:c.observation.revision,approvalRevision:c.approval.revision,authorId:actor.id,source_reference:typeof c.observation.evidence==='string'?c.observation.evidence:JSON.stringify(c.observation.evidence),source_owner:actor.id,createdAt:new Date().toISOString(),status:'PROPOSED'}));
      c.lessonIds??=[];c.lessonIds.push(l.id);break;
    }
    case 'REVIEW_LESSON':{
      role(actor,'OWNER','ASSESSOR','EXECUTIVE');state(c,'OBSERVED');
      const l=record(s.lessons,command.lessonId,'Lesson');
      check(l.caseId===c.id&&l.observationRevision===c.observation.revision,'INVALID_LINK','Lesson is not for latest observation');
      check(l.authorId!==actor.id,'SELF_VERIFY','Independent lesson review required',403);
      check(typeof command.accepted==='boolean','BAD_INPUT','Lesson review decision required',400);
      l.status=command.accepted?'VERIFIED':'DECLINED';l.reviewerId=actor.id;l.reviewRevision=c.revision+1;break;
    }
    case 'CLOSE':
      role(actor,'OWNER','EXECUTIVE');state(c,'OBSERVED','DECLINED');
      if(c.state==='OBSERVED'){
        check(c.verification?.accepted===true,'VERIFICATION_REQUIRED','Observation must be verified');
        check(s.lessons.some(l=>l.caseId===c.id&&l.observationRevision===c.observation.revision&&l.status==='VERIFIED'),'LESSON_REQUIRED','Verified lesson is required');
      } else check(txt(c.decline?.reason),'REASON_REQUIRED','Decline reason required');
      c.state='CLOSED';break;
    case 'REOPEN':
      role(actor,'OWNER','EXECUTIVE');state(c,'CLOSED');
      c.history??=[];c.history.push(structuredClone({revision:c.revision,assessment:c.assessment,approval:c.approval,execution:c.execution,observation:c.observation,verification:c.verification,lessonIds:c.lessonIds,decline:c.decline}));
      delete c.assessment;delete c.approval;delete c.execution;delete c.observation;delete c.verification;delete c.selectedSolutionId;delete c.decline;c.lessonIds=[];c.state='SCOPED';break;
    default:fail('UNKNOWN_ACTION','Unknown workflow action',400);
  }
  c.revision=version(c)+1;addEvent(s,c,actor,command,prev,context);return s;
}
export function traceCase(snapshot,caseId){
  const c=record(snapshot.cases,caseId,'Case');
  return structuredClone({case:c,issue:record(snapshot.issues,c.issueId,'Issue'),commitments:snapshot.commitments.filter(x=>c.commitmentIds.includes(x.id)),solutions:snapshot.solutions.filter(x=>c.solutionIds.includes(x.id)),events:(snapshot.events??[]).filter(x=>x.caseId===caseId),lessons:(snapshot.lessons??[]).filter(x=>x.caseId===caseId)});
}
export function findCasesByCommitment(snapshot,id){return (snapshot.cases??[]).filter(c=>c.commitmentIds.includes(id)).map(c=>c.id)}
export function findCasesByIssue(snapshot,id){return (snapshot.cases??[]).filter(c=>c.issueId===id).map(c=>c.id)}
