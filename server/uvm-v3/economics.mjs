// PVPT V3 demo: pure arithmetic, evidence-derived actuals, no access to ERP.
// Amounts are in M_TOMAN and dates are ISO calendar dates (UTC cutoff).
const finite = Number.isFinite;
const nonneg = n => finite(n) && n >= 0;
const ratio = (n, d) => finite(n) && finite(d) && d > 0 ? n / d : null;
const delta = (a, b) => finite(a) && finite(b) ? a - b : null;
const pct = (n, d) => { const r = ratio(n,d); return r === null ? null : 100 * r; };
const total = numbers => numbers.length && numbers.every(finite) ? numbers.reduce((a,b)=>a+b,0) : null;
const dateOnly = s => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(s)) return null;
  const d = s.slice(0,10), t = Date.parse(d + 'T00:00:00Z');
  return finite(t) && new Date(t).toISOString().slice(0,10) === d ? d : null;
};
const closeEnough = (a,b) => Math.abs(a-b) <= 1e-9 * Math.max(1,Math.abs(a),Math.abs(b));

// Deduplicate exact source records; conflicting identities invalidate completeness.
function uniqueRows(rows, key, issues) {
  const seen = new Map(), out = [];
  for (const row of rows) {
    const id = key(row);
    if (typeof id !== 'string' || !id) { issues.push('MISSING_ID'); continue; }
    if (seen.has(id)) {
      const a = seen.get(id);
      const eq = [...new Set([...Object.keys(a),...Object.keys(row)])].every(k =>
        JSON.stringify(a[k]) === JSON.stringify(row[k]));
      if (!eq) issues.push('CONFLICTING_ID:' + id);
      continue;
    }
    seen.set(id,row); out.push(row);
  }
  return out;
}

function eligible(rows, asOf, issues) {
  return rows.filter(r => {
    const date = dateOnly(r.date);
    if (!date) {issues.push('BAD_DATE:' + r.id); return false;}
    if (date > asOf) return false;
    if (r.verified !== true) {issues.push('UNVERIFIED:' + r.id); return false;}
    return true;
  });
}

// A reversal is an explicit negative/cancelling quantity, linked to a prior
// original. Positive reversal magnitude is also accepted. Unknown references,
// duplicate/excess cumulative reversals or reversing a reversal are rejected.
function signedNet(rows, value, issues, allowSigned=false) {
  const originals = new Map(), reversed = new Map();
  for (const r of rows) {
    if (r.reversalOf == null || r.reversalOf === '') {
      if (!(allowSigned ? finite(r[value]) : nonneg(r[value]))) {issues.push('BAD_VALUE:' + r.id); continue;}
      originals.set(r.id,r);
    }
  }
  let sum = 0;
  for (const r of originals.values()) sum += r[value];
  for (const r of rows) {
    if (r.reversalOf == null || r.reversalOf === '') continue;
    const original = originals.get(r.reversalOf);
    const originalDate = original && dateOnly(original.date), reversalDate = dateOnly(r.date);
    if (!original || originalDate > reversalDate || !finite(r[value])) {issues.push('INVALID_REVERSAL:' + r.id);continue;}
    const magnitude = Math.abs(r[value]), used = reversed.get(original.id) || 0;
    if (used + magnitude > Math.abs(original[value]) && !closeEnough(used+magnitude,Math.abs(original[value]))) {
      issues.push('EXCESS_REVERSAL:' + r.id); continue;
    }
    reversed.set(original.id, used + magnitude);
    sum -= Math.sign(original[value]) * magnitude;
  }
  return sum;
}

function plannedFraction(op, asOf) {
  // Optional time-phased immutable plan snapshots. For simple demo baselines,
  // plannedFraction is the as-of snapshot; changing date never rewrites it.
  if (Array.isArray(op.planByDate)) {
    const valid = op.planByDate.filter(x=>dateOnly(x.date) && dateOnly(x.date)<=asOf)
      .sort((a,b)=>dateOnly(a.date).localeCompare(dateOnly(b.date)));
    if (!valid.length) return null;
    const n=valid.at(-1).fraction;
    return nonneg(n)&&n<=1?n:null;
  }
  const n=op.plannedFraction;
  return nonneg(n)&&n<=1?n:null;
}
function earnedFraction(method, actualFraction) {
  if (!nonneg(actualFraction) || actualFraction>1) return null;
  if (method === 'PERCENT') return actualFraction;
  if (method === '0/100' || method === 'ZERO_100') return actualFraction >= 1 ? 1 : 0;
  if (method === '50/50' || method === 'FIFTY_50') return actualFraction >= 1 ? 1 : actualFraction > 0 ? .5 : 0;
  return null;
}

export function calculateProgress(snapshot, projectId, asOf) {
  asOf = dateOnly(asOf);
  if (!asOf) throw new RangeError('INVALID_AS_OF');
  const project=snapshot.projects?.find(p=>p.id===projectId);
  if (!project) throw new RangeError('UNKNOWN_PROJECT');
  const issues=[], sourceRefs=[];
  const all=uniqueRows((snapshot.operations||[]).filter(o=>o.projectId===projectId),o=>o.id, issues);
  const globalInvalid=issues.length>0;
  const parentIds=new Set(all.map(o=>o.parentId).filter(Boolean));
  const ops=all.filter(o=>!parentIds.has(o.id)&&o.isLeaf!==false);
  if (!ops.length) issues.push('NO_LEAF_OPERATIONS');
  const details=ops.map(op=>{
    const errors=[];
    const records=uniqueRows((snapshot.confirmations||[]).filter(c=>c.operationId===op.id),r=>r.id,errors);
    const admitted=eligible(records,asOf,errors);
    const hasEvidence=admitted.length || (op.confirmationsComplete===true || project.confirmationsComplete===true);
    let actual=hasEvidence?signedNet(admitted,'quantity',errors):null;
    const plannedQty=nonneg(op.plannedQty)?op.plannedQty:null, weight=nonneg(op.weight)?op.weight:null;
    if (actual!==null&&(actual<0 || (plannedQty!==null && actual>plannedQty && !closeEnough(actual,plannedQty)))) errors.push('QUANTITY_OUT_OF_BOUNDS');
    if (errors.length) actual=null;
    if (actual!==null&&plannedQty!==null&&closeEnough(actual,plannedQty)) actual=plannedQty;
    const frac=ratio(actual,plannedQty);
    const plan=plannedFraction(op,asOf);
    const earned=earnedFraction(op.earnedMethod??'PERCENT',frac);
    const budget=nonneg(op.budget)?op.budget:null;
    if (!hasEvidence) errors.push('MISSING_CONFIRMATION');
    if (plannedQty===null || plannedQty===0 || weight===null) errors.push('BAD_PP_BASIS');
    if (budget===null) errors.push('MISSING_BUDGET');
    if (plan===null) errors.push('MISSING_PLAN_FRACTION');
    if (earned===null) errors.push('MISSING_EARNED_FRACTION');
    issues.push(...errors.map(e=>op.id+':'+e));
    sourceRefs.push(...admitted.map(r=>r.id));
    const den=plannedQty!==null&&plannedQty>0&&weight!==null?plannedQty*weight:null;
    return {operationId:op.id,wbsId:op.wbsId??null,orderId:op.orderId??null,budget,plannedQty,weight,actualQty:actual,
      plannedFraction:plan,earnedFraction:earned,physicalFraction:frac,
      ppDen:den,actualWeight:actual!==null&&den!==null?actual*weight:null,
      planWeight:den!==null&&plan!==null?den*plan:null,
      pv:budget!==null&&plan!==null?budget*plan:null,ev:budget!==null&&earned!==null?budget*earned:null,issues:errors,sourceRefs:admitted.map(r=>r.id)};
  });
  const bac=nonneg(project.bac)?project.bac:null;
  const scopeBudget=total(details.map(d=>d.budget));
  const reconciled=bac!==null&&scopeBudget!==null&&closeEnough(bac,scopeBudget);
  if (!reconciled) issues.push('BAC_NOT_RECONCILED');
  const denominator=total(details.map(d=>d.ppDen));
  const pp=globalInvalid?null:pct(total(details.map(d=>d.actualWeight)),denominator);
  const plannedPp=globalInvalid?null:pct(total(details.map(d=>d.planWeight)),denominator);
  const pv=reconciled&&!globalInvalid?total(details.map(d=>d.pv)):null;
  const ev=reconciled&&!globalInvalid?total(details.map(d=>d.ev)):null;
  return {projectId,asOf,bac,scopeBudget,reconciled,pp,plannedPp,pv,ev,details,issues,sourceRefs};
}

export function aggregateActualCost(snapshot,projectId,asOf,{currency='M_TOMAN',period=null}={}) {
  asOf=dateOnly(asOf);
  if (!asOf) throw new RangeError('INVALID_AS_OF');
  const project=snapshot.projects?.find(p=>p.id===projectId);
  if (!project) throw new RangeError('UNKNOWN_PROJECT');
  if (period!==null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new RangeError('INVALID_PERIOD');
  const issues=[], excluded=[], sourceRefs=[];
  const records=uniqueRows((snapshot.postings||[]).filter(p=>p.projectId===projectId),p=>p.id,issues);
  const subset=records.filter(p=>{
    const date=dateOnly(p.date);
    if (!date) {issues.push('BAD_DATE:'+p.id);return false;}
    if (date>asOf||(period!==null&&date.slice(0,7)!==period)) {excluded.push({id:p.id,reason:'OUTSIDE_PERIOD'});return false;}
    const kind=p.kind;
    if (['FORECAST','COMMITTED','COMMITMENT','ESTIMATE','ENCUMBRANCE','PLAN'].includes(kind)) {excluded.push({id:p.id,reason:'NOT_ACTUAL'}); return false;}
    if (p.verified!==true) {excluded.push({id:p.id,reason:'UNVERIFIED'});issues.push('UNVERIFIED:'+p.id);return false;}
    if (p.currency!==currency) {excluded.push({id:p.id,reason:'UNMATCHED_CURRENCY'});issues.push('UNMATCHED_CURRENCY:'+p.id);return false;}
    if (!['SOURCE','ACTUAL','REVERSAL','INTERNAL','INTERNAL_TRANSFER'].includes(kind)) {issues.push('UNKNOWN_POSTING_KIND:'+p.id);return false;}
    return true;
  });
  const direct=subset.filter(r=>!['INTERNAL','INTERNAL_TRANSFER'].includes(r.kind));
  for (const r of direct) if(r.kind==='REVERSAL'&&!r.reversalOf) issues.push('REVERSAL_REFERENCE_REQUIRED:'+r.id);
  const directById=new Map(direct.map(r=>[r.id,r]));
  for(const r of subset.filter(r=>['INTERNAL','INTERNAL_TRANSFER'].includes(r.kind))){
    const matched=directById.get(r.matchedDocument??r.matchedId??r.matchedDocumentId);
    // Exclude only a documented duplicate internal transfer in same scope/unit.
    if (matched&&finite(r.amount)&&finite(matched.amount)&&closeEnough(Math.abs(r.amount),Math.abs(matched.amount))&&!matched.reversalOf&&!r.reversalOf)
      excluded.push({id:r.id,reason:'MATCHED_INTERNAL_TRANSFER'});
    else {excluded.push({id:r.id,reason:'UNMATCHED_INTERNAL_TRANSFER'});issues.push('UNMATCHED_INTERNAL_TRANSFER:'+r.id);}
  }
  // For a period, use original source and all earlier reversals only to
  // verify cumulative reversal bounds; subtract their opening net cost.
  let basis=direct, opening=0;
  if(period!==null&&direct.some(r=>r.reversalOf&&!directById.has(r.reversalOf))) {
    const referenced=new Set(direct.filter(r=>r.reversalOf&&!directById.has(r.reversalOf)).map(r=>r.reversalOf));
    const prior=records.filter(r => (referenced.has(r.id)||referenced.has(r.reversalOf)) &&
      dateOnly(r.date)&&dateOnly(r.date).slice(0,7)<period);
    const valid=prior.filter(r=>{
      if(r.verified===true&&r.currency===currency&&['SOURCE','ACTUAL','REVERSAL'].includes(r.kind)) return true;
      issues.push('INVALID_OPENING_REVERSAL_BASIS:'+r.id); return false;
    });
    basis=[...valid,...direct];
    opening=valid.length?signedNet(valid,'amount',issues,true):0;
  }
  const actual=basis.length?signedNet(basis,'amount',issues,true)-opening:
    project.postingsComplete===true?0:null;
  sourceRefs.push(...basis.map(r=>r.id));
  if(actual===null) issues.push('MISSING_ACTUAL_COST');
  // Negative net postings can be meaningful for one period, but cumulative
  // actual cost should not be negative in this simplified demo.
  if(actual!==null&&actual<0&&period===null) issues.push('NEGATIVE_CUMULATIVE_ACTUAL');
  return {projectId,asOf,currency,period,ac:issues.length?null:actual,partialAc:actual,complete:issues.length===0,issues,sourceRefs,excluded};
}

export function calculatePerformance(snapshot,projectId,asOf,options={}) {
  const progress=calculateProgress(snapshot,projectId,asOf);
  // EVM inputs must cover same cumulative as-of scope. A period can be used for
  // cost drill-down separately, never mixed into cumulative CPI/SPI.
  if(options.period!=null) throw new RangeError('USE_CUMULATIVE_COST_FOR_EVM');
  const cost=aggregateActualCost(snapshot,projectId,asOf,options);
  const {bac,pp,plannedPp,pv,ev}=progress, {ac}=cost;
  const cpi=ratio(ev,ac),spi=ratio(ev,pv),evp=pct(ev,bac),cp=pct(ac,bac),cv=delta(ev,ac),sv=delta(ev,pv);
  let etc=null,method=null,assumption=null;
  if(options.etc!==undefined) {
    if(nonneg(options.etc)) {etc=options.etc;method='ENGINEERING_ETC';assumption='Explicit estimate, not actual';}
  } else if(bac!==null&&ev!==null&&ac!==null&&ev<=bac) {
    const remaining=bac-ev;
    if(remaining===0) {etc=0;method='COMPLETE';assumption='Earned budget complete';}
    else if(cpi!==null&&cpi>0) {etc=remaining/cpi;method='CPI_CONSTANT';assumption='Future cost efficiency equals historical CPI';}
  }
  const eac=ac!==null&&etc!==null?ac+etc:null,vac=delta(bac,eac);
  const tcpi=bac!==null&&ev!==null&&ac!==null?ratio(bac-ev,bac-ac):null;
  return {projectId,asOf:progress.asOf,currency:cost.currency,pp,plannedPp,evp,cp,cpi,spi,pv,ev,ac,bac,cv,sv,eac,etc,vac,tcpi,
    forecastMethod:method,forecastAssumption:assumption,complete:progress.issues.length===0&&cost.complete,
    issues:[...progress.issues,...cost.issues],sourceRefs:[...new Set([...progress.sourceRefs,...cost.sourceRefs])],progress,cost};
}

// Compare only like-for-like residual estimates. Positive benefit means
// spending less than no-action; timing benefit distinct from principal.
export function evaluateEconomicOption({ac,etcWithout,etcWith,solutionCost,costIncluded=false,principal,annualRate,recoveredDays,currency='M_TOMAN',dayCount=365}={}) {
  const issues=[];
  const validCost=nonneg(ac)&&nonneg(etcWithout)&&nonneg(etcWith)&&nonneg(solutionCost)&&typeof costIncluded==='boolean';
  if(!validCost) issues.push('COST_BASIS_REQUIRED');
  const eacWithout=validCost?ac+etcWithout:null;
  const eacWith=validCost?ac+etcWith+(costIncluded?0:solutionCost):null;
  const costBenefit=delta(eacWithout,eacWith);
  const cashRequested=principal!=null||annualRate!=null||recoveredDays!=null;
  const cashValid=nonneg(principal)&&nonneg(annualRate)&&finite(recoveredDays)&&finite(dayCount)&&dayCount>0;
  const timingBenefit=cashValid?principal*annualRate*recoveredDays/dayCount:null;
  if(cashRequested&&!cashValid) issues.push('CASH_BASIS_REQUIRED');
  // If cash timing is omitted entirely, return cost benefit separately and
  // mark net value unknown, rather than silently assuming a known zero.
  const netValue=costBenefit!==null&&timingBenefit!==null?costBenefit+timingBenefit:null;
  return {currency,eacWithout,eacWith,costBenefit,timingBenefit,netValue,solutionCost:nonneg(solutionCost)?solutionCost:null,
    costIncluded,complete:validCost&&cashValid,issues,assumption:'Forecast only; common residual scope, as-of and currency required. Annual rate is decimal; principal is not a benefit.'};
}

export function effectiveness(observed,approved) {
  return finite(observed)&&finite(approved)&&approved>0?observed/approved:null;
}
