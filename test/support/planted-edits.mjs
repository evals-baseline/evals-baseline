import { createHash } from 'node:crypto';
import { ids } from './v2.mjs';

const kenya = ids['KE.cap'];
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function restrictToCapitals(data) {
  const slots = data.manifest.required.filter(slot => slot.assertionId === 'cap');
  data.manifest.required = slots;
  data.policy.rules = data.policy.rules.filter(rule => slots.some(slot => slot.id === rule.id));
}

export function noncritical(data) {
  const rule = data.policy.rules.find(rule => rule.id === kenya);
  rule.class = 'noncritical';
  rule.bound.min = 0;
}

export function claim(data) {
  noncritical(data);
  data.policy.exceptions = [{ id: kenya, reviewId: 'review-kenya' }];
}

export function approve({ trust, policy, manifest }) {
  const { predicateSha256 } = manifest.required.find(slot => slot.id === kenya);
  trust.approvals = [{
    ...policy.exceptions[0], predicateSha256,
    referenceSha256: policy.referenceSha256, manifestSha256: policy.manifestSha256,
  }];
}

export function reverseRows(run) {
  const rows = run.testCases ?? run.results.results;
  rows.reverse();
  for (const row of rows) (row.metricsData ?? row.gradingResult.componentResults).reverse();
}

export function repeatJapan(run) {
  if (run.testCases) {
    const japan = run.testCases.find(row => row.input === 'Japan');
    const france = run.testCases.find(row => row.input === 'France');
    Object.assign(france, japan, { order: france.order, name: france.name });
  } else {
    const rows = run.results.results;
    const japan = rows.find(row => row.testCase.vars.country === 'Japan');
    const france = rows.find(row => row.testCase.vars.country === 'France');
    Object.assign(france, japan, { testIdx: france.testIdx, id: france.id });
    run.config.tests[france.testIdx] = run.config.tests[japan.testIdx];
    run.results.prompts[0].metrics.totalLatencyMs = rows.reduce((sum, row) => sum + row.latencyMs, 0);
  }
}

export function dropFrance(run) {
  if (run.testCases) {
    run.testCases = run.testCases.filter(row => row.input !== 'France');
    run.testPassed--;
    for (const metric of run.metricsScores) {
      metric.passes--;
      metric.scores.splice(metric.scores.indexOf(1), 1);
    }
    return;
  }
  const { results, prompts, stats } = run.results;
  const index = results.findIndex(row => row.testCase.vars.country === 'France');
  const [removed] = results.splice(index, 1);
  run.config.tests.splice(removed.testIdx, 1);
  for (const row of results) if (row.testIdx > removed.testIdx) row.testIdx--;
  const { metrics } = prompts[0];
  metrics.score--;
  metrics.testPassCount--;
  metrics.assertPassCount -= 2;
  metrics.totalLatencyMs -= removed.latencyMs;
  stats.successes--;
  stats.tokenUsage.numRequests = metrics.tokenUsage.numRequests = 3;
  for (const totals of [metrics.namedScores, metrics.namedScoresCount, metrics.namedScoreWeights]) {
    totals.accuracy--;
    totals.format--;
  }
}

export function corruptCount(run) {
  if (run.testCases) run.metricsScores.find(row => row.metric === 'Accuracy').passes--;
  else run.results.prompts[0].metrics.namedScoresCount.accuracy--;
}

export function corruptTwoTotals(run) {
  corruptCount(run);
  if (run.testCases) {
    const { scores } = run.metricsScores.find(row => row.metric === 'Accuracy');
    scores[scores.indexOf(1)] = 0;
  } else {
    run.results.prompts[0].metrics.namedScoreWeights.accuracy--;
  }
}

export function kenyaGrade(run) {
  if (run.testCases) {
    const row = run.testCases.find(row => row.input === 'Kenya');
    return row.metricsData.find(metric => metric.name === 'Accuracy');
  }
  const row = run.results.results.find(row => row.testCase.vars.country === 'Kenya');
  return row.gradingResult.componentResults.find(item => item.assertion.metric === 'accuracy');
}

function numericRun(run, selector, score) {
  kenyaGrade(run).score = score;
  if (run.testCases) {
    run.metricsScores.find(row => row.metric === 'Accuracy').scores = [1, 1, 1, score];
    return;
  }
  const row = run.results.results.find(row => row.testCase.vars.country === 'Kenya');
  const { assertion } = selector;
  kenyaGrade(run).assertion = assertion;
  for (const test of [row.testCase, run.config.tests[row.testIdx]]) {
    test.assert[test.assert.findIndex(item => item.metric === 'accuracy')] = assertion;
  }
  row.score = row.gradingResult.score = (1 + score) / 2;
  row.namedScores.accuracy = row.gradingResult.namedScores.accuracy = score;
  const { metrics } = run.results.prompts[0];
  metrics.score = 3 + row.score;
  metrics.namedScores.accuracy = 3 + score;
}

export function numeric(data, score) {
  const slot = data.manifest.required.find(slot => slot.id === kenya);
  if (slot.selector.assertion) slot.selector.assertion = { type: 'javascript', metric: 'accuracy', threshold: 0.5 };
  slot.scorer = 'numeric-capital';
  slot.predicateSha256 = digest(JSON.stringify({ scorer: slot.scorer, version: '1', threshold: 0.5 }));
  Object.assign(data.policy.rules.find(rule => rule.id === kenya), {
    predicate: { min: 0.5 }, unit: 'ratio', bound: { min: 0.9 }, allowedLoss: 99_999,
  });
  numericRun(data.reference, slot.selector, 1);
  numericRun(data.candidate, slot.selector, score);
}
