import { test } from 'node:test';
import { noncritical } from './support/decision-mixed.mjs';
import { approve, expectDecision, numeric, numericTrials } from './support/decision-samples.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const slot = ids['KE.cap'];
const exception = { side: 'control', slot, code: 'exception' };

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: integer allowances beyond binary precision differ by one millionth`, () => {
    const data = numeric(reader, 'H', ['10000000000.000001', true], ['0', true], {
      range: [0, 20000000000], predicate: { min: 0 }, bound: { min: 0 },
      allowedLoss: JSON.rawJSON('10000000000000001'),
    });
    expectDecision(data, 'PASS');
    data.policy.rules[0].allowedLoss = JSON.rawJSON('10000000000000000');
    expectDecision(seal(data), 'REGRESSION', { findings: [{ side: 'candidate', slot, code: 'excess-loss' }] });
  });

  for (const [score, pass, code] of [
    ['0.999999999999999999', true, 'invalid-score'],
    ['1', false, 'invalid-verdict'],
    ['0', true, 'invalid-verdict'],
  ]) {
    test(`${reader}: bit ${score} with verdict ${pass} is ${code}, not a loss`, () => {
      const data = numeric(reader, 'H', ['1', true], [score, pass]);
      data.policy.rules = [sample(reader).policy.rules[0]];
      expectDecision(seal(data), 'INVALID', { findings: [{ side: 'candidate', slot, code }] });
    });
  }

  test(`${reader}: duplicate order cannot hide a contradictory verdict or create a loss`, () => {
    const data = numericTrials(reader, 'H', {
      reference: [['0.90', true], ['0.90', true]],
      candidate: [['0.8', true], ['0.8', false]],
      totals: { reference: '1.80', candidate: '1.60' },
    });
    const rows = data.candidate.testCases ?? data.candidate.results.results;
    if (reader === 'promptfoo') rows[1].vars = rows[1].testCase.vars = rows[0].vars;
    else rows[1].input = rows[0].input;
    const findings = [
      { side: 'candidate', slot, code: 'duplicate' },
      { side: 'candidate', slot, code: 'invalid-verdict' },
      { side: 'candidate', slot: ids['KE.fmt'], code: 'missing' },
    ];
    expectDecision(seal(data), 'INVALID', { findings });
    rows.reverse();
    expectDecision(seal(data), 'INVALID', { findings });
  });

  test(`${reader}: a passing exception target is ineligible before checking for review proof`, () => {
    const data = sample(reader, 'worse');
    noncritical(data.policy.rules[0]);
    data.policy.exceptions.push({ id: slot, reviewId: 'not-proven' });
    expectDecision(seal(data), 'INVALID', { findings: [exception] });
  });

  test(`${reader}: an invalid reference verdict cannot supply a reviewed failure`, () => {
    const data = numeric(reader, 'H', ['0.90', false], ['0.50', false]);
    approve(data, slot);
    expectDecision(data, 'INVALID', { findings: [exception, { side: 'reference', slot, code: 'invalid-verdict' }] });
  });

  test(`${reader}: reference failure below floor needs approval and still breaches the bound`, () => {
    const data = numeric(reader, 'H', ['0.59', false], ['0.50', false]);
    expectDecision(data, 'INVALID', { findings: [
      { side: 'reference', slot, code: 'hard-breach' },
      { side: 'reference', slot, code: 'unapproved' },
    ] });
  });

  test(`${reader}: a breached reference bound blocks even a passing predicate`, () => {
    const data = numeric(reader, 'H', ['0.899999999999999999', true], ['1', true], { bound: { min: 0.9 } });
    expectDecision(data, 'INVALID', { findings: [{ side: 'reference', slot, code: 'hard-breach' }] });
  });

  test(`${reader}: decimal spelling is not definition drift but an exact threshold change is`, () => {
    const data = numeric(reader, 'H', ['0.90', true], ['0.85', true]);
    const threshold = token => {
      const run = data.candidate;
      if (run.testCases) run.testCases[0].metricsData[0].threshold = JSON.rawJSON(token);
      else {
        const row = run.results.results[0];
        const assertion = { ...row.testCase.assert[0], threshold: JSON.rawJSON(token) };
        row.testCase.assert = [assertion];
        row.gradingResult.componentResults[0].assertion = assertion;
        run.config.tests[0].assert = [assertion];
      }
      return seal(data);
    };
    expectDecision(threshold('8e-1'), 'REGRESSION', { findings: [{ side: 'candidate', slot, code: 'excess-loss' }] });
    expectDecision(threshold('0.800000000000000001'), 'INVALID', {
      findings: [{ side: 'candidate', slot, code: 'definition-mismatch' }],
    });
  });
}
