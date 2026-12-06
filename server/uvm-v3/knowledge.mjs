// WP-03: Human-reviewed lesson reuse. No lesson alters economic or operational inputs by itself.
import {getScope,authorizeRead} from './access.mjs';
import {WorkflowError} from './workflow.mjs';
const fail=(msg,status=409)=>{throw new WorkflowError('KNOWLEDGE_REVIEW',msg,status)};
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
function candidatesFor(store,s,scope,c){
 const issue=s.issues.find(x=>x.id===c.issueId);
 const matches=l=>{
  const result=[];
  if(l.issueId&&l.issueId===issue.id)result.push('SAME_ISSUE');
  if(l.resourceId&&l.resourceId===issue.resourceId)result.push('SAME_RESOURCE');
  if((l.commitmentIds??[]).some(x=>c.commitmentIds.includes(x)))result.push('SHARED_COMMITMENT');
  const p=l.projectId??s.issues.find(x=>x.id===l.issueId)?.projectId;
  if(p&&p===issue.projectId)result.push('SAME_PROJECT');
  return result;
 };
 const live=s.lessons.filter(l=>l.status==='VERIFIED'&&scope.caseIds.has(l.caseId)&&(l.caseId!==c.id||(c.history??[]).some(h=>h.approval?.revision===l.approvalRevision&&h.observation?.revision===l.observationRevision&&h.verification?.accepted===true))).flatMap(l=>{
  const matchReasons=matches(l);return matchReasons.length?[{key:'live:'+l.id,title:l.title,text:l.text,applicability:l.applicability??null,source:'LIVE_VERIFIED',status:l.status,sourceReference:l.source_reference,matchReasons}]:[];
 });
 const reset=(store.resetLessons?.()??[]).filter(r=>r.lesson.status==='VERIFIED'&&(scope.global||scope.within(r.unit))).flatMap(r=>{
  const matchReasons=matches({...r.lesson,projectId:r.projectId});return matchReasons.length?[{key:'reset:'+r.id,title:r.lesson.title,text:r.lesson.text,applicability:r.lesson.applicability??null,source:'RESET_ARCHIVE',status:r.lesson.status,sourceReference:r.lesson.source_reference,matchReasons}]:[];
 });
 // Legacy data has no V3 foreign-key mapping. Exact known topic match is advisory only.
 const legacy=store.historicalLessons().filter(l=>l.status==='ARCHIVED_LEGACY'&&l.observation?.outcome==='VERIFIED'&&l.topic==='FAT'&&/FAT/i.test(issue.operationId??'')).map(l=>({key:'legacy:'+l.id,title:l.title,text:l.text,applicability:l.applicability,source:'LEGACY_TOPICAL',status:l.status,sourceReference:l.source_reference,matchReasons:['TOPIC_FAT_NOT_IDENTITY']}));
 return [...live,...reset,...legacy];
}
function metrics(c){
 const reviews=c.knowledgeReviews??[], current=reviews.filter(r=>r.assessmentRevision===c.assessment?.revision);
 const frozen=c.approval?.knowledgeReviews??[], accepted=frozen.filter(r=>r.verdict==='ACCEPTED').length;
 const verified=c.verification?.accepted===true&&c.observation?.approvalRevision===c.approval?.revision;
 return {reviewCount:reviews.length,currentReviewedOptions:new Set(current.map(r=>r.solutionId)).size,approvedAcceptedCount:accepted,approvedRejectedCount:frozen.filter(r=>r.verdict==='REJECTED').length,
 verifiedOutcome:verified?{remainingDelayDays:c.observation.remainingDelayDays??null}:null,
 // Evidence of reuse is not evidence of causality or prevention.
 valueAttributedToLesson:null,recurrenceReduction:null};
}
export function knowledgeForCase(store,actor,caseId){
 const s=store.read(),q=getScope(s,actor);authorizeRead(q,'case',caseId);
 const c=s.cases.find(x=>x.id===caseId);
 return {caseId,caseRevision:c.revision,snapshotRevision:s.revision,candidates:candidatesFor(store,s,q,c),reviews:c.knowledgeReviews??[],metrics:metrics(c),mayReview:['OWNER','ASSESSOR','EXECUTIVE'].includes(actor.role)&&c.state==='ASSESSED'};
}
export function reviewKnowledge(store,actor,cmd){
 if(!['OWNER','ASSESSOR','EXECUTIVE'].includes(actor.role))fail('Review role required',403);
 if(!cmd||!nonempty(cmd.caseId)||!nonempty(cmd.lessonKey)||!nonempty(cmd.solutionId)||
 !['ACCEPTED','REJECTED'].includes(cmd.verdict)||!nonempty(cmd.rationale)||(cmd.verdict==='ACCEPTED'&&!nonempty(cmd.applicationPlan))||
 !Number.isSafeInteger(cmd.revision)||!Number.isSafeInteger(cmd.expectedRevision))fail('Review requires option, verdict, reason, current revisions, and application plan if accepted',400);
 store.transact(cmd.expectedRevision,s=>{
  const q=getScope(s,actor);authorizeRead(q,'case',cmd.caseId);
  const c=s.cases.find(x=>x.id===cmd.caseId);
  if(c.state!=='ASSESSED'||c.revision!==cmd.revision||!c.assessment)fail('Review only the current assessment revision');
  if(!c.solutionIds.includes(cmd.solutionId)||!c.assessment.options.some(x=>x.id===cmd.solutionId))fail('Option is not in this assessment');
  const lesson=candidatesFor(store,s,q,c).find(x=>x.key===cmd.lessonKey);
  if(!lesson)fail('Verified related lesson is not available in this scope',404);
  const revision=c.revision+1, id='KR:'+c.id+':'+revision;
  const review={id,lessonKey:lesson.key,source:lesson.source,matchReasons:lesson.matchReasons,sourceReference:lesson.sourceReference,lessonTitle:lesson.title,lessonApplicability:lesson.applicability,
   verdict:cmd.verdict,rationale:cmd.rationale.trim(),applicationPlan:cmd.verdict==='ACCEPTED'?cmd.applicationPlan.trim():null,
   actorId:actor.id,actorRole:actor.role,assessmentRevision:c.assessment.revision,solutionId:cmd.solutionId,revision,at:new Date().toISOString(),data_class:'DEMO_SYNTHETIC'};
  c.knowledgeReviews??=[];c.knowledgeReviews.push(review);c.revision=revision;
  s.events.push({id:'WF:'+c.id+':'+revision,caseId:c.id,action:'KNOWLEDGE_REVIEW',actorId:actor.id,actorRole:actor.role,revision,at:review.at,reason:review.rationale,previousState:c.state,state:c.state,data_class:'DEMO_SYNTHETIC'});
  return s;
 },{actor:actor.id,action:'KNOWLEDGE_REVIEW',reason:cmd.rationale});
 return knowledgeForCase(store,actor,cmd.caseId);
}
