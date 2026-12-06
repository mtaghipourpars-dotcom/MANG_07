// WP04. Explicit occurrence grouping. Event group identity is local to an operation.
// Same group is overlapping (maximum residual); distinct explicit groups are independent (sum).
// Unclassified historical records use the existing maximum convention; mixing them with
// classified records in one operation requires an explicit classification and returns unknown.
const finite = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const num = n => finite(n) ? n : null;
const active = i => !['CANCELLED','RESOLVED'].includes(i.status);
const approvedCase = c => c && c.approval?.option && ['APPROVED','EXECUTED','OBSERVED','CLOSED'].includes(c.state) && !c.decline;
const effective = (i,c) => {
  const d=num(i.delayDays);
  if (c?.verification?.accepted===true) return num(c.observation?.remainingDelayDays);
  if (!approvedCase(c)) return d;
  const r=num(c.approval.option.recoveryDays);
  return d===null || r===null ? null : Math.max(0,d-r);
};
function add(map,id,value) {
  const prev=Object.hasOwn(map,id)?map[id]:0;
  map[id]=prev===null||value===null?null:prev+value;
}
export function aggregateOccurrenceDelays(events) {
  const ops=new Map(), unknowns=[];
  for(const e of events) {
    if(!e.operationId)throw Error('issue missing operation');
    if(!ops.has(e.operationId))ops.set(e.operationId,[]);
    ops.get(e.operationId).push(e);
  }
  const delays={};
  for(const [op,rows] of ops) {
    const explicit=rows.filter(r=>typeof r.eventGroup==='string'&&r.eventGroup.trim());
    if(explicit.length&&explicit.length!==rows.length) {
      delays[op]=null;unknowns.push('unclassified overlap: '+op);continue;
    }
    const groups=new Map();
    for(const row of rows) {
      const group=explicit.length?row.eventGroup:'legacy-overlap';
      const v=num(row.delay);
      const prior=groups.get(group);
      groups.set(group, prior===null||v===null?null:Math.max(prior??0,v));
    }
    const values=[...groups.values()];
    delays[op]=values.includes(null)?null:values.reduce((a,b)=>a+b,0);
  }
  return {delays,unknowns};
}
// The counterfactual replaces only the evaluated issue. Approved interventions on
// other cases remain in the common baseline. Donor cost/delay is added exactly once
// per selected case; no per-commitment multiplication of the same penalty.
export function forecastDelays(snapshot,{candidate=null,candidates=candidate?[candidate]:[],withoutCandidate=false}={}) {
  const scenario=new Map();for(const o of candidates){if(!o.issueId||scenario.has(o.issueId))throw Error("one candidate per issue");scenario.set(o.issueId,o);}
  const cases=snapshot.cases??[], commitments=snapshot.commitments??[];
  const selected=new Map();
  for(const c of cases)if(approvedCase(c)){
    if(selected.has(c.issueId))throw Error('multiple approved interventions for one issue: '+c.issueId);
    selected.set(c.issueId,c);
  }
  const events=[];
  for(const i of snapshot.issues??[]) {
    const option=scenario.get(i.id);
    if(i.causeStatus==='UNCONFIRMED'){if(option)throw Error('cannot evaluate unconfirmed cause');continue;}
    if(!active(i)&&!option)continue;
    const c=selected.get(i.id);
    let delay=effective(i,c);
    if(option) {
      const d=num(i.delayDays),r=num(option.recoveryDays);
      delay=withoutCandidate?d:d===null||r===null?null:Math.max(0,d-r);
    }
    events.push({operationId:i.operationId,eventGroup:i.eventGroup,delay});
  }
  const result=aggregateOccurrenceDelays(events);
  const donors=[];
  for(const [issueId,c] of selected) {
    if(scenario.has(issueId))continue;
    donors.push(c.approval.option);
  }
  if(!withoutCandidate)donors.push(...candidates);
  for(const o of donors)if(o.donorCommitmentId){
    const c=commitments.find(c=>c.id===o.donorCommitmentId);
    if(!c)throw Error('unknown donor commitment: '+o.donorCommitmentId);
    add(result.delays,c.operationId,num(o.donorDelayDays));
  }
  return result;
}

// Cash principal is not value. Only timing benefit per distinct receipt event.
// For multiple legacy receipts with no explicit event identity, deduplication
// cannot be justified: return unknown until identity is supplied.
export function collectionTiming(snapshot,comparison,projectId,commitmentIds){
 const scope=commitmentIds?new Set(commitmentIds):null;
 const rows=(snapshot.commitments??[]).filter(c=>c.type==='COLLECTION'&&c.projectId===projectId&&(!scope||scope.has(c.id)));
 const issues=[],events=[];
 const before=new Map((comparison?.withoutAction?.commitments??[]).map(c=>[c.id,c]));
 const after=new Map((comparison?.withAction?.commitments??[]).map(c=>[c.id,c]));
 if(!rows.length)return {timingBenefit:null,events,issues:['CASH_BASIS_REQUIRED']};
 if(rows.length>1&&rows.some(c=>typeof c.financialEventId!=='string'||!c.financialEventId.trim()))return {timingBenefit:null,events,issues:['FINANCIAL_EVENT_ID_REQUIRED']};
 const groups=new Map();
 for(const row of rows){
  const id=row.financialEventId??row.id;
  const a=before.get(row.id)?.forecastFinish,b=after.get(row.id)?.forecastFinish;
  const recoveredDays=finite(a)&&finite(b)?a-b:null;
  const key=JSON.stringify([row.amount,row.annualRate,recoveredDays]);
  if(groups.has(id)&&groups.get(id).key!==key){
   issues.push('CONFLICTING_FINANCIAL_EVENT:'+id);continue;
  }
  if(!groups.has(id))groups.set(id,{key,id,commitmentIds:[],principal:num(row.amount),annualRate:num(row.annualRate),recoveredDays});
  groups.get(id).commitmentIds.push(row.id);
 }
 for(const {key,...event} of groups.values()){
  const valid=event.principal!==null&&event.annualRate!==null&&event.recoveredDays!==null;
  if(!valid)issues.push('CASH_BASIS_REQUIRED:'+event.id);
  events.push({...event,timingBenefit:valid?event.principal*event.annualRate*event.recoveredDays/365:null});
 }
 return {timingBenefit:issues.length?null:events.reduce((sum,e)=>sum+e.timingBenefit,0),events,issues};
}
