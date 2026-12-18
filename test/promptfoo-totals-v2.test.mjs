import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decode, RUN_LIMIT } from '../src/json.mjs';
import { promptfoo } from '../src/promptfoo.mjs';
import { readFixtureText } from './support/fixtures.mjs';

function fixture(file = 'run-good') {
  return JSON.parse(readFixtureText('promptfoo', `${file}.json`));
}

function inspect(run) {
  return promptfoo(decode(Buffer.from(JSON.stringify(run)), RUN_LIMIT));
}

function expectIssues(run, ...codes) {
  assert.deepEqual(inspect(run).issues.sort(), codes.sort());
}

function unsupported(run) {
  const { issues, observations } = inspect(run);
  assert.ok(issues.includes('unsupported') || observations.some(item => item.codes?.includes('unsupported')));
}

for (const [name, alter] of [
  ['string schema version', run => { run.results.version = '3'; }],
  ['rounded schema version', run => { run.results.version = JSON.rawJSON('3.00000000000000000001'); }],
  ['wrong producer', run => { run.metadata.promptfooVersion = '0.125.2'; }],
  ['no metadata', run => { delete run.metadata; }],
  ['competing export', run => { run.metricsScores = run.testCases = []; }],
  ['custom suite aggregate', run => { run.config.defaultTest = { assertScoringFunction: 'file://aggregator' }; }],
  ['aggregate only', run => { run.results.results = []; }],
  ['non-object statistics', run => { run.results.stats = 1; }],
  ['non-object metrics', run => { run.results.prompts[0].metrics = []; }],
]) {
  test(`unsupported full export: ${name}`, () => {
    const run = fixture();
    alter(run);
    assert.deepEqual(inspect(run), { observations: [], issues: ['unsupported'] });
  });
}

test('two prompts reusing a provider cannot be split by index', () => {
  assert.deepEqual(inspect(fixture('run-two-prompts')), { observations: [], issues: ['unsupported'] });
});

test('unnamed components cannot be silently omitted', () => {
  unsupported(fixture('run-unnamed'));
});

for (const [name, alter] of [
  ['non-numeric test index', row => { row.testIdx = '0'; }],
  ['wrong prompt index', row => { row.promptIdx = 1; }],
  ['wrong prompt id', row => { row.promptId = 'other'; }],
  ['wrong prompt label', row => { row.prompt.label = 'other'; }],
  ['different variables', row => { row.vars.country = 'Kenya'; }],
  ['nested results', row => { row.gradingResult.componentResults[0].componentResults = []; }],
  ['custom aggregation', row => { row.testCase.options.assertScoringFunction = 'file://unknown'; }],
  ['changed declaration', row => { row.testCase.assert[0].value = 'Lyon'; }],
  ['dropped component', row => { row.gradingResult.componentResults.pop(); }],
  ['repeated declaration', row => { row.testCase.assert[1] = row.testCase.assert[0]; }],
  ['undeclared repeat', row => { row.gradingResult.componentResults[1] = row.gradingResult.componentResults[0]; }],
  ['invalid provider', row => { row.provider = null; }],
  ['non-object vars', row => { row.testCase.vars = []; }],
  ['provider error plus grades', row => { row.response.error = 'provider unavailable'; }],
]) {
  test(`reject ${name} and retain the independent Japan observations`, () => {
    const run = fixture();
    alter(run.results.results[0]);
    const { issues, observations } = inspect(run);
    const japan = observations.filter(item => item.selector.vars.country === 'Japan');
    assert.deepEqual(japan.map(item => item.state), ['scored', 'scored']);
    const france = observations.filter(item => item.selector.vars.country === 'France');
    assert.ok(issues.length || france.some(item => item.state === 'invalid'));
    assert.ok(france.filter(item => item.state === 'scored').length < 2);
  });
}

test('lost declarations cannot supply properties but leave emitted verdicts and sums checkable', () => {
  const run = fixture();
  const row = run.results.results[0];
  delete row.testCase.assert;
  row.gradingResult.namedScores.accuracy = 0;
  run.results.stats.successes = 3;
  const { observations, issues } = inspect(run);
  assert.ok(issues.includes('case-sum'));
  assert.ok(issues.includes('run-passed'));
  const france = observations.filter(item => item.selector.vars.country === 'France');
  assert.deepEqual(france.map(item => item.state), ['invalid', 'invalid']);
});

test('an unregistered provider does not suppress other prompt totals or its own case grade', () => {
  const run = fixture('run-two-providers');
  const row = run.results.results.find(item => item.provider.label === 'agent');
  row.provider.label = 'unlisted';
  row.score = 0;
  run.results.prompts.find(item => item.provider === 'agent-b').metrics.namedScores.accuracy = 4;
  delete run.results.prompts.find(item => item.provider === 'agent').metrics.namedScoresCount.format;
  run.results.stats.errors = 1;
  expectIssues(run, 'case-grade', 'prompt-count', 'prompt-sum', 'run-errors');
});

test('literal prototype-like metric keys bind without inheritance or trimming', () => {
  for (const key of ['__proto__', 'constructor', ' \n::warning:: ']) {
    const run = fixture();
    const prompt = run.results.prompts[0];
    prompt.provider = 'file://agent.mjs';
    function rename(map) {
      Object.defineProperty(map, key, { value: map.accuracy, enumerable: true });
      delete map.accuracy;
    }
    for (const row of run.results.results) {
      delete row.provider.label;
      row.testCase.assert[0].metric = row.gradingResult.componentResults[0].assertion.metric = key;
      rename(row.namedScores);
      rename(row.gradingResult.namedScores);
      rename(row.gradingResult.namedScoreWeights);
    }
    for (const field of ['namedScores', 'namedScoresCount', 'namedScoreWeights']) rename(prompt.metrics[field]);
    const { observations, issues } = inspect(run);
    assert.deepEqual(issues, []);
    assert.deepEqual(observations[0].selector.provider, { id: 'file://agent.mjs', label: null });
    assert.equal(observations[0].selector.assertion.metric, key);
    delete prompt.metrics.namedScores;
    expectIssues(run, 'prompt-sum');
  }
});

test('judged totals come from components even when all three verdict copies agree with each other', () => {
  const run = fixture('run-weighted');
  const { stats, prompts, results } = run.results;
  const row = results.find(item => item.testCase.vars.country === 'Kenya');
  row.gradingResult.pass = row.success = true;
  row.failureReason = 0;
  Object.assign(prompts[0].metrics, {
    testPassCount: 4, testFailCount: 0, testErrorCount: 1, assertPassCount: 12, assertFailCount: 0,
  });
  Object.assign(stats, { successes: 4, failures: 0, errors: 1 });
  expectIssues(run, 'case-verdict', 'prompt-assertions-passed', 'prompt-assertions-failed',
    'prompt-tests-passed', 'prompt-tests-failed', 'prompt-tests-errors', 'run-passed', 'run-failed', 'run-errors');
});

test('independent case and prompt summary faults never cancel', () => {
  const run = fixture('run-weighted');
  const row = run.results.results.find(item => item.testCase.vars.country === 'Kenya');
  row.score = 0.75;
  row.gradingResult.namedScores.accuracy = 0.8;
  row.gradingResult.namedScoreWeights.accuracy = 2;
  row.namedScoresCount = { accuracy: 4, format: 1 };
  const { metrics } = run.results.prompts[0];
  metrics.score = 3.75;
  metrics.namedScores.accuracy = 15 / 16;
  delete metrics.namedScoresCount.format;
  metrics.namedScoreWeights.extra = 0;
  expectIssues(run, 'case-grade', 'case-sum', 'case-weight', 'case-count',
    'prompt-grade', 'prompt-sum', 'prompt-count', 'prompt-weight');
});

test('check both case copies even when the grading result alone agrees with the prompt', () => {
  const run = fixture();
  const row = run.results.results[0];
  row.gradingResult.score = '1';
  row.namedScores.format = 0;
  row.namedScoreWeights = null;
  row.gradingResult.namedScoresCount = { accuracy: 1, format: '1' };
  expectIssues(run, 'case-grade', 'case-sum', 'case-weight', 'case-count');
});

test('producer arithmetic tolerates rounding only up to its scale-dependent boundary', () => {
  const run = fixture();
  const { metrics } = run.results.prompts[0];
  metrics.score = 4 + 64 * Number.EPSILON;
  metrics.namedScores.accuracy = 4 - 64 * Number.EPSILON;
  metrics.namedScoreWeights.accuracy = 4 + 64 * Number.EPSILON;
  expectIssues(run);
  metrics.score += 4 * Number.EPSILON;
  metrics.namedScores.accuracy -= 4 * Number.EPSILON;
  metrics.namedScoreWeights.accuracy += 4 * Number.EPSILON;
  expectIssues(run, 'prompt-grade', 'prompt-sum', 'prompt-weight');
});

test('counts reject fractional tails, strings and negative values without rounding', () => {
  const run = fixture();
  const { metrics } = run.results.prompts[0];
  metrics.namedScoresCount.accuracy = JSON.rawJSON('4.00000000000000001');
  metrics.testErrorCount = JSON.rawJSON('-1e-64');
  metrics.assertPassCount = '8';
  metrics.assertFailCount = null;
  run.results.stats.successes = JSON.rawJSON('3.9999999999999999999');
  expectIssues(run, 'prompt-count', 'prompt-tests-errors', 'prompt-assertions-passed', 'prompt-assertions-failed', 'run-passed');
});

test('Z01: real zero-weight cost is unsupported, not an arithmetic discrepancy', () => {
  const run = fixture('direction/run-cost');
  unsupported(run);
  assert.deepEqual(inspect(run).issues.filter(code => code !== 'unsupported'), []);
});

test('an omitted unit weight is not permission to default malformed weights', () => {
  for (const weight of [-1, null, '1']) {
    const run = fixture();
    const row = run.results.results[0];
    row.testCase.assert[0].weight = row.gradingResult.componentResults[0].assertion.weight = weight;
    unsupported(run);
  }
});

test('provider placeholders are exact and need error evidence, not just a failed test', () => {
  for (const alter of [
    row => { row.score = 1e-64; },
    row => { row.success = true; },
    row => { delete row.response.error; delete row.error; },
    row => { row.namedScores = { accuracy: 0 }; },
  ]) {
    const run = fixture('run-error-one');
    const row = run.results.results.find(item => item.testCase.vars.country === 'Peru');
    alter(row);
    const { observations, issues } = inspect(run);
    assert.ok(issues.length || observations.some(item => item.state === 'invalid'));
  }
});

test('a score-only component contributes its numeric score but no assertion verdict', () => {
  const run = fixture();
  for (const row of run.results.results) delete row.gradingResult.componentResults[0].pass;
  const { metrics } = run.results.prompts[0];
  metrics.assertPassCount = 4;
  const { observations, issues } = inspect(run);
  assert.deepEqual(issues, []);
  assert.equal(observations.filter(item => item.state === 'missing-verdict').length, 4);
  metrics.namedScoresCount.accuracy = 0;
  metrics.namedScores.accuracy = 0;
  expectIssues(run, 'prompt-count', 'prompt-sum');
});
