import { test } from 'node:test';
import { definitionHash, expectDecision } from './support/decision-samples.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const peru = ids['PE.cap'];
const kenya = ids['KE.cap'];

function finding(code, slot = null, side = 'candidate') {
  return { side, slot, code };
}

function metric(run, input, name = 'Accuracy') {
  return run.testCases.find(row => row.input === input).metricsData.find(item => item.name === name);
}

function summary(run, name = 'Accuracy') {
  return run.metricsScores.find(group => group.metric === name);
}

function declareMetric(data, name, rule) {
  const threshold = rule ? 0.5 : null;
  const predicate = { name, threshold, strictMode: false };
  const predicateSha256 = definitionHash(predicate);
  const cases = data.manifest.required.filter(slot => slot.assertionId === 'cap');
  const slots = cases.map((slot, index) => ({
    ...slot, id: (index + 9).toString(16).padStart(32, '0'),
    metric: name, assertionId: name, scorer: name, predicateSha256,
    selector: { ...slot.selector, metric: predicate },
  }));
  if (rule) {
    data.manifest.required.push(...slots);
    data.policy.rules.push(...slots.map(({ id }) => ({ ...rule, id })));
  } else {
    data.manifest.diagnostic.push(...slots);
  }
  return slots.map(slot => slot.id);
}

function brevityPlan() {
  const data = sample('deepeval', 'score-only', 'score-only');
  const briefIds = declareMetric(data, 'Brevity', data.policy.rules[0]);
  return { data, briefIds };
}

test('DeepEval D01: a declared score-only diagnostic contributes native errors but no gates', () => {
  const data = sample('deepeval', 'score-only');
  declareMetric(data, 'Brevity');
  expectDecision(seal(data), 'PASS');
});

function judgedBrevityReference() {
  const plan = brevityPlan();
  const { reference } = plan.data;
  for (const row of reference.testCases) {
    Object.assign(metric(reference, row.input, 'Brevity'), { threshold: 0.5, success: true });
  }
  Object.assign(summary(reference, 'Brevity'), { scores: [1, 1, 1, 1], passes: 4, errors: 0 });
  return plan;
}

test('DeepEval D02: only the candidate lacks four uniquely attributable verdicts', () => {
  const { data, briefIds } = judgedBrevityReference();
  expectDecision(seal(data), 'INCOMPLETE', { findings: briefIds.map(id => finding('missing-verdict', id)) });
});

test('DeepEval score-only gaps use strict mode to exclude same-name judged diagnostics', () => {
  const { data, briefIds } = judgedBrevityReference();
  const strict = { name: 'Brevity', threshold: 0.5, strictMode: true };
  data.manifest.diagnostic = briefIds.map((id, index) => {
    const slot = data.manifest.required.find(item => item.id === id);
    return {
      ...slot, id: (index + 13).toString(16).padStart(32, '0'), scorer: 'strict', assertionId: 'strict',
      predicateSha256: definitionHash(strict), selector: { ...slot.selector, metric: strict },
    };
  });
  for (const row of data.candidate.testCases) {
    row.metricsData.unshift({ ...strict, score: 1, success: true });
  }
  Object.assign(summary(data.candidate, 'Brevity'), { scores: [1, 1, 1, 1], passes: 4 });
  expectDecision(seal(data), 'INCOMPLETE', { findings: briefIds.map(id => finding('missing-verdict', id)) });
});

test('DeepEval D03: matching missing verdicts leave eight findings and invalidate the reference', () => {
  const { data, briefIds } = brevityPlan();
  const findings = ['candidate', 'reference'].flatMap(side => briefIds.map(id => finding('missing-verdict', id, side)));
  expectDecision(seal(data), 'INVALID', { findings });
});

test('DeepEval D04: undeclared score-only metrics are extras', () => {
  expectDecision(sample('deepeval', 'score-only'), 'INVALID', { findings: [finding('unexpected')] });
});

test('DeepEval D05: diagnostics cannot replace a missing capital grade', () => {
  const data = sample('deepeval', 'score-only');
  declareMetric(data, 'Brevity');
  const row = data.candidate.testCases.find(item => item.input === 'Peru');
  row.metricsData = row.metricsData.filter(item => item.name !== 'Accuracy');
  Object.assign(summary(data.candidate), { scores: [1, 1, 1], passes: 3 });
  expectDecision(seal(data), 'INCOMPLETE', { findings: [finding('missing', peru)] });
});

test('DeepEval diagnostics still have to account for every unjudged observation', () => {
  const data = sample('deepeval', 'score-only');
  declareMetric(data, 'Brevity');
  Object.assign(summary(data.candidate, 'Brevity'), { scores: [1], passes: 1, errors: 3 });
  expectDecision(seal(data), 'INVALID', {
    findings: [finding('metric-errors'), finding('metric-passed'), finding('metric-scores')],
  });
});

test('DeepEval C13: an isolated scorer error leaves the other metric judged', () => {
  const data = sample('deepeval', 'error-one');
  const format = metric(data.candidate, 'Peru', 'Format');
  delete format.error;
  Object.assign(format, { score: 1, success: true });
  Object.assign(summary(data.candidate, 'Format'), { scores: [1, 1, 1, 1], passes: 4, errors: 0 });
  expectDecision(seal(data), 'INCOMPLETE', { findings: [finding('unscored', peru)] });
});

for (const [score, success] of [[1, true], [0, false]]) {
  test(`DeepEval C14: a genuine ${score} plus an explicit error is not a grade`, () => {
    const data = sample('deepeval', 'good-again');
    Object.assign(metric(data.candidate, 'Peru'), { score, success, error: 'private\n::error::not a grade' });
    expectDecision(seal(data), 'INVALID', { findings: [finding('invalid', peru)] });
  });
}

test('DeepEval: a success claim with an unscored error is contradictory', () => {
  const data = sample('deepeval', 'error-one');
  metric(data.candidate, 'Peru').success = true;
  expectDecision(seal(data), 'INVALID', { findings: [finding('invalid', peru), finding('unscored', ids['PE.fmt'])] });
});

for (const [id, scores, passes, codes] of [
  ['S01', [0, 1, 1, 1], 4, ['metric-scores']],
  ['S02', [1, 1, 1, 1], 3, ['metric-passed']],
  ['S03', [0, 1, 1, 1], 3, ['metric-passed', 'metric-scores']],
]) {
  test(`DeepEval ${id}: distinguish the score multiset from its pass counter`, () => {
    const data = sample('deepeval', 'good-again');
    Object.assign(summary(data.candidate), { scores, passes });
    expectDecision(seal(data), 'INVALID', { findings: codes.map(code => finding(code)) });
  });
}

test('DeepEval S04: a summary contradiction preserves both Peru scorer errors', () => {
  const data = sample('deepeval', 'error-one');
  summary(data.candidate).errors = 0;
  expectDecision(seal(data), 'INVALID', {
    findings: [finding('metric-errors'), finding('unscored', peru), finding('unscored', ids['PE.fmt'])],
  });
});

test('DeepEval S05: wrong case and run summaries do not cancel each other', () => {
  const data = sample('deepeval', 'good-again');
  data.candidate.testCases[0].success = false;
  Object.assign(data.candidate, { testPassed: 3, testFailed: 1 });
  summary(data.candidate).fails = 1;
  expectDecision(seal(data), 'INVALID', {
    findings: [finding('case-verdict'), finding('metric-failed'), finding('run-failed'), finding('run-passed')],
  });
});

test('DeepEval S06: a contradictory verdict stays invalid when all native totals agree', () => {
  const data = sample('deepeval');
  metric(data.candidate, 'Kenya').score = 1;
  summary(data.candidate).scores = [1, 1, 1, 1];
  expectDecision(seal(data), 'INVALID', { findings: [finding('invalid-verdict', kenya)] });
});

for (const [name, mutation, codes] of [
  ['S07: numeric text', { score: '1' }, ['invalid-score']],
  ['null score', { score: null }, ['invalid-score']],
  ['absent score without error', { score: undefined }, ['invalid-score']],
  ['null verdict', { success: null }, ['invalid-verdict']],
  ['numeric verdict', { success: 1 }, ['invalid-verdict']],
  ['two invalid fields', { score: false, success: 'true' }, ['invalid-score', 'invalid-verdict']],
]) {
  test(`DeepEval rejects ${name} without inferring a grade`, () => {
    const data = sample('deepeval', 'good-again');
    Object.assign(metric(data.candidate, 'Kenya'), mutation);
    expectDecision(seal(data), 'INVALID', { findings: codes.map(code => finding(code, kenya)) });
  });
}

test('DeepEval Z01: a reviewed lower-is-better metric can pass at zero', () => {
  const data = sample('deepeval', 'inverted', 'inverted');
  declareMetric(data, 'Failure rate', {
    class: 'hard', predicate: { max: 0.5 }, bound: { max: 0.5 }, direction: 'lower', unit: 'rate',
    range: [0, 1], allowedLoss: 0,
  });
  expectDecision(seal(data), 'PASS');
});

test('DeepEval R11: summary-only evidence does not invent slot gaps', () => {
  const data = sample('deepeval', 'good-again');
  delete data.candidate.testCases;
  expectDecision(seal(data), 'INVALID', { findings: [finding('unsupported')] });
});
