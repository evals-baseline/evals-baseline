import { test } from 'node:test';
import { sharedMetricSwap } from './support/decision-mixed.mjs';
import { approve, expectDecision } from './support/decision-samples.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const cap = ids['KE.cap'];
const fmt = ids['KE.fmt'];
const candidate = (code, slot = null) => ({ side: 'candidate', slot, code });
const regression = ['excess-loss', 'hard-breach', 'new-failure'].map(code => candidate(code, cap));
const surplus = [candidate('unexpected'), ...regression];

for (const reverse of [false, true]) {
  const order = reverse ? 'reversed' : 'original';

  test(`G to W under G: same-name extras retain the Kenya loss in ${order} order`, () => {
    const data = sample('promptfoo', 'weighted');
    if (reverse) {
      for (const row of data.candidate.results.results) row.gradingResult.componentResults.reverse();
    }
    expectDecision(seal(data), 'INVALID', { findings: surplus });
  });

  for (const duplicate of [false, true]) {
    test(`DeepEval: repeated same-name extras, exact duplicate=${duplicate}, ${order} order`, () => {
      const data = sample('deepeval', 'worse');
      const row = data.candidate.testCases.find(row => row.input === 'Kenya');
      const metric = row.metricsData.find(entry => entry.name === 'Accuracy');
      const group = data.candidate.metricsScores.find(group => group.metric === 'Accuracy');
      const extra = { ...metric, threshold: 0.75, score: 1, success: true };
      row.metricsData.push(extra, extra);
      group.scores.push(1, 1);
      group.passes += 2;
      if (duplicate) {
        row.metricsData.push(metric);
        group.scores.push(0);
        group.fails++;
      }
      if (reverse) row.metricsData.reverse();
      const findings = duplicate ? [candidate('unexpected'), candidate('duplicate', cap)] : surplus;
      expectDecision(seal(data), 'INVALID', { findings });
    });
  }

  for (const reader of ['promptfoo', 'deepeval']) {
    test(`${reader}: complete selectors preserve independent gains without guessing drift in ${order} order`, () => {
      const data = sharedMetricSwap(reader);
      if (reader === 'promptfoo') {
        const row = data.candidate.results.results[0];
        const components = row.gradingResult.componentResults;
        const assertion = { ...components[1].assertion, type: 'icontains' };
        components[1].assertion = assertion;
        row.testCase.assert[1] = assertion;
        if (reverse) components.reverse();
      } else {
        const metrics = data.candidate.testCases[0].metricsData;
        metrics[1].threshold = 0.9;
        if (reverse) metrics.reverse();
      }
      approve(data, cap);
      expectDecision(data, 'INVALID', { findings: [candidate('ambiguous', fmt)], gains: [cap] });
    });
  }

  test(`DeepEval: erasing a discriminator still implicates every possible property in ${order} order`, () => {
    const data = sharedMetricSwap('deepeval');
    const metrics = data.candidate.testCases[0].metricsData;
    delete metrics[1].threshold;
    if (reverse) metrics.reverse();
    approve(data, cap);
    expectDecision(data, 'INVALID', { findings: [candidate('ambiguous', cap), candidate('ambiguous', fmt)] });
  });
}
