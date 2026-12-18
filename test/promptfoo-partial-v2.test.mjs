import assert from 'node:assert/strict';
import { test } from 'node:test';
import { promptfoo } from '../src/promptfoo.mjs';
import { expectDecision } from './support/decision-samples.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const issue = (code, slot = null) => ({ side: 'candidate', slot, code });
const omittedKenya = [issue('missing', ids['KE.cap']), issue('missing', ids['KE.fmt'])];
const malformed = issue('invalid-verdict', ids['KE.cap']);

function findRow(data, country) {
  return data.candidate.results.results.find(row => row.testCase.vars.country === country);
}

function uncertainVerdict() {
  const data = sample('promptfoo', 'good-again');
  findRow(data, 'Kenya').gradingResult.componentResults[0].pass = 'true';
  return data;
}

test('a malformed verdict cannot hide seven known passes behind a zero assertion total', () => {
  const data = uncertainVerdict();
  const { metrics } = data.candidate.results.prompts[0];
  metrics.assertPassCount = 0;
  expectDecision(seal(data), 'INVALID', { findings: [issue('prompt-assertions-passed'), malformed] });
});

test('the unknown verdict may change one assertion and one case, not the other seven and three', () => {
  const data = uncertainVerdict();
  const { prompts, stats } = data.candidate.results;
  for (const unknownPass of [1, 0]) {
    Object.assign(prompts[0].metrics, {
      assertPassCount: 7 + unknownPass, assertFailCount: 1 - unknownPass,
      testPassCount: 3 + unknownPass, testFailCount: 1 - unknownPass,
    });
    Object.assign(stats, { successes: 3 + unknownPass, failures: 1 - unknownPass });
    expectDecision(seal(data), 'INVALID', { findings: [malformed] });
  }
});

test('lower and upper bounds reveal prompt and run contradictions without assuming a verdict', () => {
  const data = uncertainVerdict();
  const { prompts, stats } = data.candidate.results;
  for (const passed of [2, 5]) {
    Object.assign(prompts[0].metrics, {
      assertPassCount: passed === 2 ? 6 : 9, assertFailCount: 2,
      testPassCount: passed, testFailCount: 2, testErrorCount: 1,
    });
    Object.assign(stats, { successes: passed, failures: 2, errors: 1 });
    expectDecision(seal(data), 'INVALID', {
      findings: [issue('prompt-assertions-failed'), issue('prompt-assertions-passed'), issue('prompt-tests-errors'),
        issue('prompt-tests-failed'), issue('prompt-tests-passed'), issue('run-errors'), issue('run-failed'),
        issue('run-passed'), malformed],
    });
  }
});

test('two unknown assertion verdicts in one row leave only one uncertain test', () => {
  const data = uncertainVerdict();
  const { prompts, stats } = data.candidate.results;
  findRow(data, 'Kenya').gradingResult.componentResults[1].pass = 1;
  Object.assign(prompts[0].metrics, { assertPassCount: 6, assertFailCount: 2, testFailCount: 2 });
  stats.failures = 2;
  expectDecision(seal(data), 'INVALID', {
    findings: [issue('prompt-tests-failed'), issue('run-failed'), malformed, issue('invalid-verdict', ids['KE.fmt'])],
  });
});

test('a judged failure still decides a test whose other assertion verdict is malformed', () => {
  const data = sample('promptfoo', 'worse');
  const { prompts, stats } = data.candidate.results;
  findRow(data, 'Kenya').gradingResult.componentResults[1].pass = null;
  Object.assign(prompts[0].metrics, { assertFailCount: 0, testFailCount: 0 });
  stats.failures = 0;
  expectDecision(seal(data), 'INVALID', {
    findings: [issue('prompt-assertions-failed'), issue('prompt-tests-failed'), issue('run-failed'),
      ...['excess-loss', 'hard-breach', 'new-failure'].map(code => issue(code, ids['KE.cap'])),
      issue('invalid-verdict', ids['KE.fmt'])],
  });
});

for (const [name, alter] of [
  ['metric', row => { row.gradingResult.componentResults[0] = null; }],
  ['grade', row => { delete row.gradingResult; }],
]) {
  test(`an unsupported France ${name} cannot mask the absent Kenya row or prove France missing`, () => {
    const data = sample('promptfoo', '3tests');
    const row = findRow(data, 'France');
    alter(row);
    const { uncertainCases } = promptfoo(data.candidate);
    assert.deepEqual(uncertainCases, [{ provider: row.provider, vars: { country: 'France' } }]);
    expectDecision(seal(data), 'INVALID', { findings: [issue('unsupported'), ...omittedKenya] });
  });
}

test('an unreadable row with no case identity cannot prove any remaining case absent', () => {
  const data = sample('promptfoo', '3tests');
  data.candidate.results.results[0] = null;
  assert.equal(Object.hasOwn(promptfoo(data.candidate), 'uncertainCases'), false);
  expectDecision(seal(data), 'INVALID', { findings: [issue('unsupported')] });
});

test('unsupported weight with an intact identity does not obscure any other absence', () => {
  const data = sample('promptfoo', '3tests');
  const row = findRow(data, 'France');
  row.testCase.assert[0].weight = row.gradingResult.componentResults[0].assertion.weight = 0;
  assert.deepEqual(promptfoo(data.candidate).uncertainCases, []);
  expectDecision(seal(data), 'INVALID', {
    findings: [issue('unsupported'), ...omittedKenya, issue('unsupported', ids['FR.cap'])],
  });
});

test('a provider error with a malformed weight still identifies the affected case and property', () => {
  const data = sample('promptfoo', 'error-one');
  const row = findRow(data, 'Peru');
  row.testCase.assert[0].weight = '1';
  const { observations, uncertainCases } = promptfoo(data.candidate);
  assert.deepEqual(uncertainCases, []);
  const peru = observations.filter(item => item.selector.vars.country === 'Peru');
  assert.deepEqual(peru.map(item => item.state), ['invalid', 'unscored']);
  assert.deepEqual(peru[0].codes, ['unsupported']);
});

test('unassigned prompt contributions cannot exceed the number of actual components', () => {
  const data = sample('promptfoo', 'good-again');
  const row = findRow(data, 'Kenya');
  row.provider.label = 'other';
  delete row.promptIdx;
  const { metrics } = data.candidate.results.prompts[0];
  metrics.assertPassCount = 9;
  metrics.namedScoresCount.accuracy = 6;
  expectDecision(seal(data), 'INVALID', {
    findings: [issue('prompt-assertions-passed'), issue('prompt-count'), issue('unexpected'), ...omittedKenya],
  });
});

test('a malformed grade cannot conceal known test, assertion and named count lower bounds', () => {
  const data = sample('promptfoo', '3tests');
  const { prompts, stats } = data.candidate.results;
  delete findRow(data, 'France').gradingResult;
  stats.successes = 0;
  stats.errors = 2;
  Object.assign(prompts[0].metrics, { assertPassCount: 0, testPassCount: 4, testErrorCount: 2 });
  prompts[0].metrics.namedScoresCount.format = 1;
  expectDecision(seal(data), 'INVALID', {
    findings: [issue('prompt-assertions-passed'), issue('prompt-count'), issue('prompt-tests-errors'),
      issue('prompt-tests-passed'), issue('run-errors'), issue('run-passed'), issue('unsupported'), ...omittedKenya],
  });
});
