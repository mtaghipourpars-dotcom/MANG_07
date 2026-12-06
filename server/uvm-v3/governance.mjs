// Demo governance policy. Server clock only; no inferred real organization authority.
import {PERSONAS} from './contract.mjs';
const unique=a=>[...new Set(a.filter(x=>typeof x==='string'&&x.length))];
const iso=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v.replace(/Z$/,v.includes('.')?'Z':'.000Z');
const err=(message,status=409)=>{throw Object.assign(Error(message),{status});};
export function dueDate(value,now,defaultHours=null) {
  if(!iso(now))err('Server time unavailable',500);
  if(value==null&&defaultHours!=null)return new Date(Date.parse(now)+defaultHours*3600000).toISOString();
  if(!iso(value)||Date.parse(value)<=Date.parse(now))err('Deadline must be a future UTC ISO timestamp',400);
  return new Date(value).toISOString();
}
export const deadlinePassed=(value,now)=>Boolean(value&&iso(value)&&iso(now)&&Date.parse(now)>=Date.parse(value));
export function assignmentActive(a,actor,now=new Date().toISOString()){
 return a.actorId===actor.id&&a.status==='ACKNOWLEDGED'&&(!a.role||a.role===actor.role)&&(!a.due||!deadlinePassed(a.due,now));
}
export function pendingAssignment(c,actor,id,now=new Date().toISOString()){
 return (c.assignments??[]).some(a=>a.actorId===actor.id&&a.id===id&&a.status==='PENDING'&&a.role===actor.role&&!deadlinePassed(a.due,now));
}
export function deriveGovernanceContext(snapshot,c,evaluations={}){
 if(!c)return {affectedUnits:[],requiredReviewUnits:[],committeeMembers:[PERSONAS.EXECUTIVE.id,PERSONAS.COMMITTEE.id],quorum:2};
 const issue=snapshot.issues.find(i=>i.id===c.issueId),resourceBy=id=>snapshot.resources.find(x=>x.id===id);
 const units=[c.unit,resourceBy(issue?.resourceId)?.owner];
 // Viable alternatives can involve owners and funding outside the case unit.
 // Blocked/unknown options cannot widen approval requirements or establish authority.
 for(const ev of Object.values(evaluations).filter(x=>x.feasible===true)){
  const o=ev.solution;
  if(!o)continue;
  for(const r of o.reservations??(o.resourceId?[{resourceId:o.resourceId}]:[]))units.push(resourceBy(r.resourceId)?.owner);
  if(o.donorCommitmentId){const co=snapshot.commitments.find(x=>x.id===o.donorCommitmentId);units.push(snapshot.projects.find(p=>p.id===co?.projectId)?.unit)}
  if(Number.isFinite(o.cost)&&o.cost>0)units.push('FINANCE');
 }
 if(c.level>=2||snapshot.commitments.some(x=>c.commitmentIds.includes(x.id)&&x.type==='COLLECTION'))units.push('FINANCE');
 const required=unique(units);
 return {affectedUnits:required,requiredReviewUnits:required,committeeMembers:[PERSONAS.EXECUTIVE.id,PERSONAS.COMMITTEE.id],quorum:2};
}
function actorFor(id){return Object.values(PERSONAS).find(p=>p.id===id)}
function createAssignment(c,actor,command,now,previous=null){
 const target=actorFor(command.actorId),successor=command.successorId?actorFor(command.successorId):null;
 if(!target||target.id===actor.id||!['EXPERT','OWNER','ASSESSOR'].includes(target.role))err('Invalid assignment target',400);
 // OWNER may delegate roles already within their authority, but cannot elevate to executive.
 if(command.successorId&&!successor)err('Invalid successor',400);
 if(successor&&(successor.id===target.id||successor.id===actor.id||successor.role!==target.role||successor.unit!==target.unit))err('Successor must have same role and unit',400);
 c.assignments??=[];
 if(c.assignments.some(a=>a.actorId===target.id&&['ACKNOWLEDGED','PENDING'].includes(a.status)&&!deadlinePassed(a.due,now)))err('An active assignment already exists');
 const due=dueDate(command.due,now),id='ASN:'+c.id+':'+(c.revision+1)+':'+c.assignments.length;
 c.assignments.push({id,actorId:target.id,role:target.role,unit:target.unit,successorId:successor?.id??null,
    assignedBy:actor.id,assignedAt:now,reason:command.reason,due,status:'PENDING',previousAssignmentId:previous,data_class:'DEMO_SYNTHETIC'});
}
export function applyGovernance(c,command,actor,now,context={}){
 const owner=actor.role==='OWNER'||actor.role==='EXECUTIVE';
 if(command.action==='DELEGATE'){
   if(!owner)err('Only owner or executive can delegate',403);
   const target=actorFor(command.actorId),units=context.affectedUnits??[c.unit];if(!target||!unique([c.unit,...units]).includes(target.unit))err('Target unit is not implicated in this case',403);
   createAssignment(c,actor,command,now);return;
 }
 const a=c.assignments?.find(x=>x.id===command.assignmentId);
 if(!a)err('Assignment not found',404);
 if(command.action==='ACK_ASSIGNMENT'){
  if(a.actorId!==actor.id||a.role!==actor.role)err('Only assigned actor can accept',403);
  if(a.status!=='PENDING'||deadlinePassed(a.due,now))err('Assignment is no longer eligible for acknowledgement');
  a.status='ACKNOWLEDGED';a.ackAt=now;return;
 }
 if(!owner)err('Only owner or executive can revoke or process timeout',403);
 if(!['PENDING','ACKNOWLEDGED'].includes(a.status))err('Assignment already ended');
 if(command.action==='REVOKE_ASSIGNMENT'){a.status='REVOKED';a.endedAt=now;a.endedBy=actor.id;a.endReason=command.reason;return;}
 if(command.action==='TIMEOUT_ASSIGNMENT'){
  if(!deadlinePassed(a.due,now))err('Assignment deadline has not elapsed');
  a.status='TIMED_OUT';a.endedAt=now;a.endedBy=actor.id;a.endReason=command.reason;
  if(a.successorId){
   createAssignment(c,actor,{actorId:a.successorId,due:command.due??dueDate(null,now,24),reason:command.reason},now,a.id);
  }else{
   c.escalations??=[];
   const from=c.level??1,to=Math.min(3,from+1);
   c.escalations.push({from,to,actorId:actor.id,reason:'Assignment timeout: '+command.reason,revision:c.revision+1,at:now,due:dueDate(null,now,24),status:'PENDING_ACK',assignmentId:a.id});
   c.level=to;
  }
  return;
 }
 err('Unknown governance command',400);
}
export function activeReservation(r,now=new Date().toISOString()){
 return ['RESERVED','ACTIVE','CONFIRMED'].includes(r.status??r.state)&&(!r.expiresAt||!deadlinePassed(r.expiresAt,now));
}
