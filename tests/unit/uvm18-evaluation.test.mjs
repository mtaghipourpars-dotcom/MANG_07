/**
 * UVM-18 unit tests — pure evaluation engine (no Express / SQLite required).
 * Run: node --test tests/unit/uvm18-evaluation.test.mjs
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeEac,
  timingBenefit,
  dedupeCollectionEffects,
  evaluateOption,
  compareActionNoAction,
  ENGINE_ID,
} from '../../server/uvm18-evaluation.js';

test('UVM-18: EAC0 = AC + ETC0', () => {
  const r = computeEac({ actualCost: 1000, etc: 800, solutionCost: 0, scIncludedInEtc: true });
  assert.equal(r.eac, 1800);
  assert.equal(r.formula, 'AC+ETC');
});

test('UVM-18: EAC1 = AC + ETC1 + SC only when SC not in ETC', () => {
  const withSc = computeEac({ actualCost: 1000, etc: 700, solutionCost: 50, scIncludedInEtc: false });
  assert.equal(withSc.eac, 1750);
  assert.equal(withSc.formula, 'AC+ETC+SC');

  const scInEtc = computeEac({ actualCost: 1000, etc: 750, solutionCost: 50, scIncludedInEtc: true });
  assert.equal(scInEtc.eac, 1750);
  assert.equal(scInEtc.formula, 'AC+ETC');
});

test('UVM-18: unknown EAC stays null (not zero)', () => {
  const r = computeEac({ actualCost: null, etc: 800, solutionCost: 0, scIncludedInEtc: true });
  assert.equal(r.eac, null);
  assert.equal(r.status, 'UNKNOWN');
});

test('UVM-18: timing benefit formula amount * rate * days / 365', () => {
  const t = timingBenefit({ amount: 60000, annualRate: 0.30, recoveredDays: 3 });
  assert.equal(t.status, 'CALCULATED');
  assert.ok(Math.abs(t.value - (60000 * 0.30 * 3) / 365) < 1e-9);
});

test('UVM-18: timing benefit unknown when inputs missing', () => {
  const t = timingBenefit({ amount: 60000, annualRate: null, recoveredDays: 3 });
  assert.equal(t.value, null);
  assert.equal(t.status, 'UNKNOWN');
});

test('UVM-18: shared collection events deduped once', () => {
  const rows = dedupeCollectionEffects([
    { commitmentId: 'A', type: 'collection', eventKey: 'pay-1', noAction: 46, withAction: 43 },
    { commitmentId: 'B', type: 'collection', eventKey: 'pay-1', noAction: 46, withAction: 43 },
    { commitmentId: 'A', type: 'delivery', noAction: 16, withAction: 13 },
  ]);
  assert.equal(rows.filter(r => r.type === 'collection' && !r.skippedInTotals).length, 1);
  assert.equal(rows.filter(r => r.skippedInTotals).length, 1);
});

test('UVM-18: infeasible donor option blocked before rank', () => {
  const input = {
    actualCost: 5000,
    etcNoAction: 10800,
    dataClass: 'DEMO_SYNTHETIC',
    options: [
      {
        id: 'swap',
        title: 'Swap slot',
        feasible: false,
        blockerCodes: ['DONOR_INFEASIBLE'],
        directCost: 100,
        effects: [],
      },
      {
        id: 'external',
        title: 'External test',
        feasible: true,
        directCost: 10200,
        solutionCost: 650,
        scIncludedInEtc: true,
        effects: [
          {
            commitmentId: 'A',
            type: 'collection',
            noAction: 46,
            withAction: 43,
            amount: 60000,
            annualRate: 0.30,
          },
          {
            commitmentId: 'A',
            type: 'cost',
            noAction: 10800,
            withAction: 10200,
          },
        ],
      },
    ],
  };
  const cmp = compareActionNoAction(input);
  assert.equal(cmp.blocked[0].optionId, 'swap');
  assert.ok(cmp.ranking.every(r => r.optionId !== 'swap'));
  assert.equal(cmp.ranking[0].optionId, 'external');
  assert.equal(cmp.policy.feasibilityBeforeRank, true);
  assert.equal(cmp.policy.autoApprove, false);
  assert.equal(cmp.engine, ENGINE_ID);
});

test('UVM-18: deadline breach blocks profitable option', () => {
  const result = evaluateOption(
    { actualCost: 1000, etcNoAction: 9000 },
    {
      id: 'swap',
      title: 'Swap',
      feasible: true,
      directCost: 100,
      effects: [
        {
          commitmentId: 'B',
          type: 'delivery',
          noAction: 14,
          withAction: 18,
          deadline: 14,
        },
      ],
    },
  );
  assert.equal(result.status, 'BLOCKED_DEADLINE');
  assert.equal(result.rankEligible, false);
  assert.ok(result.blockerCodes.includes('DEADLINE_BREACH'));
});

test('UVM-18: educational external option yields positive net with known timing', () => {
  const result = evaluateOption(
    { actualCost: 5000, etcNoAction: 10800, dataClass: 'DEMO_SYNTHETIC' },
    {
      id: 'external',
      title: 'External',
      feasible: true,
      directCost: 10200,
      solutionCost: 650,
      scIncludedInEtc: true,
      effects: [
        {
          commitmentId: 'A',
          type: 'collection',
          noAction: 46,
          withAction: 43,
          amount: 60000,
          annualRate: 0.30,
        },
        {
          commitmentId: 'A',
          type: 'cost',
          noAction: 10800,
          withAction: 10200,
        },
        {
          commitmentId: 'A',
          type: 'delivery',
          noAction: 16,
          withAction: 13,
          deadline: 13,
        },
      ],
    },
  );
  assert.equal(result.status, 'EVALUATED');
  assert.equal(result.rankEligible, true);
  assert.ok(Number.isFinite(result.netMoney));
  assert.ok(result.netMoney > 700 && result.netMoney < 800);
  assert.equal(result.partialUnknown, false);
});

test('UVM-18: unknown collection does not become zero net', () => {
  const result = evaluateOption(
    { actualCost: 5000, etcNoAction: 10800 },
    {
      id: 'partial',
      title: 'Partial',
      feasible: true,
      directCost: 10200,
      effects: [
        { commitmentId: 'B', type: 'collection', noAction: null, withAction: null },
        { commitmentId: 'A', type: 'cost', noAction: 10800, withAction: 10200 },
      ],
    },
  );
  assert.equal(result.netMoney, null);
  assert.equal(result.partialUnknown, true);
  assert.equal(result.timing.status, 'UNKNOWN');
});
