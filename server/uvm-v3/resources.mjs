// Pure deterministic resource/commitment model. Relative days and quantity units are explicit.
// No persistence here: caller must perform feasibility check + reservation in one transaction.
export const RESOURCE_TYPES = Object.freeze({
  MACHINE: { behavior: 'TIME_CAPACITY', description: 'machine/work-center capacity reserved in time intervals' },
  MATERIAL: { behavior: 'CONSUMABLE_STOCK', description: 'material availability consumed once across reservations' },
  SKILL: { behavior: 'TIME_CAPACITY', description: 'qualified skill/person capacity reserved in time intervals' },
  METHOD: { behavior: 'QUALIFIED_CAPACITY', description: 'qualified method/test capacity in time intervals' },
  CASH: { behavior: 'CONSUMABLE_FUNDING', description: 'funding envelope for committed expenditures' },
});
const finite = v => typeof v === 'number' && Number.isFinite(v);
const nonnegative = v => finite(v) && v >= 0;
const positive = v => finite(v) && v > 0;
const uniq = x => [...new Set(x)];
const numOrNull = x => nonnegative(x) ? x : null;
const uniqueMap = (rows, label) => {
  if (!Array.isArray(rows)) throw new Error(label + ' must be an array');
  const map = new Map();
  for (const row of rows) {
    if (typeof row?.id !== 'string' || !row.id || map.has(row.id)) throw new Error(label + ': missing/duplicate id');
    map.set(row.id, row);
  }
  return map;
};
function graph(snapshot) {
  const operations = uniqueMap(snapshot.operations, 'operations');
  const resources = uniqueMap(snapshot.resources, 'resources');
  const commitments = uniqueMap(snapshot.commitments, 'commitments');
  const predecessors = new Map([...operations.keys()].map(id => [id, []]));
  const successors = new Map([...operations.keys()].map(id => [id, []]));
  for (const resource of resources.values()) {
    if (!RESOURCE_TYPES[resource.type]) throw new Error('unknown resource type: ' + resource.id);
  }
  for (const op of operations.values()) {
    if (!Array.isArray(op.resourceIds)) throw new Error('resourceIds missing: ' + op.id);
    for (const r of op.resourceIds) if (!resources.has(r)) throw new Error('missing resource: ' + r);
    if (op.duration != null && !nonnegative(op.duration)) throw new Error('invalid duration: ' + op.id);
    if (op.startDay != null && !nonnegative(op.startDay)) throw new Error('invalid release day: ' + op.id);
  }
  for (const link of snapshot.dependencies ?? []) {
    if (!operations.has(link.from) || !operations.has(link.to)) throw new Error('missing operation dependency endpoint');
    if (!successors.get(link.from).includes(link.to)) {
      successors.get(link.from).push(link.to);
      predecessors.get(link.to).push(link.from);
    }
  }
  for (const c of commitments.values()) {
    if (!operations.has(c.operationId)) throw new Error('missing commitment operation: ' + c.id);
    if (operations.get(c.operationId).projectId !== c.projectId) throw new Error('commitment project mismatch: ' + c.id);
  }
  const indegree = new Map([...predecessors].map(([id, ps]) => [id, ps.length]));
  const q = [...indegree].filter(([, d]) => d === 0).map(([id]) => id);
  const order = [];
  while (q.length) {
    const id = q.shift();
    order.push(id);
    for (const next of successors.get(id)) {
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) q.push(next);
    }
  }
  if (order.length !== operations.size) throw new Error('dependency cycle detected');
  return { operations, resources, commitments, predecessors, successors, order };
}
function runSchedule(g, delays, outages) {
  const map = new Map();
  for (const id of g.order) {
    const op = g.operations.get(id);
    const duration = numOrNull(op.duration);
    const missingDelay = Object.hasOwn(delays, id) && !nonnegative(delays[id]);
    const delay = Object.hasOwn(delays, id) ? numOrNull(delays[id]) : 0;
    const predecessorFinishes = g.predecessors.get(id).map(p => map.get(p).finish);
    let start = predecessorFinishes.includes(null) || duration === null || missingDelay
      ? null : Math.max(op.startDay ?? 0, 0, ...predecessorFinishes);
    // The same resource outage is a calendar interval, not a per-operation delay.
    // Apply only to operations whose planned/forecast execution overlaps the outage.
    if (start !== null) {
      const relevant = outages.filter(o => op.resourceIds.includes(o.resourceId));
      if (relevant.some(o => o.start === null || o.end === null)) start = null;
      while (start !== null) {
        const finish = start + duration + delay;
        const overlap = relevant.filter(o => o.start < finish && start < o.end);
        if (!overlap.length) break;
        const advanced = Math.max(...overlap.map(o => o.end));
        if (advanced <= start) break;
        start = advanced;
      }
    }
    map.set(id, { start, finish: start === null ? null : start + duration + delay });
  }
  return map;
}
function reachable(starts, g) {
  const visited = new Set(starts);
  const queue = [...starts];
  while (queue.length) for (const n of g.successors.get(queue.shift())) {
    if (!visited.has(n)) { visited.add(n); queue.push(n); }
  }
  return visited;
}
export function graphImpact(snapshot, { delays = {}, resourceDelays = {}, outages = [] } = {}) {
  const g = graph(snapshot);
  for (const [id, n] of Object.entries(delays)) {
    if (!g.operations.has(id)) throw new Error('unknown delayed operation: ' + id);
    if (n !== null && !nonnegative(n)) throw new Error('invalid operation delay: ' + id);
  }
  const baseline = runSchedule(g, {}, []);
  const allOutages = [];
  for (const [r, n] of Object.entries(resourceDelays)) {
    if (!g.resources.has(r)) throw new Error('unknown delayed resource: ' + r);
    if (n !== null && !nonnegative(n)) throw new Error('invalid resource delay: ' + r);
    const uses = [...g.operations.values()].filter(op => op.resourceIds.includes(r)).map(op => baseline.get(op.id).start);
    const start = uses.length && uses.every(finite) ? Math.min(...uses) : null;
    allOutages.push({ resourceId: r, start, end: start === null || n === null ? null : start + n });
  }
  for (const o of outages) {
    if (!g.resources.has(o.resourceId)) throw new Error('unknown outage resource: ' + o.resourceId);
    if (o.start !== null && !nonnegative(o.start) || o.end !== null && !nonnegative(o.end) ||
      o.start !== null && o.end !== null && o.end < o.start) throw new Error('invalid outage interval');
    allOutages.push(o);
  }
  const forecast = runSchedule(g, delays, allOutages.filter(o => o.start !== o.end || o.start === null));
  // Backward pass uses explicit commitment deadlines, not an inferred project completion deadline.
  const latestFinish = new Map([...g.operations.keys()].map(id => [id, null]));
  for (const c of g.commitments.values()) {
    if (!nonnegative(c.dueDay)) continue;
    const old = latestFinish.get(c.operationId);
    latestFinish.set(c.operationId, old === null ? c.dueDay : Math.min(old, c.dueDay));
  }
  for (const id of [...g.order].reverse()) {
    const nodeFinish = latestFinish.get(id);
    const duration = g.operations.get(id).duration;
    if (nodeFinish === null || !nonnegative(duration)) continue;
    const latestStart = nodeFinish - duration;
    for (const p of g.predecessors.get(id)) {
      const old = latestFinish.get(p);
      latestFinish.set(p, old === null ? latestStart : Math.min(old, latestStart));
    }
  }
  const operations = g.order.map(id => {
    const b = baseline.get(id), f = forecast.get(id), latest = latestFinish.get(id);
    const slack = latest === null || b.finish === null ? null : latest - b.finish;
    return { id, projectId: g.operations.get(id).projectId,
      start: f.start, finish: f.finish, baselineStart: b.start, baselineFinish: b.finish,
      float: slack, delay: f.finish === null || b.finish === null ? null : f.finish - b.finish,
      critical: slack === null ? null : slack <= 0 };
  });
  const opMap = new Map(operations.map(o => [o.id, o]));
  const commitments = [...g.commitments.values()].map(c => {
    const op = opMap.get(c.operationId);
    const dueDay = numOrNull(c.dueDay);
    const late = op.finish === null || dueDay === null ? null : Math.max(0, op.finish - dueDay);
    const baselineLate = op.baselineFinish === null || dueDay === null ? null : Math.max(0, op.baselineFinish - dueDay);
    return { id: c.id, projectId: c.projectId, type: c.type, operationId: c.operationId, dueDay,
      baselineFinish: op.baselineFinish, forecastFinish: op.finish, delay: op.delay,
      late, baselineLate, status: late === null ? 'UNKNOWN' : late > 0 ? 'AT_RISK' : 'ON_TRACK' };
  });
  const keyResources = [...g.resources.values()].map(r => {
    const uses = [...g.operations.values()].filter(op => op.resourceIds.includes(r.id));
    const operationIds = uses.map(op => op.id);
    const impacted = reachable(operationIds, g);
    const commitmentIds = [...g.commitments.values()].filter(c => impacted.has(c.operationId)).map(c => c.id);
    const projectIds = uniq(uses.map(op => op.projectId));
    const criticalOperations = operationIds.filter(id => opMap.get(id).critical === true);
    const unknown = operationIds.some(id => opMap.get(id).critical === null) || r.available == null || r.capacity == null;
    const reasons = [];
    if (criticalOperations.length) reasons.push('CRITICAL_COMMITMENT_PATH');
    if (projectIds.length > 1) reasons.push('SHARED_ACROSS_PROJECTS');
    const classification = reasons.length ? 'KEY' : unknown ? 'UNKNOWN' : 'NON_KEY';
    return { id:r.id, name:r.name, type:r.type, behavior:RESOURCE_TYPES[r.type].behavior, owner:r.owner,
      unit:r.unit, capacity:r.capacity ?? null, available:r.available ?? null,
      classification, reasons, criticalOperations, operationIds, projectIds, commitmentIds };
  });
  const unknowns = [
    ...operations.filter(o => o.finish === null).map(o => 'unknown schedule: ' + o.id),
    ...commitments.filter(c => c.late === null).map(c => 'unknown commitment forecast: ' + c.id),
  ];
  return { operations, commitments, keyResources, unknowns };
}
// An intervention's counterfactual combines overlapping delays on the same operation
// by max, not sum; separate sequential events must be represented as separate operations
// or explicitly supplied outage intervals. No financial arithmetic is done here.
export function compareOption(snapshot, option) {
  const issue = (snapshot.issues ?? []).find(x => x.id === option.issueId);
  if (!issue) throw new Error('unknown issue: ' + option.issueId);
  const delays = {}, withDelays = {};
  const active = (snapshot.issues ?? []).filter(i => !['CLOSED', 'CANCELLED', 'RESOLVED'].includes(i.status));
  const merge = (target, id, d) => {
    if (!id) throw new Error('issue missing operation');
    if (!Object.hasOwn(target, id)) target[id] = d;
    else if (target[id] === null || d === null) target[id] = null;
    else target[id] = Math.max(target[id], d);
  };
  for (const i of active.some(i => i.id === issue.id) ? active : [...active, issue]) {
    const d = numOrNull(i.delayDays);
    merge(delays, i.operationId, d);
    const recovery = numOrNull(option.recoveryDays);
    const reduced = i.id === issue.id ? (d === null || recovery === null ? null : Math.max(0, d - recovery)) : d;
    merge(withDelays, i.operationId, reduced);
  }
  if (option.donorCommitmentId) {
    const donor = (snapshot.commitments ?? []).find(c => c.id === option.donorCommitmentId);
    if (!donor) throw new Error('unknown donor commitment: ' + option.donorCommitmentId);
    const donorDelay = numOrNull(option.donorDelayDays);
    // Donor penalty is incremental to the otherwise active issue delay, not a competing cause.
    const existing = Object.hasOwn(withDelays, donor.operationId) ? withDelays[donor.operationId] : 0;
    withDelays[donor.operationId] = donorDelay === null || existing === null ? null : existing + donorDelay;
  }
  const withoutAction = graphImpact(snapshot, { delays });
  const withAction = graphImpact(snapshot, { delays: withDelays });
  const before = new Map(withoutAction.commitments.map(c => [c.id, c]));
  const affectedCommitments = withAction.commitments.map(a => {
    const b = before.get(a.id);
    return { id:a.id, projectId:a.projectId, type:a.type, dueDay:a.dueDay, baselineFinish:a.baselineFinish,
      withoutActionFinish:b.forecastFinish, withActionFinish:a.forecastFinish,
      recoveredDays:b.forecastFinish === null || a.forecastFinish === null ? null : b.forecastFinish - a.forecastFinish,
      withoutActionLate:b.late, withActionLate:a.late, remainingDelay:a.delay };
  }).filter(a => a.projectId === issue.projectId || a.id === option.donorCommitmentId ||
    a.recoveredDays !== 0 || a.withActionLate !== a.withoutActionLate);
  const donorImpact = affectedCommitments.filter(a => a.projectId !== issue.projectId || a.id === option.donorCommitmentId);
  return { withoutAction, withAction, issueId:issue.id, affectedCommitments, donorImpact };
}
const activeReservation = (r, now, ownCaseId) =>
  (r.status == null || ['ACTIVE','RESERVED','CONFIRMED'].includes(String(r.status).toUpperCase())) &&
  (r.expiresAt == null || now == null || now < r.expiresAt) &&
  !(ownCaseId && r.caseId === ownCaseId);
// Separate testable capacity gate. Half-open [start,end) intervals, expiry simulation
// in same numeric relative day unit. Stock/funding use total reserved quantity.
export function checkReservations(snapshot, requested = [], {caseId, now} = {}) {
  const resources = uniqueMap(snapshot.resources ?? [], 'resources');
  const blockers = [], unknowns = [], violations = [];
  const push = (code, resourceId, detail, unknown = false) => {
    const item = { code, resourceId, detail };
    (unknown ? unknowns : blockers).push(item);
    violations.push(item);
  };
  const candidates = [];
  for (const req of requested) {
    const r = resources.get(req.resourceId);
    if (!r) { push('UNKNOWN_RESOURCE', req.resourceId, 'resource not in snapshot', true); continue; }
    if (r.available === false || r.available === 0) { push('BLOCKED_UNAVAILABLE', r.id, 'resource unavailable'); continue; }
    if (!nonnegative(r.capacity) || !(r.available === true || nonnegative(r.available))) {
      push('UNKNOWN_CAPACITY', r.id, 'available quantity/capacity missing', true); continue;
    }
    const capacity = r.available === true ? r.capacity : Math.min(r.capacity, r.available);
    if (req.quantity == null) { push('UNKNOWN_QUANTITY', r.id, 'quantity missing', true); continue; }
    if (!positive(req.quantity)) { push('INVALID_QUANTITY', r.id, 'quantity must be positive'); continue; }
    if (req.unit && req.unit !== r.unit) { push('UNIT_MISMATCH', r.id, 'reservation unit differs from resource'); continue; }
    if (RESOURCE_TYPES[r.type]?.behavior.endsWith('CAPACITY')) {
      if (req.start == null || req.end == null) { push('UNKNOWN_WINDOW', r.id, 'reservation window missing', true); continue; }
      if (!nonnegative(req.start) || !positive(req.end) || req.start >= req.end) {
        push('INVALID_WINDOW', r.id, 'requires end > start >= 0'); continue;
      }
    }
    candidates.push({ ...req, capacity, behavior:RESOURCE_TYPES[r.type]?.behavior });
  }
  for (const resourceId of uniq(candidates.map(c => c.resourceId))) {
    const rs = candidates.filter(c => c.resourceId === resourceId);
    const existing = (snapshot.reservations ?? []).filter(r => r.resourceId === resourceId && activeReservation(r, now, caseId));
    if (existing.some(r => !positive(r.quantity))) {
      push('UNKNOWN_RESERVED_QUANTITY', resourceId, 'existing reservation quantity invalid', true); continue;
    }
    if (existing.some(r => r.expiresAt != null) && now == null) {
      push('UNKNOWN_RESERVATION_TIME',resourceId,'expiry requires current time',true); continue;
    }
    const cap = rs[0].capacity;
    if (rs[0].behavior?.startsWith('CONSUMABLE')) {
      const total = [...existing, ...rs].reduce((s, r) => s + r.quantity, 0);
      if (total > cap) push('BLOCKED_STOCK', resourceId, 'reserved + requested quantity exceeds ' + cap);
    } else {
      const all = [...existing, ...rs];
      if (all.some(r => !nonnegative(r.start) || !positive(r.end) || r.start >= r.end)) {
        push('UNKNOWN_RESERVED_WINDOW', resourceId, 'existing reservation window invalid', true); continue;
      }
      const points = uniq(all.flatMap(r => [r.start,r.end])).sort((a,b)=>a-b);
      // Only segments occupied by a candidate can fail this candidate's gate.
      for (const p of points) {
        if (!rs.some(r => r.start <= p && p < r.end)) continue;
        const concurrent = all.filter(r=>r.start<=p && p<r.end);
        const usage = concurrent.reduce((s,r)=>s+r.quantity,0);
        if (usage > cap) {
          push('BLOCKED_CAPACITY',resourceId,'day '+p+': '+usage+' > '+cap);
          break;
        }
      }
    }
  }
  return { blockers, unknowns, violations, status:blockers.length ? 'BLOCKED' : unknowns.length ? 'WAIT_EVIDENCE' : 'FEASIBLE' };
}
export function evaluateFeasibility(snapshot, option, context = {}) {
  const blockers = [], unknowns = [];
  const add = (code, detail, unknown=false) => (unknown?unknowns:blockers).push({code,detail});
  if (option.qualified === false) add('BLOCKED_QUALITY','qualification not approved');
  else if (option.qualified !== true) add('UNKNOWN_QUALITY','qualification witness missing',true);
  if (!nonnegative(option.cost)) add('UNKNOWN_COST','option cost missing or invalid',true);
  if (option.cashAvailable === false || (nonnegative(option.cost) && nonnegative(option.cashAvailable) && option.cost > option.cashAvailable))
    add('BLOCKED_CASH','funding not sufficient');
  else if (option.cashAvailable !== true && !nonnegative(option.cashAvailable) && option.cost !== 0)
    add('UNKNOWN_CASH','funding evidence missing',true);
  if (!nonnegative(option.recoveryDays)) add('UNKNOWN_RECOVERY','recovery estimate missing',true);
  if (positive(option.donorDelayDays) && !option.donorCommitmentId) add('UNKNOWN_DONOR','donor commitment not identified',true);
  const requested = option.reservations ?? (option.resourceId ? [{resourceId:option.resourceId,start:option.start,end:option.end,quantity:option.quantity,unit:option.unit}] : []);
  const capacity = checkReservations(snapshot, requested, context);
  blockers.push(...capacity.blockers); unknowns.push(...capacity.unknowns);
  for (const req of requested) {
    const r = (snapshot.resources ?? []).find(x=>x.id===req.resourceId);
    if (r && (r.qualityApproved === false || (r.type==='METHOD' && r.qualified===false))) add('BLOCKED_QUALITY','resource qualification failed: '+r.id);
    if (r?.type==='METHOD' && r.qualityApproved !== true && r.qualified !== true && option.qualified !== true)
      add('UNKNOWN_QUALITY','method qualification unknown: '+r.id,true);
  }
  let comparison=null;
  try {
    comparison=compareOption(snapshot,option);
    for (const d of comparison.donorImpact) {
      if (d.withActionLate === null || d.withoutActionLate === null) add('UNKNOWN_DONOR','donor commitment forecast unknown: '+d.id,true);
      else if (d.withActionLate > d.withoutActionLate) add('BLOCKED_DONOR','donor lateness worsens: '+d.id);
    }
    if (comparison.affectedCommitments.some(c=>c.withActionFinish===null || c.withoutActionFinish===null || c.dueDay===null))
      add('UNKNOWN_COMMITMENT','affected commitment forecast unknown',true);
  } catch(e) { add('UNKNOWN_GRAPH',e.message,true); }
  const status=blockers.length?'BLOCKED':unknowns.length?'WAIT_EVIDENCE':'FEASIBLE';
  const gate=blockers.some(b=>b.code==='BLOCKED_DONOR')?'BLOCKED_DONOR':blockers[0]?.code??(unknowns.length?'WAIT_EVIDENCE':'FEASIBLE');
  return {status,gate,blockers,unknowns,reservations:requested,comparison};
}
export function rankOptions(snapshot, options, context = {}) {
  const assessed = options.map(option => ({ option, ...evaluateFeasibility(snapshot, option, context) }));
  // Rank ONLY feasible options by explicitly supplied monetary benefit if known;
  // otherwise return feasible, unranked options. No day + money score.
  const ranked = assessed.filter(x=>x.status==='FEASIBLE' && finite(x.option.netBenefit))
    .sort((a,b)=>b.option.netBenefit-a.option.netBenefit || String(a.option.id).localeCompare(String(b.option.id)));
  return { assessed, ranked, status:assessed.some(x=>x.status==='FEASIBLE')?'FEASIBLE':assessed.some(x=>x.status==='WAIT_EVIDENCE')?'WAIT_EVIDENCE':'NO_FEASIBLE_OPTION' };
}
