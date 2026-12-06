// Demo-only personas: authentic session lookup is enforced, while persona selection is intentionally open.
// Central read and command scope. Calculations always run against the full portfolio, never a filtered graph.
import {WorkflowError} from './workflow.mjs';
import {assignmentActive,pendingAssignment} from './governance.mjs';
const denied=()=>new WorkflowError('NOT_FOUND','Record not found in active workspace',404);
const forbidden=()=>new WorkflowError('FORBIDDEN','Action outside authorized workspace',403);
const ids=rows=>new Set(rows.map(x=>x.id));
const all=['DELEGATE','ACK_ASSIGNMENT','REVOKE_ASSIGNMENT','TIMEOUT_ASSIGNMENT','TIMEOUT_ESCALATION','CREATE_CASE','REGISTER_ISSUE','OPEN_COMMITMENT','REPORT','SCOPE','ADD_SOLUTION','ASSESS','ADDITIONAL_INFO','ESCALATE','ACK','VOTE','APPROVE','DECLINE','RESERVE','EXECUTE','OBSERVE','VERIFY','LEARN','REVIEW_LESSON','CLOSE','REOPEN'];
export const WORKSPACE_POLICY=Object.freeze({
 EXPERT:{workspace:'Expert',level:1,cartable:'Operations',actions:['ACK_ASSIGNMENT','CREATE_CASE','REGISTER_ISSUE','REPORT','ADD_SOLUTION','EXECUTE','OBSERVE','LEARN']},
 OWNER:{workspace:'Owner',level:2,cartable:'Management',actions:['DELEGATE','ACK_ASSIGNMENT','REVOKE_ASSIGNMENT','TIMEOUT_ASSIGNMENT','TIMEOUT_ESCALATION','CREATE_CASE','REGISTER_ISSUE','OPEN_COMMITMENT','REPORT','SCOPE','ADD_SOLUTION','ADDITIONAL_INFO','ESCALATE','ACK','APPROVE','DECLINE','RESERVE','EXECUTE','OBSERVE','VERIFY','LEARN','REVIEW_LESSON','CLOSE','REOPEN']},
 ASSESSOR:{workspace:'Assessor',level:2,cartable:'Management',actions:['ACK_ASSIGNMENT','CREATE_CASE','REGISTER_ISSUE','OPEN_COMMITMENT','REPORT','SCOPE','ADD_SOLUTION','ASSESS','ADDITIONAL_INFO','ESCALATE','ACK','VERIFY','REVIEW_LESSON']},
 EXECUTIVE:{workspace:'Executive',level:3,cartable:'Executive',actions:['DELEGATE','REVOKE_ASSIGNMENT','TIMEOUT_ASSIGNMENT','TIMEOUT_ESCALATION','CREATE_CASE','OPEN_COMMITMENT','ESCALATE','ACK','VOTE','APPROVE','DECLINE','VERIFY','REVIEW_LESSON','CLOSE','REOPEN']}
});
export function getScope(s,actor) {
 const units=new Set(actor.units??[actor.unit]),global=actor.role==='EXECUTIVE';
 const within=u=>global||units.has('*')||units.has(u);
 const cases=s.cases.filter(c=>within(c.unit)||c.assignments?.some(a=>assignmentActive(a,actor)));
 const caseIds=ids(cases),caseIssueIds=new Set(cases.map(c=>c.issueId));
 const visibleCommitmentIds=new Set(cases.flatMap(c=>c.commitmentIds??[]));
 const ownedResources=ids(s.resources.filter(r=>within(r.owner)));
 const projectIds=ids(s.projects.filter(p=>within(p.unit)));
 for(const op of s.operations)if(op.resourceIds.some(r=>ownedResources.has(r)))projectIds.add(op.projectId);
 for(const i of s.issues)if(caseIssueIds.has(i.id))projectIds.add(i.projectId);
 for(const c of s.commitments)if(visibleCommitmentIds.has(c.id))projectIds.add(c.projectId);
 if(global)for(const p of s.projects)projectIds.add(p.id);
 const operations=s.operations.filter(o=>projectIds.has(o.projectId)),operationIds=ids(operations);
 const resourceIds=new Set([...ownedResources,...operations.flatMap(o=>o.resourceIds)]);
 const issues=s.issues.filter(i=>global||caseIssueIds.has(i.id)||(!s.cases.some(c=>c.issueId===i.id)&&within(i.unit??i.owner)&&projectIds.has(i.projectId)));
 const issueIds=ids(issues),commitmentIds=ids(s.commitments.filter(c=>projectIds.has(c.projectId)));
 return {actor,global,units,within,caseIds,projectIds,operationIds,resourceIds,issueIds,commitmentIds};
}
const visible=(set,id)=>set.has(id);
export function workspace(s,actor) {
 const q=getScope(s,actor), p=WORKSPACE_POLICY[actor.role];
 return {actor,workspace:p.workspace,level:p.level,cartable:p.cartable,actions:p.actions,caseIds:[...q.caseIds],projectIds:[...q.projectIds],scope:q.global?'PORTFOLIO':'UNIT_AND_ASSIGNMENTS',pendingAssignments:s.cases.flatMap(c=>(c.assignments??[]).filter(a=>pendingAssignment(c,actor,a.id)).map(a=>({caseId:c.id,assignmentId:a.id,revision:c.revision,due:a.due,assignedBy:a.assignedBy})))};
}
// Remove other projects from nested scenario comparison, preserving the calculated blocker decision.
// All financial details for in-scope projects are demo data and retained.
export function projectGraph(g,q) {
 if(q.global)return g;
 const pick=(arr,set)=>arr?.filter(x=>set.has(x));
 return {...g,
  operations:(g.operations??[]).filter(o=>q.operationIds.has(o.id)),
  commitments:(g.commitments??[]).filter(c=>q.commitmentIds.has(c.id)),
  keyResources:(g.keyResources??[]).filter(r=>q.resourceIds.has(r.id)).map(r=>({...r,projectIds:pick(r.projectIds,q.projectIds),operationIds:pick(r.operationIds,q.operationIds),criticalOperations:pick(r.criticalOperations,q.operationIds),commitmentIds:pick(r.commitmentIds,q.commitmentIds)})),
  unknowns:(g.unknowns??[]).filter(x=>[...q.operationIds,...q.commitmentIds].some(id=>x.endsWith(': '+id)))
 };
}
function safeOption(o,q){
 if(q.global||!o)return o;
 const x={...o};
 if(x.donorCommitmentId&&!q.commitmentIds.has(x.donorCommitmentId))delete x.donorCommitmentId;
 if(x.resourceId&&!q.resourceIds.has(x.resourceId))delete x.resourceId;
 if(Array.isArray(x.reservations))x.reservations=x.reservations.filter(r=>q.resourceIds.has(r.resourceId));
 return x;
}
function evaluation(e,q){
 if(q.global||!e)return e;
 const f=e.feasibility;
 if(!f)return e;
 const c=f.comparison;
 const scoped=c&&{...c,withoutAction:projectGraph(c.withoutAction,q),withAction:projectGraph(c.withAction,q),affectedCommitments:c.affectedCommitments.filter(a=>q.commitmentIds.has(a.id)),donorImpact:c.donorImpact.filter(a=>q.commitmentIds.has(a.id)),restrictedDonorCount:c.donorImpact.filter(a=>!q.commitmentIds.has(a.id)).length};
 const redact=b=>{
  if(b.code==='BLOCKED_DONOR'||b.code==='UNKNOWN_DONOR'){
   if(![...q.commitmentIds].some(id=>b.detail?.endsWith(': '+id)))return {code:b.code,detail:'Cross-workspace donor effect (detail restricted)'};
  }
  if(b.resourceId&&!q.resourceIds.has(b.resourceId))return {code:b.code,detail:'Cross-workspace resource effect (detail restricted)'};
  return b;
 };
 return {...e,solution:safeOption(e.solution,q),feasibility:{...f,blockers:f.blockers?.map(redact),unknowns:f.unknowns?.map(redact),reservations:f.reservations?.filter(r=>q.resourceIds.has(r.resourceId)),comparison:scoped}};
}
function safeCase(c,q){
 if(q.global)return c;
 const sanitize=x=>({...x,
 ...(x.assessment?{assessment:{...x.assessment,options:x.assessment.options?.map(o=>({...o,evaluation:evaluation(o.evaluation,q)}))}}:{}),
 ...(x.approval?{approval:{...x.approval,option:safeOption(x.approval.option,q),evaluation:evaluation(x.approval.evaluation,q)}}:{})
 });
 return {...sanitize(c),...(c.history?{history:c.history.map(sanitize)}:{})};
}
export function projectSnapshot(s,q) {
 if(q.global)return s;
 return {...s,
 products:s.products,projects:s.projects.filter(p=>q.projectIds.has(p.id)),
 wbs:s.wbs.filter(w=>q.projectIds.has(w.projectId)),orders:s.orders.filter(o=>q.projectIds.has(o.projectId)),
 operations:s.operations.filter(o=>q.operationIds.has(o.id)),confirmations:s.confirmations.filter(c=>q.operationIds.has(c.operationId)),postings:s.postings.filter(p=>q.projectIds.has(p.projectId)),
 resources:s.resources.filter(r=>q.resourceIds.has(r.id)),dependencies:s.dependencies.filter(d=>q.operationIds.has(d.from)&&q.operationIds.has(d.to)),
 commitments:s.commitments.filter(c=>q.commitmentIds.has(c.id)),issues:s.issues.filter(i=>q.issueIds.has(i.id)),
 solutions:s.solutions.filter(o=>q.issueIds.has(o.issueId)).map(o=>safeOption(o,q)),cases:s.cases.filter(c=>q.caseIds.has(c.id)).map(c=>safeCase(c,q)),
 events:s.events.filter(e=>q.caseIds.has(e.caseId)),reservations:s.reservations.filter(r=>q.caseIds.has(r.caseId)),lessons:s.lessons.filter(l=>q.caseIds.has(l.caseId))
 };
}
export function projectTrace(t,q){
 if(!visible(q.caseIds,t.case.id))throw denied();
 return {...t,case:safeCase(t.case,q),solutions:t.solutions.map(o=>safeOption(o,q))};
}
export function authorizeRead(q,collection,id){
 if(!visible(q[collection+'Ids'],id))throw denied();
}
export function projectOptions(o,q){return o.map(e=>evaluation(e,q));}
function reachable(s,operationId,commitmentId){
 const nodes=new Set([operationId]);let changed=true;
 while(changed){changed=false;for(const d of s.dependencies)if(nodes.has(d.from)&&!nodes.has(d.to)){nodes.add(d.to);changed=true;}}
 return s.commitments.some(c=>c.id===commitmentId&&nodes.has(c.operationId));
}
export function authorizeCommand(s,q,c){
 if(!c||typeof c.action!=='string'||!all.includes(c.action))throw new WorkflowError('BAD_INPUT','Unknown command',400);
 if(!WORKSPACE_POLICY[q.actor.role].actions.includes(c.action))throw forbidden();
 if(!Number.isSafeInteger(c.expectedRevision)&&c.expectedRevision!==undefined)throw new WorkflowError('BAD_INPUT','Invalid snapshot revision',400);
 if(c.action==='ACK_ASSIGNMENT'){
  const row=s.cases.find(x=>x.id===c.caseId);if(!row||!pendingAssignment(row,q.actor,c.assignmentId))throw denied();
 }else if(c.action==='REGISTER_ISSUE'){
  if(!q.within(c.unit??c.issue?.unit))throw forbidden();
  for(const [col,id] of [['project',c.issue?.projectId],['operation',c.issue?.operationId],['resource',c.issue?.resourceId]])authorizeRead(q,col,id);
 }else if(c.action==='CREATE_CASE'){
  authorizeRead(q,'issue',c.issueId);
  if(c.unit!=null&&!q.within(c.unit))throw forbidden();
  const issue=s.issues.find(i=>i.id===c.issueId);
  if(c.commitmentIds?.some(id=>!reachable(s,issue.operationId,id)))throw forbidden();
 }else if(c.action==='OPEN_COMMITMENT'){
  authorizeRead(q,'commitment',c.commitmentId);
  if(c.issueId){
   authorizeRead(q,'issue',c.issueId);
   const issue=s.issues.find(i=>i.id===c.issueId);
   if(!reachable(s,issue.operationId,c.commitmentId))throw forbidden();
  }else if(!s.cases.some(row=>q.caseIds.has(row.id)&&row.commitmentIds.includes(c.commitmentId)))throw denied();
  if(c.unit!=null&&!q.within(c.unit))throw forbidden();
 }else{
  authorizeRead(q,'case',c.caseId);
 }
 if(c.action==='ADD_SOLUTION'){
  if(c.solution?.resourceId)authorizeRead(q,'resource',c.solution.resourceId);
  for(const r of c.solution?.reservations??[])authorizeRead(q,'resource',r.resourceId);
  if(c.solution?.donorCommitmentId)authorizeRead(q,'commitment',c.solution.donorCommitmentId);
 }
}
