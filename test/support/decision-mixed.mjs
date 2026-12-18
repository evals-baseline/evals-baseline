import { definitionHash } from './decision-samples.mjs';
import { ids, sample, seal } from './v2.mjs';

export function noncritical(rule) {
  rule.class = 'noncritical';
  rule.bound = { min: 0 };
}

export function errorAndRegression(reader) {
  const data = sample(reader, 'error-one');
  const failed = sample(reader, 'worse').candidate;
  data.trust.candidates[0].treatment = 'wrong-capital-and-error';
  const run = data.candidate;
  if (reader === 'promptfoo') {
    const kenya = row => row.testCase.vars.country === 'Kenya';
    const { results, prompts, stats } = run.results;
    results[results.findIndex(kenya)] = failed.results.results.find(kenya);
    run.config.providers[0].config.answers = { Kenya: 'Mombasa' };
    Object.assign(prompts[0].metrics, {
      score: 2.5, testPassCount: 2, testFailCount: 1, assertPassCount: 5, assertFailCount: 1,
      namedScores: { accuracy: 2, format: 3 },
      totalLatencyMs: results.reduce((sum, row) => sum + row.latencyMs, 0),
    });
    Object.assign(stats, { successes: 2, failures: 1 });
  } else {
    const kenya = row => row.input === 'Kenya';
    run.testCases[run.testCases.findIndex(kenya)] = failed.testCases.find(kenya);
    const accuracy = run.metricsScores.find(row => row.metric === 'Accuracy');
    Object.assign(accuracy, { passes: 2, fails: 1, scores: [1, 1, 0] });
    Object.assign(run, { testPassed: 2, testFailed: 2 });
  }
  return seal(data);
}

function promptfooSwap(run, slots, output, scores) {
  const { results, prompts, stats } = run.results;
  const row = results.find(item => item.testCase.vars.country === 'Kenya');
  const assertions = slots.map(slot => slot.selector.assertion);
  const components = assertions.map((assertion, index) => ({
    assertion, score: scores[index], pass: scores[index] === 1,
    reason: scores[index] === 1 ? 'Assertion passed' : 'Assertion failed',
  }));
  run.config.tests = [{ vars: row.testCase.vars, assert: assertions }];
  run.config.providers[0].config = { answers: { Kenya: output } };
  row.testCase.assert = assertions;
  row.response.output = output;
  Object.assign(row, {
    testIdx: 0, score: 0.5, success: false, namedScores: { accuracy: 0.5 }, failureReason: 1, error: 'Assertion failed',
  });
  Object.assign(row.gradingResult, {
    pass: false, score: 0.5, reason: 'Assertion failed', componentResults: components,
    namedScores: { accuracy: 0.5 }, namedScoreWeights: { accuracy: 2 },
  });
  run.results.results = [row];
  const { metrics } = prompts[0];
  Object.assign(metrics, {
    score: 0.5, testPassCount: 0, testFailCount: 1, assertPassCount: 1, assertFailCount: 1,
    totalLatencyMs: row.latencyMs, namedScores: { accuracy: 1 }, namedScoresCount: { accuracy: 2 },
    namedScoreWeights: { accuracy: 2 },
  });
  Object.assign(stats, { successes: 0, failures: 1 });
  stats.tokenUsage.numRequests = metrics.tokenUsage.numRequests = 1;
}

function deepevalSwap(run, slots, output, scores) {
  const row = run.testCases.find(item => item.input === 'Kenya');
  const metricsData = slots.map(({ selector }, index) => ({
    ...selector.metric, score: scores[index], success: scores[index] === 1, flaky: false,
  }));
  run.testCases = [{ ...row, order: 0, name: 'test_case_0', actualOutput: output, success: false, metricsData }];
  run.metricsScores = [{ metric: 'Accuracy', scores, passes: 1, fails: 1, errors: 0 }];
  Object.assign(run, { testPassed: 0, testFailed: 1 });
}

export function sharedMetricSwap(reader) {
  const data = sample(reader, 'good-again', 'worse');
  const slots = [ids['KE.cap'], ids['KE.fmt']].map(id => data.manifest.required.find(slot => slot.id === id));
  const [capital, format] = slots;
  format.metric = capital.metric;
  if (reader === 'promptfoo') {
    format.selector.assertion.metric = 'accuracy';
  } else {
    Object.assign(format.selector.metric, { name: 'Accuracy', threshold: 0.75 });
  }
  format.predicateSha256 = definitionHash({
    scorer: format.scorer, version: format.version, predicate: format.selector.assertion ?? format.selector.metric,
  });
  data.manifest.required = slots;
  data.policy.rules = data.policy.rules.filter(rule => rule.id === capital.id || rule.id === format.id);
  data.policy.rules.forEach(noncritical);
  const project = reader === 'promptfoo' ? promptfooSwap : deepevalSwap;
  project(data.reference, slots, 'Mombasa', [0, 1]);
  project(data.candidate, slots, 'Nairobi!', [1, 0]);
  data.trust.candidates[0].treatment = 'shared-metric-swap';
  return seal(data);
}
