import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { test } from 'node:test';
import { runCli } from './support/cli-process.mjs';
import { numericTrials } from './support/decision-samples.mjs';
import { ids, sample, seal, workspace } from './support/v2.mjs';

const candidate = (code, slot = null) => ({ side: 'candidate', slot, code });
const total = 1.000000000000004;
const cap = ids['FR.cap'];
const fmt = ids['FR.fmt'];

async function check(t, data, findings) {
  const cwd = workspace(seal(data));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const status = findings.length ? 'INVALID' : 'PASS';
  const exit = findings.length ? 2 : 0;
  const result = { schema: 'result/2.0', status, exit, findings, gains: [], outstanding: [] };
  const argv = ['check', 'candidate.json', '--treatment', 'good-again', '--json'];
  assert.deepEqual(await runCli(cwd, argv), { exit, stdout: `${JSON.stringify(result)}\n`, stderr: '' });
}

function measurements({ scores, weights, grade, sum, weight, range = [0, 1] }) {
  const grades = scores.map(score => [score, true]);
  const data = numericTrials('promptfoo', 'accuracy', {
    reference: grades, candidate: grades, totals: { reference: String(grade), candidate: String(grade) },
  }, { range, predicate: { min: range[0] }, bound: { min: range[0] }, allowedLoss: 0 });
  for (const [i, slot] of data.manifest.required.entries()) {
    slot.id = (i + 1).toString(16).padStart(32, '0');
    data.policy.rules[i].id = slot.id;
    if (weights) slot.selector.assertion.weight = weights[i];
  }
  for (const run of [data.reference, data.candidate]) {
    if (weights) {
      for (const row of run.results.results) {
        const { assertion } = data.manifest.required[row.testIdx].selector;
        run.config.tests[row.testIdx].assert = [{ ...assertion }];
        row.testCase.assert = [{ ...assertion }];
        row.gradingResult.componentResults[0].assertion = { ...assertion };
        row.gradingResult.namedScoreWeights.accuracy = assertion.weight;
      }
    }
    const { metrics } = run.results.prompts[0];
    metrics.namedScores.accuracy = sum;
    metrics.namedScoreWeights.accuracy = weight;
  }
  return data;
}

function trials(weighted) {
  return measurements({
    scores: Array.from({ length: 41 }, (_, i) => weighted || i === 40 ? '1' : '1e-16'),
    weights: weighted ? [...Array(40).fill(1e-16), 1] : undefined,
    grade: weighted ? 41 : total, sum: total, weight: weighted ? total : 41,
  });
}

for (const weighted of [false, true]) {
  const terms = weighted ? 'weights' : 'scores';
  const contradictions = weighted
    ? [candidate('prompt-sum'), candidate('prompt-weight')]
    : [candidate('prompt-grade'), candidate('prompt-sum')];
  for (const largestFirst of [false, true]) {
    const order = largestFirst ? 'largest first' : 'largest last';
    for (const [variant, declared, findings] of [
      ['exact', total, []],
      ['missing all forty small contributions', 1, contradictions],
    ]) {
      test(`Promptfoo: ${terms}, ${order}, ${variant}`, async t => {
        const data = trials(weighted);
        const { results, prompts } = data.candidate.results;
        if (largestFirst) results.reverse();
        const { metrics } = prompts[0];
        metrics.namedScores.accuracy = declared;
        if (weighted) metrics.namedScoreWeights.accuracy = declared;
        else metrics.score = declared;
        await check(t, data, findings);
      });
    }
  }
}

for (const offset of [16, 17]) {
  test(`Promptfoo: prompt grade ${offset} eps above the 41-row sum`, async t => {
    const data = trials(false);
    data.candidate.results.prompts[0].metrics.score = total + offset * Number.EPSILON;
    await check(t, data, offset === 16 ? [] : [candidate('prompt-grade')]);
  });
}

function oneCase(terms) {
  const data = measurements(terms);
  const assertions = data.manifest.required.map((slot, index) => {
    slot.assertionId = `property-${index}`;
    slot.trial = 't1';
    slot.selector.vars = { country: 'Kenya' };
    slot.selector.assertion = { ...slot.selector.assertion, value: `score-${index}` };
    return slot.selector.assertion;
  });
  for (const run of [data.reference, data.candidate]) {
    const { results, prompts, stats } = run.results;
    const row = results[0];
    const grade = row.gradingResult;
    run.vars = ['country'];
    row.vars = row.testCase.vars = { country: 'Kenya' };
    row.testCase.assert = assertions;
    run.config.tests = [row.testCase];
    grade.componentResults = results.map((entry, i) => ({
      ...entry.gradingResult.componentResults[0], assertion: assertions[i],
    }));
    row.score = grade.score = terms.grade;
    row.namedScores = grade.namedScores = { accuracy: terms.grade };
    grade.namedScoreWeights.accuracy = terms.weight;
    run.results.results = [row];
    const { metrics } = prompts[0];
    metrics.testPassCount = stats.successes = 1;
    metrics.tokenUsage.numRequests = stats.tokenUsage.numRequests = 1;
    metrics.totalLatencyMs = row.latencyMs;
  }
  return data;
}

const signed = {
  scores: ['1e64', '-1e64', '1'], weights: [2, 2, 1],
  range: [-1e64, 1e64], sum: 1, weight: 5,
};

test('Promptfoo: a small grade survives cancellation across signed rows', async t => {
  const data = measurements({ ...signed, grade: 1 });
  data.candidate.results.results.reverse();
  await check(t, data, []);
});

test('Promptfoo: weighted case and named means retain a signed residual', async t => {
  const data = oneCase({ ...signed, grade: 0.2 });
  data.candidate.results.results[0].gradingResult.componentResults.reverse();
  await check(t, data, []);
});

test('Promptfoo: raw decimal operands cancel before conversion to native summaries', async t => {
  const data = measurements({
    scores: ['1.00000000000000001e17', '-1e17'], range: [-1e18, 1e18], grade: 1, sum: 1, weight: 2,
  });
  await check(t, data, []);
});

for (const declared of [total, 1]) {
  test(`Promptfoo: 41 components with declared case weight ${declared}`, async t => {
    const data = oneCase({
      scores: [...Array(40).fill('0'), '1'], weights: [...Array(40).fill(1e-16), 1],
      grade: 1 / total, sum: 1, weight: total,
    });
    const row = data.candidate.results.results[0];
    row.gradingResult.componentResults.reverse();
    row.gradingResult.namedScoreWeights.accuracy = declared;
    await check(t, data, declared === total ? [] : [candidate('case-weight')]);
  });
}

function france(run) {
  return run.results.results.find(row => row.testCase.vars.country === 'France');
}

function duplicateAccuracy(score, declaredTwice) {
  const data = sample('promptfoo', 'good-again');
  const run = data.candidate;
  const row = france(run);
  const grade = row.gradingResult;
  const accuracy = grade.componentResults.find(entry => entry.assertion.metric === 'accuracy');
  grade.componentResults = [accuracy, { ...accuracy, score }];
  if (declaredTwice) {
    row.testCase.assert = [accuracy.assertion, accuracy.assertion];
    run.config.tests[row.testIdx].assert = row.testCase.assert;
  }
  const mean = (1 + score) / 2;
  row.score = grade.score = mean;
  row.namedScores = grade.namedScores = { accuracy: mean };
  grade.namedScoreWeights = { accuracy: 2 };
  Object.assign(run.results.prompts[0].metrics, {
    score: 3 + mean, namedScores: { accuracy: 4 + score, format: 3 },
    namedScoresCount: { accuracy: 5, format: 3 }, namedScoreWeights: { accuracy: 5, format: 3 },
  });
  return data;
}

test('Promptfoo: independently reordering graded assertions and rows preserves a valid run', async t => {
  const data = sample('promptfoo', 'good-again');
  france(data.candidate).gradingResult.componentResults.reverse();
  data.candidate.results.results.reverse();
  await check(t, data, []);
});

test('Promptfoo: an in-range excess component is not an invalid score', async t => {
  await check(t, duplicateAccuracy(1, false), [
    candidate('duplicate', cap), candidate('invalid', cap), candidate('missing', fmt),
  ]);
});

for (const [score, defect] of [[2, 'invalid-score'], [0, 'invalid-verdict']]) {
  for (const declaredTwice of [false, true]) {
    const declarations = declaredTwice ? 'two declarations' : 'one declaration';
    for (const badFirst of [false, true]) {
      const order = badFirst ? 'first' : 'last';
      test(`Promptfoo: ${declarations}, duplicate accuracy with ${defect} ${order}`, async t => {
        const data = duplicateAccuracy(score, declaredTwice);
        if (badFirst) france(data.candidate).gradingResult.componentResults.reverse();
        const findings = [candidate('duplicate', cap)];
        if (!declaredTwice) findings.push(candidate('invalid', cap));
        findings.push(candidate(defect, cap), candidate('missing', fmt));
        await check(t, data, findings);
      });
    }
  }
}
