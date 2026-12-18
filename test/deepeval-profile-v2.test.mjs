import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deepeval } from '../src/deepeval.mjs';
import { decode, RUN_LIMIT } from '../src/json.mjs';
import { sample } from './support/v2.mjs';

function good() {
  return sample('deepeval', 'good-again').candidate;
}

function decoded(run) {
  return decode(Buffer.from(JSON.stringify(run)), RUN_LIMIT);
}

for (const [name, mutate] of [
  ['wrapper', run => ({ testRunData: run })],
  ['competing version signature', run => ({ ...run, results: { version: 3 } })],
  ['mixed conversations', run => ({ ...run, conversationalTestCases: [{}] })],
  ['null conversations', run => ({ ...run, conversationalTestCases: null })],
  ['object conversations', run => ({ ...run, conversationalTestCases: {} })],
  ['missing summary array', run => ({ ...run, metricsScores: undefined })],
  ['non-array cases', run => ({ ...run, testCases: {} })],
  ['empty case inventory', run => ({ ...run, testCases: [] })],
  ['no native grades', run => ({ ...run, testCases: run.testCases.map(row => ({ ...row, metricsData: [] })) })],
]) {
  test(`DeepEval rejects ${name} without grading a subset`, () => {
    assert.deepEqual(deepeval(decoded(mutate(good()))), { observations: [], issues: ['unsupported'] });
  });
}

test('DeepEval reads only the root and distinguishes an empty expectation from no expectation', () => {
  const run = good();
  delete run.conversationalTestCases;
  run.testRunData = sample('deepeval').candidate;
  delete run.testCases[0].expectedOutput;
  run.testCases[1].expectedOutput = null;
  run.testCases[2].expectedOutput = '';
  const { observations, issues } = deepeval(run);
  assert.deepEqual(issues, []);
  assert.equal(observations.length, 8);
  for (const [index, row] of run.testCases.entries()) {
    const matches = observations.filter(item => item.selector.input === row.input);
    assert.deepEqual(matches.map(item => item.selector.expectedOutput), Array(2).fill(index < 2 ? null : row.expectedOutput));
    assert.ok(matches.every(item => item.state === 'scored' && item.pass && item.score === 1));
  }
});

for (const [name, mutate] of [
  ['null case', run => { run.testCases[0] = null; }],
  ['array case', run => { run.testCases[0] = []; }],
  ['numeric input', run => { run.testCases[0].input = 1; }],
  ['object expectation', run => { run.testCases[0].expectedOutput = {}; }],
  ['missing metrics', run => { delete run.testCases[0].metricsData; }],
  ['null metrics', run => { run.testCases[0].metricsData = null; }],
  ['null metric', run => { run.testCases[0].metricsData[0] = null; }],
  ['array metric', run => { run.testCases[0].metricsData[0] = []; }],
  ['empty metric name', run => { run.testCases[0].metricsData[0].name = ''; }],
]) {
  test(`DeepEval rejects a ${name} and preserves independent rows`, () => {
    const run = good();
    mutate(run);
    const { observations, issues } = deepeval(decoded(run));
    assert.deepEqual(issues, ['unsupported']);
    assert.ok(observations.some(item => item.selector.input === run.testCases[1].input && item.state === 'scored'));
  });
}

test('DeepEval C06: an unreadable France metric cannot account for either absent Kenya check', () => {
  const run = sample('deepeval', 'drop-one').candidate;
  const france = run.testCases.find(row => row.input === 'France');
  france.metricsData.push(null);
  const { issues, uncertainCases, observations } = deepeval(decoded(run));
  assert.deepEqual(issues, ['unsupported']);
  assert.deepEqual(uncertainCases, [{ input: 'France', expectedOutput: 'Paris' }]);
  assert.equal(observations.filter(item => item.selector.input === 'France').length, 2);
});

test('DeepEval scopes multiple unreadable metrics once per case, preserving absent and empty expectations', () => {
  const run = good();
  const france = run.testCases.find(row => row.input === 'France');
  const japan = run.testCases.find(row => row.input === 'Japan');
  delete france.expectedOutput;
  france.metricsData.push(null, {}, []);
  japan.expectedOutput = '';
  delete japan.metricsData;
  const { issues, uncertainCases } = deepeval(decoded(run));
  assert.deepEqual(issues, ['unsupported']);
  assert.deepEqual(uncertainCases, [{ input: 'France', expectedOutput: null }, { input: 'Japan', expectedOutput: '' }]);
});

for (const row of [null, { input: 2 }, { input: 'Peru', expectedOutput: {}, metricsData: [] }]) {
  test(`DeepEval cannot localize gaps around an unidentified case ${JSON.stringify(row)}`, () => {
    const run = good();
    run.testCases[0].metricsData.push(null);
    run.testCases[2].metricsData = null;
    run.testCases[1] = row;
    const result = deepeval(decoded(run));
    assert.ok(result.issues.includes('unsupported'));
    assert.ok(result.observations.length);
    assert.equal(Object.hasOwn(result, 'uncertainCases'), false);
  });
}

test('DeepEval does not add uncertain case metadata to a complete report', () => {
  const result = deepeval(decoded(good()));
  assert.deepEqual(result.issues, []);
  assert.equal(Object.hasOwn(result, 'uncertainCases'), false);
});

for (const [name, mutate] of [
  ['case success type', run => { run.testCases[0].success = 1; }],
  ['absent case count', run => { delete run.testPassed; }],
  ['mistyped run count', run => { run.testFailed = '0'; }],
  ['negative count', run => { run.testFailed = -1; }],
  ['fractional count', run => { run.metricsScores[0].passes = JSON.rawJSON('4.0000000000000001'); }],
  ['missing errors', run => { delete run.metricsScores[0].errors; }],
  ['absent group', run => { run.metricsScores.pop(); }],
  ['extra group', run => { run.metricsScores.push({ metric: 'other', scores: [], passes: 0, fails: 0, errors: 0 }); }],
  ['duplicate group', run => { run.metricsScores.push({ ...run.metricsScores[0], scores: [] }); }],
  ['null group', run => { run.metricsScores[0] = null; }],
  ['empty name', run => { run.metricsScores[0].metric = ''; }],
  ['non-array scores', run => { run.metricsScores[0].scores = '1'; }],
  ['null summary score', run => { run.metricsScores[0].scores[0] = null; }],
  ['string summary score', run => { run.metricsScores[0].scores[0] = '1'; }],
]) {
  test(`DeepEval rejects invalid structure: ${name}`, () => {
    const run = good();
    mutate(run);
    const { issues, observations } = deepeval(decoded(run));
    assert.deepEqual(issues, ['invalid']);
    assert.equal(observations.length, 8);
  });
}

test('DeepEval distinguishes hostile names exactly and keeps them out of summary issues', () => {
  const run = good();
  const names = ['__proto__', 'constructor', 'x', 'x ', 'X', ' :: ', 'private\n::error::text', ' '];
  run.metricsScores = [];
  for (const [index, metric] of run.testCases.flatMap(row => row.metricsData).entries()) {
    metric.name = names[index];
    run.metricsScores.unshift({ metric: metric.name, scores: [1], passes: 1, fails: 0, errors: 0 });
  }
  assert.deepEqual(deepeval(decoded(run)).issues, []);
  run.metricsScores[1].errors = 1;
  assert.deepEqual(deepeval(decoded(run)).issues, ['metric-errors']);
});

test('DeepEval reconciles equal-name metrics across distinct selectors and rejects multiset substitutions', () => {
  const run = sample('deepeval').candidate;
  for (const row of run.testCases) {
    const format = row.metricsData.find(metric => metric.name === 'Format');
    Object.assign(format, { name: 'Accuracy', threshold: 0.75 });
  }
  run.metricsScores = [{ metric: 'Accuracy', scores: [0, 1, 1, 1, 1, 1, 1, 1], passes: 7, fails: 1, errors: 0 }];
  assert.deepEqual(deepeval(decoded(run)).issues, []);
  run.metricsScores[0].scores.splice(0, 2, 0.5, 0.5);
  assert.deepEqual(deepeval(decoded(run)).issues, ['metric-scores']);
  run.metricsScores[0].scores.splice(0, 2, 0);
  assert.deepEqual(deepeval(decoded(run)).issues, ['metric-scores']);
});

test('DeepEval compares original decimals, not binary floats or trend millionths', () => {
  const run = good();
  const score = '0.90000000000000000000001';
  const metric = run.testCases[0].metricsData[0];
  const group = run.metricsScores.find(item => item.metric === metric.name);
  metric.score = JSON.rawJSON(score);
  group.scores[2] = JSON.rawJSON(`9.${score.slice(3)}e-1`);
  group.passes = JSON.rawJSON('4.0');
  const { observations, issues } = deepeval(decoded(run));
  assert.deepEqual(issues, []);
  assert.ok(observations.some(row => row.score.raw === score));
  group.scores[2] = 0.9;
  assert.deepEqual(deepeval(decoded(run)).issues, ['metric-scores']);
});

test('DeepEval marks erased discriminators without guessing from metric order or success', () => {
  const run = good();
  const row = run.testCases[0];
  const [first, second] = row.metricsData;
  delete first.threshold;
  delete second.strictMode;
  const { observations, issues } = deepeval(run);
  assert.deepEqual(issues, []);
  const ambiguous = observations.filter(item => item.state === 'ambiguous');
  assert.deepEqual(ambiguous.map(item => item.selector), [first, second].map(({ name }) => ({
    input: row.input, expectedOutput: row.expectedOutput, metric: { name },
  })));
});

for (const fields of [{ threshold: '0.5' }, { strictMode: 'false' }, { strictMode: 0 }, { threshold: null }]) {
  test(`DeepEval rejects malformed discriminator ${JSON.stringify(fields)}`, () => {
    const run = good();
    Object.assign(run.testCases[0].metricsData[0], fields);
    const { observations } = deepeval(run);
    assert.deepEqual(observations.filter(item => item.state === 'invalid').map(item => item.codes), [['unsupported']]);
  });
}

test('DeepEval retains an independent structural error in a group with unreadable metrics', () => {
  const run = good();
  for (const row of run.testCases) {
    row.metricsData[row.metricsData.findIndex(metric => metric.name === 'Accuracy')] = null;
  }
  run.metricsScores.find(group => group.metric === 'Accuracy').errors = '0';
  assert.deepEqual(deepeval(decoded(run)).issues.sort(), ['invalid', 'unsupported']);
});

test('DeepEval drops malformed verdict payloads instead of treating them as evidence', () => {
  const run = good();
  run.testCases[0].metricsData[0].success = { reason: 'private' };
  const { observations } = deepeval(run);
  const invalid = observations.find(item => item.state === 'invalid');
  assert.deepEqual(invalid.codes, ['invalid-verdict']);
  assert.equal(invalid.pass, undefined);
});

test('DeepEval still checks independent fields when a measurement is unreadable', () => {
  const run = good();
  const metric = run.testCases[0].metricsData[0];
  metric.score = '1';
  run.metricsScores.find(group => group.metric === metric.name).passes = 3;
  run.metricsScores.find(group => group.metric !== metric.name).scores.pop();
  run.testFailed = 1;
  const { issues, observations } = deepeval(decoded(run));
  assert.deepEqual(issues.sort(), ['metric-passed', 'metric-scores', 'run-failed']);
  assert.deepEqual(observations.find(item => item.state === 'invalid').codes, ['invalid-score']);
});
