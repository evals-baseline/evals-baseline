import { test } from 'node:test';
import { errorAndRegression, noncritical, sharedMetricSwap } from './support/decision-mixed.mjs';
import { approve, expectDecision, numeric, numericTrials } from './support/decision-samples.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const a = ids['KE.cap'];
const b = ids['KE.fmt'];
const c = ids['FR.cap'];
const loss = { side: 'candidate', slot: a, code: 'excess-loss' };
const breach = { side: 'candidate', slot: a, code: 'hard-breach' };
const failure = { side: 'candidate', slot: a, code: 'new-failure' };
const unapproved = { side: 'reference', slot: a, code: 'unapproved' };
const incomplete = [
  { side: 'candidate', slot: ids['PE.cap'], code: 'unscored' },
  { side: 'candidate', slot: ids['PE.fmt'], code: 'unscored' },
];

function corruptPassedCount(reader, run) {
  if (reader === 'promptfoo') run.results.stats.successes -= 1;
  else run.testPassed -= 1;
}

function mixedTrials(reader, finalVerdict = true) {
  const data = numericTrials(reader, 'A', {
    reference: [['0.70', false], ['0.80', true], ['0.80', true]],
    candidate: [['0.75', false], ['0.79', false], ['0.90', finalVerdict]],
    totals: { reference: '2.3', candidate: '2.44' },
  });
  approve(data, a);
  return data;
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: C03 one hard bit drop reports three independent reasons exactly once`, () => {
    expectDecision(sample(reader), 'REGRESSION', { findings: [loss, breach, failure] });
  });

  test(`${reader}: a new noncritical bit failure still loses its score`, () => {
    const data = sample(reader);
    noncritical(data.policy.rules.find(rule => rule.id === a));
    expectDecision(seal(data), 'REGRESSION', { findings: [loss, failure] });
  });

  test(`${reader}: C05 two Peru errors outrank but retain the Kenya regression`, () => {
    expectDecision(errorAndRegression(reader), 'INCOMPLETE', { findings: [loss, breach, failure, ...incomplete] });
  });

  test(`${reader}: candidate summary error retains both missing grades and all independent losses`, () => {
    const data = errorAndRegression(reader);
    corruptPassedCount(reader, data.candidate);
    expectDecision(seal(data), 'INVALID', {
      findings: [{ side: 'candidate', slot: null, code: 'run-passed' }, loss, breach, failure, ...incomplete],
    });
  });

  test(`${reader}: a bad reference summary suppresses Kenya performance, not candidate input defects`, () => {
    const data = errorAndRegression(reader);
    corruptPassedCount(reader, data.reference);
    expectDecision(seal(data), 'INVALID', {
      findings: [...incomplete, { side: 'reference', slot: null, code: 'run-passed' }],
    });
  });

  test(`${reader}: an unavailable reference grade cannot be approved`, () => {
    const data = sample(reader, 'worse', 'error-one');
    noncritical(data.policy.rules.find(rule => rule.id === ids['PE.cap']));
    approve(data, ids['PE.cap']);
    expectDecision(data, 'INVALID', { findings: [
      { side: 'control', slot: ids['PE.cap'], code: 'exception' },
      { side: 'reference', slot: ids['PE.cap'], code: 'unscored' },
      { side: 'reference', slot: ids['PE.fmt'], code: 'unscored' },
    ] });
  });

  test(`${reader}: W01 explicit approval permits the same noncritical bit failure`, () => {
    const data = sample(reader, 'worse', 'worse');
    noncritical(data.policy.rules.find(rule => rule.id === a));
    approve(data, a);
    expectDecision(data, 'PASS', { outstanding: [a] });
  });

  test(`${reader}: W03 the same hard failure on both sides is an invalid reference`, () => {
    expectDecision(sample(reader, 'worse', 'worse'), 'INVALID', {
      findings: [{ side: 'reference', slot: a, code: 'hard-breach' }],
    });
  });

  test(`${reader}: W04 two checks trade failures under the same metric and unchanged mean`, () => {
    const data = sharedMetricSwap(reader);
    approve(data, a);
    expectDecision(data, 'REGRESSION', {
      findings: [
        { side: 'candidate', slot: b, code: 'excess-loss' },
        { side: 'candidate', slot: b, code: 'new-failure' },
      ],
      gains: [a],
    });
  });

  for (const [name, token, pass, status, expected] of [
    ['A01 unchanged', '0.70', false, 'PASS', { outstanding: [a] }],
    ['A02 worsening within normal allowance', '0.69', false, 'REGRESSION', { findings: [loss], outstanding: [a] }],
    ['A03 improvement without a fix', '0.75', false, 'PASS', { gains: [a], outstanding: [a] }],
    ['A04 fix and trend improvement give one gain', '0.85', true, 'PASS', { gains: [a] }],
  ]) {
    test(`${reader}: ${name} against the explicitly approved reference`, () => {
      const data = numeric(reader, 'A', ['0.70', false], [token, pass]);
      approve(data, a);
      expectDecision(data, status, expected);
    });
  }

  test(`${reader}: A05 a fix does not promote the candidate or retire the review`, () => {
    const data = numeric(reader, 'A', ['0.70', false], ['0.85', true]);
    approve(data, a);
    expectDecision(data, 'PASS', { gains: [a] });
    data.candidate = numeric(reader, 'A', ['0.70', false], ['0.70', false]).candidate;
    expectDecision(seal(data), 'PASS', { outstanding: [a] });
  });

  test(`${reader}: A06 a promoted fix with the exception removed catches a relapse`, () => {
    const data = numeric(reader, 'A', ['0.85', true], ['0.70', false]);
    expectDecision(data, 'REGRESSION', { findings: [loss, failure] });
  });

  test(`${reader}: A07 even a matching review cannot exempt a passing reference`, () => {
    const data = numeric(reader, 'A', ['0.85', true], ['0.85', true]);
    approve(data, a);
    expectDecision(data, 'INVALID', { findings: [{ side: 'control', slot: a, code: 'exception' }] });
  });

  test(`${reader}: R06 an unchanged noncritical failure needs explicit approval`, () => {
    expectDecision(numeric(reader, 'A', ['0.70', false], ['0.70', false]), 'INVALID', { findings: [unapproved] });
  });

  test(`${reader}: R07 approval cannot authorize a reference below its floor`, () => {
    const data = numeric(reader, 'A', ['0.59', false], ['0.59', false]);
    approve(data, a);
    expectDecision(data, 'INVALID', { findings: [{ side: 'reference', slot: a, code: 'hard-breach' }] });
  });

  test(`${reader}: R08 a hard check is not an exception target`, () => {
    const data = sample(reader, 'good-again');
    approve(data, a);
    expectDecision(data, 'INVALID', { findings: [{ side: 'control', slot: a, code: 'exception' }] });
  });

  test(`${reader}: a policy review ID without independent proof leaves the failure unapproved`, () => {
    const data = numeric(reader, 'A', ['0.70', false], ['0.80', true]);
    data.policy.exceptions.push({ id: a, reviewId: 'policy-only' });
    expectDecision(seal(data), 'INVALID', {
      findings: [{ side: 'control', slot: a, code: 'unverified-approval' }, unapproved],
    });
  });

  test(`${reader}: changing the reference requires fresh approval even for the same predicate`, () => {
    const data = numeric(reader, 'A', ['0.70', false], ['0.72', false]);
    approve(data, a);
    data.reference = numeric(reader, 'A', ['0.72', false], ['0.72', false]).reference;
    expectDecision(seal(data), 'INVALID', {
      findings: [{ side: 'control', slot: a, code: 'stale-approval' }, unapproved],
    });
    data.policy.exceptions = [];
    approve(data, a, 'fresh-review');
    expectDecision(data, 'PASS', { outstanding: [a] });
  });

  test(`${reader}: a gain on another trial cannot offset a loss at the same mean`, () => {
    const data = numericTrials(reader, 'H', {
      reference: [['0.875', true], ['0.875', true]],
      candidate: [['0.8125', true], ['0.9375', true]],
      totals: { reference: '1.75', candidate: '1.75' },
    });
    expectDecision(data, 'REGRESSION', { findings: [loss], gains: [b] });
  });

  test(`${reader}: the zero allowance belongs only to the still-failing reviewed trial`, () => {
    expectDecision(mixedTrials(reader), 'REGRESSION', {
      findings: [{ side: 'candidate', slot: b, code: 'new-failure' }], gains: [a, c], outstanding: [a],
    });
  });

  test(`${reader}: candidate contradiction suppresses only the unreliable trial's gain`, () => {
    expectDecision(mixedTrials(reader, false), 'INVALID', {
      findings: [
        { side: 'candidate', slot: b, code: 'new-failure' },
        { side: 'candidate', slot: c, code: 'invalid-verdict' },
      ],
      gains: [a], outstanding: [a],
    });
  });

  test(`${reader}: a blocked scorer cannot contribute a gain on an otherwise valid trial`, () => {
    const data = mixedTrials(reader);
    data.trust.candidates[0].scorers.find(entry => entry.id === c).version = '2';
    expectDecision(data, 'INVALID', {
      findings: [
        { side: 'candidate', slot: b, code: 'new-failure' },
        { side: 'candidate', slot: c, code: 'scorer-mismatch' },
      ],
      gains: [a], outstanding: [a],
    });
  });

  test(`${reader}: one unapproved reference trial suppresses performance even on reviewed trials`, () => {
    const data = numericTrials(reader, 'A', {
      reference: [['0.70', false], ['0.80', true], ['0.70', false]],
      candidate: [['0.75', false], ['0.79', false], ['0.90', true]],
      totals: { reference: '2.2', candidate: '2.44' },
    });
    approve(data, a);
    expectDecision(data, 'INVALID', { findings: [{ side: 'reference', slot: c, code: 'unapproved' }] });
  });

  test(`${reader}: a bad exception suppresses every gain, outstanding item and regression`, () => {
    const data = mixedTrials(reader, false);
    approve(data, c, 'passing-reference');
    expectDecision(data, 'INVALID', { findings: [
      { side: 'candidate', slot: c, code: 'invalid-verdict' },
      { side: 'control', slot: c, code: 'exception' },
    ] });
  });
}
