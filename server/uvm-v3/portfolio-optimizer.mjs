// WP-06: deterministic, bounded, read-only scenario search. It never approves or reserves.
import {graphImpact,evaluateFeasibility,checkReservations} from './resources.mjs';
import {forecastDelays} from './forecast.mjs';
import {calculatePerformance,evaluateEconomicOption} from './economics.mjs';
import {AS_OF,DATA_CLASS} from './contract.mjs';

const nonneg=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const editable=new Set(['DRAFT','REPORTED','SCOPED','ASSESSED']);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const sum=values=>values.reduce((a,b)=>a+b,0);
const EPS=1e-9;
const mandatory=(condition,error)=>{if(!condition)throw Error(error);};
const key=x=>JSON.stringify(x.choices.map(y=>[y.caseId,y.solutionId]));
const nullable=v=>finite(v)?v:null;

function choiceRows(groups,selected){
 const byCase=new Map(selected.map(x=>[x.caseId,x]));
 return groups.map(g=>({caseId:g.caseId,projectId:g.projectId,issueId:g.issueId,
  solutionId:byCase.get(g.caseId)?.id??null, action:byCase.has(g.caseId)?'INTERVENE':'NO_ACTION'}));
}
function reservationClockView(snapshot,now,nowUtc){
 // The workflow uses UTC expiry; historical fixtures use relative numeric day.
 // Normalize only with the corresponding clock. Unknown expiry remains visible
 // to checkReservations, which refuses to rank it when no clock is supplied.
 return {...snapshot,reservations:(snapshot.reservations??[]).flatMap(r=>{
  const expiry=r.expiresAt;
  if(expiry==null)return [r];
  const relative=typeof expiry==='number';
  const expiryTime=relative?expiry:typeof expiry==='string'?Date.parse(expiry):NaN;
  const clock=relative?now:nowUtc===undefined?undefined:Date.parse(nowUtc);
  if(!finite(expiryTime)||!finite(clock))return [r];
  return clock>=expiryTime?[]:[{...r,expiresAt:null}];
 })};
}
function collectCashEvents(snapshot,before,after,affected){
 const cash=(snapshot.commitments??[]).filter(c=>c.type==='COLLECTION');
 const byId=new Map(cash.map(c=>[c.id,c]));
 const events=new Map(), beforeMap=new Map(before.commitments.map(c=>[c.id,c])), afterMap=new Map(after.commitments.map(c=>[c.id,c]));
 for(const c of cash){
  // Explicit event identity deduplicates a shared receivable across prerequisites.
  // Otherwise the unique commitment id is the only evidence-backed identity.
  const id=c.financialEventId??c.collectionEventId??c.id;
  if(!events.has(id))events.set(id,[]);
  events.get(id).push(c.id);
 }
 const result=[], unknowns=[];
 const ambiguousProjects=new Set();
 for(const projectId of new Set(cash.filter(c=>affected.has(c.id)).map(c=>c.projectId))){
  const rows=cash.filter(c=>c.projectId===projectId);
  if(rows.length>1&&rows.some(c=>!c.financialEventId&&!c.collectionEventId)&&rows.some(c=>beforeMap.get(c.id)?.forecastFinish!==afterMap.get(c.id)?.forecastFinish)){
   ambiguousProjects.add(projectId);unknowns.push('AMBIGUOUS_COLLECTION_IDENTITY:'+projectId);
  }
 }
 for(const [eventId,ids] of events){
  if(ids.some(id=>ambiguousProjects.has(byId.get(id).projectId)))continue;
  if(!ids.some(id=>affected.has(id)))continue;
  const a=ids.map(id=>beforeMap.get(id)?.forecastFinish),b=ids.map(id=>afterMap.get(id)?.forecastFinish);
  // One receipt becomes collectible after its last prerequisite, not once per path.
  if(a.some(x=>!finite(x))||b.some(x=>!finite(x))){unknowns.push('UNKNOWN_COLLECTION_FORECAST:'+eventId);continue;}
  const days=Math.max(...a)-Math.max(...b);
  if(Math.abs(days)<=EPS)continue; // known unchanged event contributes zero; missing amount does not matter here
  const principals=ids.map(id=>{const c=byId.get(id);return c.amount??c.principal;});
  const rates=ids.map(id=>byId.get(id).annualRate);
  const currencies=ids.map(id=>byId.get(id).currency??snapshot.projects.find(p=>p.id===byId.get(id).projectId)?.currency);
  if(!principals.every(nonneg)||!rates.every(nonneg)||!principals.every(x=>x===principals[0])||
    !rates.every(x=>x===rates[0])||!currencies.every(x=>x==='M_TOMAN')){
   unknowns.push('UNKNOWN_OR_CONFLICTING_COLLECTION_BASIS:'+eventId);continue;
  }
  result.push({eventId,commitmentIds:[...ids].sort(cmp),beforeDay:Math.max(...a),afterDay:Math.max(...b),recoveredDays:days,
   principal:principals[0],annualRate:rates[0],timingBenefit:principals[0]*rates[0]*days/365});
 }
 return {events:result,timingBenefit:unknowns.length?null:sum(result.map(x=>x.timingBenefit)),unknowns};
}
function evaluateBundle(snapshot,groups,selected,baseline,{fundingBudget,now}){
 const choices=choiceRows(groups,selected);
 const base={choices,selectedCount:selected.length};
 if(!selected.length)return {...base,feasibility:'FEASIBLE',netValue:0,costBenefit:0,timingBenefit:0,solutionCost:0,affectedCommitments:[],collectionEvents:[],blockers:[],unknowns:[]};
 const blockers=[],unknowns=[];
 const projectIds=selected.map(s=>s.projectId),issues=selected.map(s=>s.issueId);
 if(new Set(issues).size!==issues.length)blockers.push('DUPLICATE_ISSUE');
 // The source estimates are project-wide ETC, not disjoint marginal estimates.
 // Reject concurrent alternatives within the same project to avoid false additivity.
 if(new Set(projectIds).size!==projectIds.length)blockers.push('OVERLAPPING_PROJECT_COST_BASIS');
 const cost=sum(selected.map(s=>s.option.cost));
 if(cost>0&&fundingBudget===null)unknowns.push('SHARED_FUNDING_BUDGET_REQUIRED');
 else if(fundingBudget!==null&&cost>fundingBudget+EPS)blockers.push('SHARED_FUNDING_BUDGET_EXCEEDED');
 const demands=selected.flatMap(s=>s.feasibility.reservations??[]);
 const gate=checkReservations(snapshot,demands,{now});
 blockers.push(...gate.blockers.map(b=>b.code+':'+b.resourceId));
 unknowns.push(...gate.unknowns.map(b=>b.code+':'+b.resourceId));
 if(blockers.length||unknowns.length)return {...base,feasibility:blockers.length?'BLOCKED':'WAIT_EVIDENCE',netValue:null,costBenefit:null,timingBenefit:null,solutionCost:cost,blockers,unknowns};
 let after, forecast;
 try {
  forecast=forecastDelays(snapshot,{candidates:selected.map(s=>s.option)});
  after=graphImpact(snapshot,forecast);
 }catch(e){return {...base,feasibility:'WAIT_EVIDENCE',netValue:null,costBenefit:null,timingBenefit:null,solutionCost:cost,blockers,unknowns:['UNKNOWN_GRAPH:'+e.message]};}
 const beforeMap=new Map(baseline.commitments.map(c=>[c.id,c]));
 const changed=after.commitments.filter(c=>{const p=beforeMap.get(c.id);return p.forecastFinish!==c.forecastFinish||p.late!==c.late;});
 const explicitDonors=new Set(selected.map(s=>s.option.donorCommitmentId).filter(Boolean));
 const impactedIds=new Set(selected.flatMap(s=>s.commitmentIds));
 const affected=new Set(changed.map(c=>c.id));
 for(const c of after.commitments)if(impactedIds.has(c.id)||explicitDonors.has(c.id))affected.add(c.id);
 const impactRows=after.commitments.filter(c=>affected.has(c.id)).map(c=>{
  const p=beforeMap.get(c.id);
  return {id:c.id,projectId:c.projectId,type:c.type,dueDay:nullable(c.dueDay),withoutActionFinish:nullable(p.forecastFinish),withActionFinish:nullable(c.forecastFinish),
    withoutActionLate:nullable(p.late),withActionLate:nullable(c.late),recoveredDays:finite(p.forecastFinish)&&finite(c.forecastFinish)?p.forecastFinish-c.forecastFinish:null,
    donor:explicitDonors.has(c.id)||!projectIds.includes(c.projectId)};
 });
 for(const row of impactRows){
  if(!finite(row.withActionLate)||!finite(row.withoutActionLate))unknowns.push('UNKNOWN_COMMITMENT:'+row.id);
  else if(row.donor&&row.withActionLate>row.withoutActionLate+EPS)blockers.push('BLOCKED_DONOR:'+row.id);
 }
 const cash=collectCashEvents(snapshot,baseline,after,affected);
 unknowns.push(...cash.unknowns);
 const cb=selected.every(s=>finite(s.costBenefit))?sum(selected.map(s=>s.costBenefit)):null;
 if(cb===null)unknowns.push('COST_BASIS_REQUIRED');
 const feasibility=blockers.length?'BLOCKED':unknowns.length?'WAIT_EVIDENCE':'FEASIBLE';
 return {...base,feasibility,
  netValue:feasibility==='FEASIBLE'?cb+cash.timingBenefit:null,
  costBenefit:cb,timingBenefit:cash.timingBenefit,solutionCost:cost,
  affectedCommitments:impactRows,collectionEvents:cash.events,blockers:[...new Set(blockers)],unknowns:[...new Set(unknowns)]};
}
function better(a,b){
 if(a.netValue>b.netValue+EPS)return true;
 if(a.netValue<b.netValue-EPS)return false;
 if(a.solutionCost!==b.solutionCost)return a.solutionCost<b.solutionCost;
 if(a.selectedCount!==b.selectedCount)return a.selectedCount<b.selectedCount;
 return key(a)<key(b);
}
/**
 * Compare a finite explicit set of open cases, one intervention per case or no-action.
 * fundingBudget: additional pooled expenditure cap (M_TOMAN), explicit evidence/user assumption.
 * maxCombinations: strict upper bound on complete bundle evaluation. Results never imply approval.
 */
export function optimizePortfolio(snapshot,{caseIds,fundingBudget=null,now,nowUtc,maxCombinations=2000}={}){
 mandatory(snapshot&&Array.isArray(snapshot.cases),'snapshot required');
 mandatory(Array.isArray(caseIds)&&caseIds.length>=1&&caseIds.length<=8&&caseIds.every(id=>typeof id==='string'&&id)&&new Set(caseIds).size===caseIds.length,'select 1–8 distinct caseIds');
 mandatory(Number.isInteger(maxCombinations)&&maxCombinations>=1&&maxCombinations<=10000,'maxCombinations must be 1–10000');
 mandatory(fundingBudget===null||nonneg(fundingBudget),'fundingBudget must be nonnegative or null');
 mandatory(now===undefined||nonneg(now),'now must be a numeric relative day');
 mandatory(nowUtc===undefined||(typeof nowUtc==='string'&&Number.isFinite(Date.parse(nowUtc))),'nowUtc must be an ISO timestamp');
 snapshot=reservationClockView(snapshot,now,nowUtc);
 const groups=[...caseIds].sort(cmp).map(caseId=>{
  const c=snapshot.cases.find(c=>c.id===caseId);
  mandatory(c&&editable.has(c.state),'case unavailable for optimization: '+caseId);
  mandatory(!(snapshot.reservations??[]).some(r=>r.caseId===caseId&&['RESERVED','ACTIVE','CONFIRMED'].includes(r.status??'ACTIVE') ),'case already reserved: '+caseId);
  const issue=snapshot.issues.find(i=>i.id===c.issueId);
  mandatory(issue&&!['CANCELLED','RESOLVED'].includes(issue.status),'active issue required: '+caseId);
  const perf=calculatePerformance(snapshot,issue.projectId,AS_OF);
  const options=snapshot.solutions.filter(o=>o.issueId===issue.id&&(!c.solutionIds||c.solutionIds.includes(o.id))).sort((a,b)=>cmp(a.id,b.id)).map(option=>{
   const feasibility=evaluateFeasibility(snapshot,option,{caseId});
   const e=evaluateEconomicOption({ac:perf.ac,etcWithout:option.etcWithout,etcWith:option.etcWith,solutionCost:option.cost,costIncluded:option.costIncluded??false,currency:perf.currency});
   return {id:option.id,caseId,issueId:issue.id,projectId:issue.projectId,commitmentIds:c.commitmentIds??[],option,feasibility,costBenefit:perf.currency==='M_TOMAN'?e.costBenefit:null};
  });
  return {caseId,issueId:issue.id,projectId:issue.projectId,options};
 });
 const combinations=groups.reduce((n,g)=>n*BigInt(1+g.options.length),1n);
 const baseline=graphImpact(snapshot,forecastDelays(snapshot));
 const counts={evaluated:0,feasible:0,blocked:0,waitEvidence:0,rankedInterventions:0};
 const exclusionCounts={};
 const bump=(x)=>{exclusionCounts[x]=(exclusionCounts[x]??0)+1;};
 const excluded=groups.flatMap(g=>g.options.filter(o=>o.feasibility.status!=='FEASIBLE').map(o=>({caseId:g.caseId,solutionId:o.id,feasibility:o.feasibility.status,blockers:o.feasibility.blockers,unknowns:o.feasibility.unknowns})));
 const choices=groups.map(g=>[null,...g.options]);
 let recommendation=null,bestIntervention=null;
 function visit(depth,selected){
  if(counts.evaluated>=maxCombinations)return;
  if(depth!==groups.length){
   for(const option of choices[depth]){visit(depth+1,option?[...selected,option]:selected);if(counts.evaluated>=maxCombinations)break;}
   return;
  }
  counts.evaluated++;
  let bundle;
  const bad=selected.filter(o=>o.feasibility.status!=='FEASIBLE');
  if(bad.length){
   const blockers=bad.flatMap(o=>o.feasibility.blockers.map(b=>b.code));
   const unknowns=bad.flatMap(o=>o.feasibility.unknowns.map(b=>b.code));
   bundle={choices:choiceRows(groups,selected),selectedCount:selected.length,feasibility:blockers.length?'BLOCKED':'WAIT_EVIDENCE',blockers,unknowns,netValue:null};
  }else bundle=evaluateBundle(snapshot,groups,selected,baseline,{fundingBudget});
  if(bundle.feasibility==='BLOCKED'){counts.blocked++;for(const x of bundle.blockers)bump(x);return;}
  if(bundle.feasibility==='WAIT_EVIDENCE'){counts.waitEvidence++;for(const x of bundle.unknowns)bump(x);return;}
  counts.feasible++;
  if(bundle.selectedCount){counts.rankedInterventions++;if(!bestIntervention||better(bundle,bestIntervention))bestIntervention=bundle;}
  if(!recommendation||better(bundle,recommendation))recommendation=bundle;
 }
 visit(0,[]);
 const truncated=BigInt(counts.evaluated)<combinations;
 const status=truncated?'SEARCH_LIMIT_REACHED':!bestIntervention?(counts.waitEvidence?'WAIT_EVIDENCE':'NO_FEASIBLE_INTERVENTION'):recommendation.selectedCount?'FEASIBLE_RECOMMENDATION':'NO_ACTION_PREFERRED';
 return {policyVersion:'PVPT-PORTFOLIO-1',data_class:DATA_CLASS,sourceRevision:snapshot.revision??null,asOf:AS_OF,currency:'M_TOMAN',
  status,truncated,optimalWithinModeledSearch:!truncated,optimalityScope:'KNOWN_FEASIBLE_RANKABLE_BUNDLES_ONLY',unresolvedUnknowns:counts.waitEvidence>0,counts,totalCombinations:combinations.toString(),maxCombinations,
  fundingBudget,fundingBasis:fundingBudget===null?'UNKNOWN':'CALLER_ASSUMPTION_ADDITIONAL_BUDGET',now:now??null,nowUtc:nowUtc??null,
  caseIds:groups.map(g=>g.caseId),recommendation,bestIntervention,noAction:choiceRows(groups,[]),excluded,exclusionCounts,
  requiresHumanApproval:true,assumptions:[
   'Forecast-only delta versus the current no-additional-action portfolio; no approval or reservation is performed.',
   'One option per case; concurrent project-wide ETC estimates for one project are rejected rather than added.',
   'Distinct financial events counted once by commitment or explicit collection-event identity; principal is not benefit.',
   'Individual feasibility, combined reservation and shared funding gates precede ranking. No-action retains existing forecasts.',
   'Search enumerates sorted case and option IDs; when truncated, recommendation is best observed, not a proved optimum.'
  ]};
}
