import { test } from 'node:test';
import { noncritical, sharedMetricSwap } from './support/decision-mixed.mjs';
import { approve, definitionHash, expectDecision, numericTrials } from './support/decision-samples.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const a = ids['KE.cap'];
const b = ids['KE.fmt'];
const c = ids['FR.cap'];
const unexpected = { side: 'candidate', slot: null, code: 'unexpected' };
const omitted = [a, b].map(slot => ({ side: 'candidate', slot, code: 'missing' }));

function nativeRows(run) {
  return run.testCases ?? run.results.results;
}

function components(row) {
  return row.metricsData ?? row.gradingResult.componentResults;
}

function kenya(run) {
  return nativeRows(run).find(row => (row.input ?? row.testCase.vars.country) === 'Kenya');
}

function trials(reader, candidate = [true, true], count = 2) {
  const data = numericTrials(reader, reader === 'promptfoo' ? 'accuracy' : 'Accuracy', {
    reference: Array.from({ length: count }, () => ['1', true]),
    candidate: candidate.map(pass => [pass ? '1' : '0', pass]),
    totals: { reference: String(count), candidate: String(candidate.filter(Boolean).length) },
  });
  const bit = sample(reader).policy.rules[0];
  for (const slot of data.manifest.required) {
    slot.assertionId = 'cap';
    slot.scorer = 'capital';
    slot.predicateSha256 = definitionHash(slot.selector.assertion ?? slot.selector.metric);
  }
  data.policy.rules = data.manifest.required.map(({ id }) => ({ ...bit, id }));
  return seal(data);
}

function relabelSecondTrial(run, trial) {
  const row = nativeRows(run)[1];
  if (run.testCases) {
    row.input = `Kenya [trial=${trial}]`;
  } else {
    const vars = { ...row.testCase.vars, trial };
    row.vars = vars;
    row.testCase.vars = vars;
    run.config.tests[1].vars = vars;
  }
}

function reviseCapital(run) {
  const row = kenya(run);
  if (row.metricsData) {
    row.metricsData.find(entry => entry.name === 'Accuracy').threshold = 0.75;
  } else {
    row.testCase.assert.find(entry => entry.metric === 'accuracy').type = 'icontains';
    row.gradingResult.componentResults.find(entry => entry.assertion.metric === 'accuracy').assertion.type = 'icontains';
    run.config.tests.find(entry => entry.vars.country === 'Kenya').assert.find(entry => entry.metric === 'accuracy').type = 'icontains';
  }
}

function duplicateCapital(run) {
  const row = kenya(run);
  const entries = components(row);
  if (row.metricsData) {
    entries.push(entries.find(entry => entry.name === 'Accuracy'));
    const summary = run.metricsScores.find(entry => entry.metric === 'Accuracy');
    summary.passes++;
    summary.scores.push(1);
  } else {
    const component = entries.find(entry => entry.assertion.metric === 'accuracy');
    entries.push(component);
    row.testCase.assert.push(component.assertion);
    run.config.tests.find(entry => entry.vars.country === 'Kenya').assert.push(component.assertion);
    row.gradingResult.namedScoreWeights.accuracy++;
    const { metrics } = run.results.prompts[0];
    metrics.namedScores.accuracy++;
    metrics.namedScoresCount.accuracy++;
    metrics.namedScoreWeights.accuracy++;
    metrics.assertPassCount++;
  }
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: C02 case, declaration and component order cannot decide identity`, () => {
    const data = sample(reader, 'good-again');
    for (const row of nativeRows(data.candidate).reverse()) components(row).reverse();
    expectDecision(seal(data), 'PASS');
  });

  test(`${reader}: C06 missing country versus C07 substituted country and C08 extras`, () => {
    const [shorter, replaced] = reader === 'promptfoo' ? ['3tests', 'swapped'] : ['drop-one', 'swap'];
    expectDecision(sample(reader, shorter), 'INCOMPLETE', { findings: omitted });
    expectDecision(sample(reader, replaced), 'INVALID', { findings: [unexpected, ...omitted] });
    expectDecision(sample(reader, 'extra'), 'INVALID', { findings: [unexpected] });
  });

  test(`${reader}: T01 reversed explicit trials and T02 absent trial`, () => {
    const data = trials(reader);
    nativeRows(data.candidate).reverse();
    expectDecision(seal(data), 'PASS');
    expectDecision(trials(reader, [true]), 'INCOMPLETE', { findings: [omitted[1]] });
  });

  test(`${reader}: T03 duplicates and T04 extras never fill the last trial`, () => {
    const data = trials(reader);
    relabelSecondTrial(data.candidate, 't1');
    expectDecision(seal(data), 'INVALID', { findings: [
      { side: 'candidate', slot: a, code: 'duplicate' }, omitted[1],
    ] });
    relabelSecondTrial(data.candidate, 't3');
    expectDecision(seal(data), 'INVALID', { findings: [unexpected, omitted[1]] });
  });

  test(`${reader}: no best or worst duplicate is chosen; trial three still regresses`, () => {
    const data = trials(reader, [true, false, false], 3);
    relabelSecondTrial(data.candidate, 't1');
    const findings = [
      { side: 'candidate', slot: a, code: 'duplicate' }, omitted[1],
      ...['excess-loss', 'hard-breach', 'new-failure'].map(code => ({ side: 'candidate', slot: c, code })),
    ];
    expectDecision(seal(data), 'INVALID', { findings });
    nativeRows(data.candidate).reverse();
    expectDecision(seal(data), 'INVALID', { findings });
  });

  test(`${reader}: T05 version, T10 absent proof and T12 scorer identity are separate from grades`, () => {
    const data = trials(reader);
    const proof = data.trust.candidates[0].scorers.find(entry => entry.id === b);
    proof.version = '2';
    const mismatch = { side: 'candidate', slot: b, code: 'scorer-mismatch' };
    expectDecision(data, 'INVALID', { findings: [mismatch] });
    delete proof.version;
    expectDecision(data, 'INVALID', { findings: [{ side: 'candidate', slot: b, code: 'provenance' }] });
    proof.version = '1';
    proof.scorer = 'other-capital';
    expectDecision(data, 'INVALID', { findings: [mismatch] });
  });

  test(`${reader}: T06 erasure makes both shared-name properties ambiguous`, () => {
    const data = sharedMetricSwap(reader);
    const rows = components(kenya(data.candidate));
    const key = reader === 'promptfoo' ? 'assertion' : 'threshold';
    for (const row of rows) delete row[key];
    approve(data, a);
    expectDecision(data, 'INVALID', { findings: [a, b].map(slot => ({ side: 'candidate', slot, code: 'ambiguous' })) });
  });

  test(`${reader}: T07 predicate drift cannot inherit the old approved failure`, () => {
    const data = sample(reader, 'worse', 'worse');
    noncritical(data.policy.rules[0]);
    reviseCapital(data.candidate);
    approve(data, a);
    expectDecision(data, 'INVALID', { findings: [{ side: 'candidate', slot: a, code: 'definition-mismatch' }] });
  });

  test(`${reader}: T08 the revised reference requires a new review of the revised predicate`, () => {
    const data = sample(reader, 'worse', 'worse');
    noncritical(data.policy.rules[0]);
    approve(data, a, 'old');
    reviseCapital(data.reference);
    reviseCapital(data.candidate);
    const { selector } = data.manifest.required[0];
    if (selector.assertion) selector.assertion.type = 'icontains';
    else selector.metric.threshold = 0.75;
    data.manifest.required[0].predicateSha256 = definitionHash(selector.assertion ?? selector.metric);
    data.manifest.revision = '2';
    expectDecision(seal(data), 'INVALID', { findings: [
      { side: 'control', slot: a, code: 'stale-approval' },
      { side: 'reference', slot: a, code: 'unapproved' },
    ] });
    data.policy.exceptions = [];
    approve(data, a, 'fresh');
    expectDecision(data, 'PASS', { outstanding: [a] });
  });

  test(`${reader}: T09 revision drift blocks both Kenya properties`, () => {
    const data = sample(reader, 'good-again');
    for (const proof of data.trust.candidates[0].scorers) if ([a, b].includes(proof.id)) proof.caseRevision = '2';
    expectDecision(data, 'INVALID', { findings: [a, b].map(slot => ({ side: 'candidate', slot, code: 'revision-mismatch' })) });
  });

  test(`${reader}: T11 a ninth passing observation violates multiplicity`, () => {
    const data = sample(reader, 'good-again');
    duplicateCapital(data.candidate);
    expectDecision(seal(data), 'INVALID', { findings: [{ side: 'candidate', slot: a, code: 'duplicate' }] });
  });

  test(`${reader}: R05 an unscored reference never supplies a gain`, () => {
    expectDecision(sample(reader, 'good-again', 'error-one'), 'INVALID', {
      findings: [ids['PE.cap'], ids['PE.fmt']].map(slot => ({ side: 'reference', slot, code: 'unscored' })),
    });
  });

  test(`${reader}: R11 aggregate-only evidence cannot establish slot gaps`, () => {
    const data = sample(reader, 'good-again');
    if (reader === 'promptfoo') delete data.candidate.results.results;
    else delete data.candidate.testCases;
    expectDecision(seal(data), 'INVALID', { findings: [{ side: 'candidate', slot: null, code: 'unsupported' }] });
  });
}

test('Promptfoo: a different provider cannot inherit the only missing country', () => {
  const data = sample('promptfoo', 'good-again');
  kenya(data.candidate).provider.label = 'another-provider';
  expectDecision(seal(data), 'INVALID', { findings: [unexpected, ...omitted] });
});

test('Promptfoo: protected throw evidence changes a failed zero, not its scored sibling', () => {
  const data = sample();
  data.trust.candidates[0].errors.push(a);
  expectDecision(data, 'INCOMPLETE', { findings: [{ side: 'candidate', slot: a, code: 'unscored' }] });
  data.trust.candidates[0].errors.push(b);
  expectDecision(data, 'INVALID', { findings: [
    { side: 'candidate', slot: a, code: 'unscored' },
    { side: 'candidate', slot: b, code: 'invalid' },
  ] });
});
