/**
 * F-01 — Transition coverage & initial-state reachability
 *
 * Pure contract test for the Total-Demo case workflow state machine.
 * Source of truth mirrors:
 *   - server/total-demo.js  (transitions, availableTransitions)
 *   - DEV/api-contract.json (workflow.transitions)
 *
 * Does not require a running server or SQLite bank.
 * Run: node --test tests/unit/transition-coverage.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';

/** Canonical transition table (status → [action, actor, nextStatus]) */
const TRANSITIONS = {
  DRAFT: [['REPORT', 'EXPERT', 'REPORTED']],
  REPORTED: [['SCOPE', 'OWNER', 'SCOPED']],
  SCOPED: [['ASSESS', 'ASSESSOR', 'ASSESSED']],
  ASSESSED: [
    ['APPROVE', 'DECIDER', 'APPROVED'],
    ['DECLINE', 'DECIDER', 'DECLINED'],
  ],
  APPROVED: [['EXECUTE', 'OWNER', 'EXECUTED']],
  EXECUTED: [['OBSERVE', 'OWNER', 'OBSERVED']],
  OBSERVED: [['CLOSE', 'EXPERT', 'CLOSED']],
  DECLINED: [['CLOSE', 'EXPERT', 'CLOSED']],
};

const ALL_STATUSES = [
  'DRAFT',
  'REPORTED',
  'SCOPED',
  'ASSESSED',
  'APPROVED',
  'EXECUTED',
  'OBSERVED',
  'DECLINED',
  'CLOSED',
];

const ACTORS = ['EXPERT', 'OWNER', 'ASSESSOR', 'DECIDER'];
const ACTIONS = ['REPORT', 'SCOPE', 'ASSESS', 'APPROVE', 'DECLINE', 'EXECUTE', 'OBSERVE', 'CLOSE'];

/**
 * Replicates server/total-demo.js availableTransitions filter.
 * @param {{ gate?: string, decision?: string, outcome?: string }} scenario
 * @param {string} status
 */
function availableTransitions(scenario, status) {
  return (TRANSITIONS[status] || []).filter(([action]) => {
    if (action === 'APPROVE') {
      return scenario.gate === 'FEASIBLE' && scenario.decision === 'APPROVED';
    }
    if (action === 'OBSERVE') {
      return ['VERIFIED', 'PARTIALLY_VERIFIED'].includes(scenario.outcome);
    }
    return true;
  });
}

function reachableFrom(start) {
  const seen = new Set();
  const queue = [start];
  while (queue.length) {
    const s = queue.shift();
    if (seen.has(s)) continue;
    seen.add(s);
    for (const [, , to] of TRANSITIONS[s] || []) queue.push(to);
  }
  return seen;
}

// ---------------------------------------------------------------------------
// 1. Reachability of every status from the mandatory initial state DRAFT
// ---------------------------------------------------------------------------
test('F-01: every status is reachable from DRAFT (initial state)', () => {
  const reachable = reachableFrom('DRAFT');
  for (const status of ALL_STATUSES) {
    assert.ok(reachable.has(status), `status ${status} must be reachable from DRAFT`);
  }
  assert.equal(reachable.size, ALL_STATUSES.length);
});

test('F-01: CLOSED is a terminal status (no outgoing transitions)', () => {
  assert.deepEqual(TRANSITIONS.CLOSED || [], []);
  assert.equal(availableTransitions({}, 'CLOSED').length, 0);
});

test('F-01: initial state is always DRAFT with empty history semantics', () => {
  // When history is empty, caseState uses status = 'DRAFT' and revision = 0.
  const initial = availableTransitions(
    { gate: 'FEASIBLE', decision: 'APPROVED', outcome: 'VERIFIED' },
    'DRAFT',
  );
  assert.equal(initial.length, 1);
  assert.deepEqual(initial[0], ['REPORT', 'EXPERT', 'REPORTED']);
});

// ---------------------------------------------------------------------------
// 2. Exact transition edges and role binding
// ---------------------------------------------------------------------------
test('F-01: every declared edge has the correct actor and target', () => {
  const expected = [
    ['DRAFT', 'REPORT', 'EXPERT', 'REPORTED'],
    ['REPORTED', 'SCOPE', 'OWNER', 'SCOPED'],
    ['SCOPED', 'ASSESS', 'ASSESSOR', 'ASSESSED'],
    ['ASSESSED', 'APPROVE', 'DECIDER', 'APPROVED'],
    ['ASSESSED', 'DECLINE', 'DECIDER', 'DECLINED'],
    ['APPROVED', 'EXECUTE', 'OWNER', 'EXECUTED'],
    ['EXECUTED', 'OBSERVE', 'OWNER', 'OBSERVED'],
    ['OBSERVED', 'CLOSE', 'EXPERT', 'CLOSED'],
    ['DECLINED', 'CLOSE', 'EXPERT', 'CLOSED'],
  ];

  const actual = [];
  for (const [from, list] of Object.entries(TRANSITIONS)) {
    for (const [action, actor, to] of list) {
      actual.push([from, action, actor, to]);
    }
  }
  assert.deepEqual(actual.sort(), expected.sort());
});

test('F-01: wrong actor is never offered for a valid action', () => {
  const scenario = { gate: 'FEASIBLE', decision: 'APPROVED', outcome: 'VERIFIED' };
  for (const status of Object.keys(TRANSITIONS)) {
    const allowed = availableTransitions(scenario, status);
    for (const [action, correctActor] of allowed) {
      for (const wrongActor of ACTORS.filter(a => a !== correctActor)) {
        const match = allowed.find(([a, r]) => a === action && r === wrongActor);
        assert.equal(match, undefined, `${status}/${action} must not accept actor ${wrongActor}`);
      }
    }
  }
});

// ---------------------------------------------------------------------------
// 3. Conditional gates: APPROVE and OBSERVE
// ---------------------------------------------------------------------------
test('F-01: APPROVE is available only when gate=FEASIBLE and decision=APPROVED', () => {
  const combos = [
    { gate: 'FEASIBLE', decision: 'APPROVED', expect: true },
    { gate: 'FEASIBLE', decision: 'DECLINED', expect: false },
    { gate: 'INFEASIBLE', decision: 'APPROVED', expect: false },
    { gate: 'INFEASIBLE', decision: 'DECLINED', expect: false },
    { gate: undefined, decision: 'APPROVED', expect: false },
    { gate: 'FEASIBLE', decision: undefined, expect: false },
  ];

  for (const { gate, decision, expect } of combos) {
    const allowed = availableTransitions({ gate, decision }, 'ASSESSED');
    const hasApprove = allowed.some(([a]) => a === 'APPROVE');
    assert.equal(hasApprove, expect, `gate=${gate} decision=${decision}`);
    // DECLINE is always available from ASSESSED regardless of gate/decision
    assert.ok(allowed.some(([a]) => a === 'DECLINE'));
  }
});

test('F-01: OBSERVE is available only when outcome is VERIFIED or PARTIALLY_VERIFIED', () => {
  const outcomes = [
    'VERIFIED',
    'PARTIALLY_VERIFIED',
    'UNVERIFIED',
    'FAILED',
    undefined,
    null,
    '',
  ];
  for (const outcome of outcomes) {
    const allowed = availableTransitions({ outcome }, 'EXECUTED');
    const hasObserve = allowed.some(([a]) => a === 'OBSERVE');
    const expect = outcome === 'VERIFIED' || outcome === 'PARTIALLY_VERIFIED';
    assert.equal(hasObserve, expect, `outcome=${outcome}`);
  }
});

// ---------------------------------------------------------------------------
// 4. Happy path and decline path integrity
// ---------------------------------------------------------------------------
test('F-01: happy path DRAFT → … → CLOSED is fully chained', () => {
  const path = [
    ['DRAFT', 'REPORT', 'EXPERT', 'REPORTED'],
    ['REPORTED', 'SCOPE', 'OWNER', 'SCOPED'],
    ['SCOPED', 'ASSESS', 'ASSESSOR', 'ASSESSED'],
    ['ASSESSED', 'APPROVE', 'DECIDER', 'APPROVED'],
    ['APPROVED', 'EXECUTE', 'OWNER', 'EXECUTED'],
    ['EXECUTED', 'OBSERVE', 'OWNER', 'OBSERVED'],
    ['OBSERVED', 'CLOSE', 'EXPERT', 'CLOSED'],
  ];
  const scenario = { gate: 'FEASIBLE', decision: 'APPROVED', outcome: 'VERIFIED' };
  let status = 'DRAFT';
  for (const [from, action, actor, to] of path) {
    assert.equal(status, from);
    const allowed = availableTransitions(scenario, status);
    const edge = allowed.find(([a, r]) => a === action && r === actor);
    assert.ok(edge, `missing edge ${from} --${action}/${actor}--> ${to}`);
    assert.equal(edge[2], to);
    status = to;
  }
  assert.equal(status, 'CLOSED');
});

test('F-01: decline path DRAFT → … → DECLINED → CLOSED is fully chained', () => {
  const path = [
    ['DRAFT', 'REPORT', 'EXPERT', 'REPORTED'],
    ['REPORTED', 'SCOPE', 'OWNER', 'SCOPED'],
    ['SCOPED', 'ASSESS', 'ASSESSOR', 'ASSESSED'],
    ['ASSESSED', 'DECLINE', 'DECIDER', 'DECLINED'],
    ['DECLINED', 'CLOSE', 'EXPERT', 'CLOSED'],
  ];
  const scenario = { gate: 'INFEASIBLE', decision: 'DECLINED', outcome: 'UNVERIFIED' };
  let status = 'DRAFT';
  for (const [from, action, actor, to] of path) {
    assert.equal(status, from);
    const allowed = availableTransitions(scenario, status);
    const edge = allowed.find(([a, r]) => a === action && r === actor);
    assert.ok(edge, `missing edge ${from} --${action}/${actor}--> ${to}`);
    assert.equal(edge[2], to);
    status = to;
  }
  assert.equal(status, 'CLOSED');
});

// ---------------------------------------------------------------------------
// 5. Combinatorial enumeration of evaluated (status × action × actor × conditions)
//    This is the independent review surface for the historical "482 paths" claim.
// ---------------------------------------------------------------------------
test('F-01: combinatorial evaluation of all status × action × actor × condition triples', () => {
  const gates = ['FEASIBLE', 'INFEASIBLE', undefined];
  const decisions = ['APPROVED', 'DECLINED', undefined];
  const outcomes = ['VERIFIED', 'PARTIALLY_VERIFIED', 'UNVERIFIED', 'FAILED', undefined];

  let evaluated = 0;
  let allowedCount = 0;
  const allowedSet = new Set();
  const deniedSet = new Set();

  for (const status of ALL_STATUSES) {
    for (const action of ACTIONS) {
      for (const actor of ACTORS) {
        for (const gate of gates) {
          for (const decision of decisions) {
            for (const outcome of outcomes) {
              evaluated += 1;
              const scenario = { gate, decision, outcome };
              const allowed = availableTransitions(scenario, status);
              const hit = allowed.some(([a, r]) => a === action && r === actor);
              const key = `${status}|${action}|${actor}|g=${gate}|d=${decision}|o=${outcome}`;
              if (hit) {
                allowedCount += 1;
                allowedSet.add(key);
              } else {
                deniedSet.add(key);
              }
            }
          }
        }
      }
    }
  }

  // 9 statuses × 8 actions × 4 actors × 3 gates × 3 decisions × 5 outcomes = 12 960
  assert.equal(evaluated, 9 * 8 * 4 * 3 * 3 * 5);

  // Sanity: at least the 9 declared edges must appear under suitable conditions
  assert.ok(allowedCount >= 9, `expected at least 9 allowed combinations, got ${allowedCount}`);

  // Every allowed combination must correspond to a real edge under its conditions
  for (const key of allowedSet) {
    const [status, action, actor] = key.split('|');
    const edges = TRANSITIONS[status] || [];
    assert.ok(
      edges.some(([a, r]) => a === action && r === actor),
      `spurious allow: ${key}`,
    );
  }

  // Report size for evidence (does not fail the test)
  assert.ok(deniedSet.size > 0);
  assert.ok(evaluated === allowedCount + deniedSet.size);
});

test('F-01: no transition is offered from an unknown status', () => {
  const scenario = { gate: 'FEASIBLE', decision: 'APPROVED', outcome: 'VERIFIED' };
  assert.deepEqual(availableTransitions(scenario, 'UNKNOWN_STATUS'), []);
  assert.deepEqual(availableTransitions(scenario, ''), []);
  assert.deepEqual(availableTransitions(scenario, null), []);
});
