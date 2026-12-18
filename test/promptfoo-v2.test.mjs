import assert from 'node:assert/strict';
import { test } from 'node:test';
import { promptfoo } from '../src/promptfoo.mjs';
import { errorAndRegression, noncritical, sharedMetricSwap } from './support/decision-mixed.mjs';
import { approve, expectDecision } from './support/decision-samples.mjs';
import { capitalPlan, ids, sample, seal } from './support/v2.mjs';

const kenya = ids['KE.cap'];
const peru = ids['PE.cap'];
const candidate = (code, slot = null) => ({ side: 'candidate', slot, code });
const noKenya = [candidate('missing', kenya), candidate('missing', ids['KE.fmt'])];

function country(run, name) {
  return run.results.results.find(row => row.testCase.vars.country === name);
}

function setCapital(run, name, answer, pass, weighted = false) {
  const row = country(run, name);
  const score = pass ? 1 : weighted ? 0.8 : 0.5;
  const accuracy = pass ? 1 : weighted ? 0.75 : 0;
  const reason = pass ? 'Assertion passed' : 'Assertion failed';
  row.response.output = answer;
  Object.assign(row, { score, success: pass, failureReason: pass ? 0 : 1 });
  if (pass) delete row.error;
  else row.error = reason;
  row.namedScores.accuracy = accuracy;
  const grade = row.gradingResult;
  Object.assign(grade, { score, pass, reason });
  grade.namedScores.accuracy = accuracy;
  const capital = grade.componentResults.find(check => check.assertion.type === 'contains');
  Object.assign(capital, { score: Number(pass), pass, reason });
}

function failedPeru() {
  const data = sample('promptfoo', 'good-again');
  setCapital(data.candidate, 'Peru', 'Quito', false);
  const { prompts, stats } = data.candidate.results;
  Object.assign(stats, { successes: 3, failures: 1 });
  Object.assign(prompts[0].metrics, {
    namedScores: { accuracy: 3, format: 4 }, score: 3.5,
    assertPassCount: 7, assertFailCount: 1, testPassCount: 3, testFailCount: 1,
  });
  return data;
}

function weightedSample() {
  const data = sample('promptfoo', 'weighted', 'weighted');
  const { manifest, rules } = capitalPlan('promptfoo', true);
  data.manifest = manifest;
  data.policy.rules = rules;
  noncritical(rules.find(rule => rule.id === kenya));
  approve(data, kenya);
  return data;
}

test('C02: a common test index and arbitrary explanations cannot change identity or verdicts', () => {
  const data = sample('promptfoo', 'good-again');
  for (const row of data.candidate.results.results) {
    row.testIdx = 7;
    row.testCase.assert.reverse();
    row.gradingResult.reason = 'Scorer threw an error';
  }
  expectDecision(seal(data), 'PASS');
});

test('C13: a scorer error does not turn a judged sibling into a gap', () => {
  const data = sample('promptfoo', 'good-again');
  const row = country(data.candidate, 'Peru');
  const grade = row.gradingResult;
  const component = grade.componentResults[0];
  delete component.score;
  delete component.pass;
  component.error = 'unavailable';
  delete row.namedScores.accuracy;
  delete grade.namedScores.accuracy;
  delete grade.namedScoreWeights.accuracy;
  const { metrics } = data.candidate.results.prompts[0];
  metrics.assertPassCount = 7;
  for (const map of [metrics.namedScores, metrics.namedScoresCount, metrics.namedScoreWeights]) map.accuracy = 3;
  expectDecision(seal(data), 'INCOMPLETE', { findings: [candidate('unscored', peru)] });
  data.trust.candidates[0].errors = [peru];
  expectDecision(data, 'INCOMPLETE', { findings: [candidate('unscored', peru)] });
});

test('C13: receipt evidence separates a disguised scorer throw from an ordinary failed zero', () => {
  const data = failedPeru();
  country(data.candidate, 'Peru').gradingResult.componentResults[0].reason = 'Scorer threw an error';
  expectDecision(seal(data), 'REGRESSION', {
    findings: ['excess-loss', 'hard-breach', 'new-failure'].map(code => candidate(code, peru)),
  });
  data.trust.candidates[0].errors = [peru];
  expectDecision(data, 'INCOMPLETE', { findings: [candidate('unscored', peru)] });
});

test('C14: mixed score and error evidence does not count as a loss or unscore its sibling', () => {
  const data = failedPeru();
  const grade = country(data.candidate, 'Peru').gradingResult;
  grade.componentResults[0].metadata = { scoringError: 'private exception' };
  expectDecision(seal(data), 'INVALID', { findings: [candidate('invalid', peru)] });
});

test('C14: a receipt cannot turn a genuine passing score into a throw placeholder', () => {
  const data = sample('promptfoo', 'good-again');
  data.trust.candidates[0].errors = [peru];
  expectDecision(data, 'INVALID', { findings: [candidate('invalid', peru)] });
});

test('a provider error marker contradicts grades even when the response omits a second error copy', () => {
  const data = failedPeru();
  country(data.candidate, 'Peru').failureReason = 2;
  expectDecision(seal(data), 'INVALID', {
    findings: [candidate('case-verdict'), candidate('invalid', peru), candidate('invalid', ids['PE.fmt'])],
  });
});

test('W02: moving the failed capital from Kenya to Peru preserves all weighted totals but fails', () => {
  const data = weightedSample();
  data.trust.candidates[0].treatment = 'weighted-swap';
  data.candidate.config.providers[0].config.answers = { Peru: 'Quito' };
  setCapital(data.candidate, 'Kenya', 'Nairobi', true, true);
  setCapital(data.candidate, 'Peru', 'Quito', false, true);
  expectDecision(seal(data), 'REGRESSION', {
    findings: ['excess-loss', 'hard-breach', 'new-failure'].map(code => candidate(code, peru)), gains: [kenya],
  });
});

test('T06: erased discriminators leave uniform-weight grades and counters independently checkable', () => {
  const data = sharedMetricSwap('promptfoo');
  approve(data, kenya);
  for (const component of country(data.candidate, 'Kenya').gradingResult.componentResults) delete component.assertion;
  country(data.candidate, 'Kenya').score = 1;
  data.candidate.results.prompts[0].metrics.assertFailCount = 0;
  data.candidate.results.prompts[0].metrics.namedScores.accuracy = 2;
  data.candidate.results.stats.failures = 0;
  expectDecision(seal(data), 'INVALID', {
    findings: [candidate('case-grade'), candidate('prompt-assertions-failed'), candidate('prompt-sum'), candidate('run-failed'),
      candidate('ambiguous', kenya), candidate('ambiguous', ids['KE.fmt'])],
  });
});

test('X03: an unregistered provider cannot borrow the prompt index to cover Kenya', () => {
  const data = sample('promptfoo', 'good-again');
  country(data.candidate, 'Kenya').provider.label = 'other';
  expectDecision(seal(data), 'INVALID', { findings: [candidate('unexpected'), ...noKenya] });
});

test('S01–S03: bad weighted totals still expose the approved outstanding failure', () => {
  const data = weightedSample();
  const { metrics } = data.candidate.results.prompts[0];
  metrics.namedScoresCount.accuracy = 7;
  metrics.namedScoreWeights.accuracy = 15;
  expectDecision(seal(data), 'INVALID', {
    findings: [candidate('prompt-count'), candidate('prompt-weight')], outstanding: [kenya],
  });
});

test('a contradicted scorer throw keeps the measured loss and the other provider gap', () => {
  const data = errorAndRegression('promptfoo');
  data.trust.candidates[0].errors = [peru];
  expectDecision(data, 'INVALID', {
    findings: [
      ...['excess-loss', 'hard-breach', 'new-failure'].map(code => candidate(code, kenya)),
      candidate('invalid', peru),
      candidate('unscored', ids['PE.fmt']),
    ],
  });
});

test('S04 and S05: prompt and run contradictions do not erase provider gaps', () => {
  const data = sample('promptfoo', 'error-one');
  data.candidate.results.prompts[0].metrics.testErrorCount = 0;
  data.candidate.results.stats.successes = 4;
  expectDecision(seal(data), 'INVALID', {
    findings: [candidate('prompt-tests-errors'), candidate('run-passed'),
      candidate('unscored', peru), candidate('unscored', ids['PE.fmt'])],
  });
});

test('S06: consistent failure totals cannot legitimize a false passing bit', () => {
  const data = failedPeru();
  const row = country(data.candidate, 'Peru');
  row.gradingResult.componentResults[0].score = 1;
  for (const group of [row, row.gradingResult]) {
    group.score = 1;
    group.namedScores.accuracy = 1;
  }
  const { metrics } = data.candidate.results.prompts[0];
  metrics.namedScores.accuracy = metrics.score = 4;
  expectDecision(seal(data), 'INVALID', { findings: [candidate('invalid-verdict', peru)] });
});

test('S07: no score coercion and no loss of independent counters or other names', () => {
  const data = sample('promptfoo', 'good-again');
  country(data.candidate, 'Kenya').gradingResult.componentResults[0].score = '1';
  const { metrics } = data.candidate.results.prompts[0];
  metrics.namedScores.format = 3;
  metrics.assertPassCount = 7;
  expectDecision(seal(data), 'INVALID', {
    findings: [candidate('prompt-assertions-passed'), candidate('prompt-sum'), candidate('invalid-score', kenya)],
  });
});

test('two labelled providers share an implementation and prompt id but not Kenya outcomes', () => {
  const { candidate: run } = sample('promptfoo', 'two-providers');
  const { issues, observations } = promptfoo(run);
  assert.deepEqual(issues, []);
  const accuracy = observations.filter(item => item.selector.assertion.metric === 'accuracy');
  for (const label of ['agent', 'agent-b']) {
    const rows = accuracy.filter(item => item.selector.provider.label === label);
    const byCountry = Object.fromEntries(rows.map(item => [item.selector.vars.country, item.pass]));
    assert.deepEqual(byCountry, { Kenya: label === 'agent', Japan: true, France: true, Peru: true });
  }
  const [first, second] = run.results.prompts;
  first.metrics.namedScores.accuracy -= 1;
  second.metrics.namedScores.accuracy += 1;
  assert.deepEqual(promptfoo(run).issues, ['prompt-sum']);
});
