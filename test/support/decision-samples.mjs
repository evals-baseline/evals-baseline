import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { compare } from '../../src/compare.mjs';
import { CONTROL_LIMIT, RUN_LIMIT, decode } from '../../src/json.mjs';
import { verify } from '../../src/verify.mjs';
import { ids, inputs, sample, seal } from './v2.mjs';

const trialIds = [ids['KE.cap'], ids['KE.fmt'], ids['FR.cap']];
const exits = { PASS: 0, REGRESSION: 1, INVALID: 2, INCOMPLETE: 3 };

export function expectDecision(data, status, { findings = [], gains = [], outstanding = [] } = {}) {
  const snapshots = inputs(data);
  for (const [name, snapshot] of Object.entries(snapshots)) {
    const limit = name === 'reference' || name === 'candidate' ? RUN_LIMIT : CONTROL_LIMIT;
    snapshot.value = decode(Buffer.from(JSON.stringify(data[name])), limit);
  }
  const verified = verify(snapshots, data.trust.candidates[0].treatment);
  assert.deepEqual(compare(verified), { schema: 'result/2.0', status, exit: exits[status], findings, gains, outstanding });
}

export function approve(data, id, reviewId = 'review-1') {
  data.policy.exceptions.push({ id, reviewId });
  seal(data);
  const { predicateSha256 } = data.manifest.required.find(slot => slot.id === id);
  data.trust.approvals.push({
    id, reviewId, predicateSha256,
    manifestSha256: data.trust.manifestSha256,
    referenceSha256: data.trust.reference.sha256,
  });
}

export function definitionHash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function promptfooRows(run, slots, grades, total) {
  const template = run.results.results.find(row => row.testCase.vars.country === 'Kenya');
  const { metric } = slots[0];
  run.vars = Object.keys(slots[0].selector.vars);
  run.config.tests = slots.map(({ selector }) => ({ vars: selector.vars, assert: [selector.assertion] }));
  run.results.results = grades.map(({ score, pass }, testIdx) => {
    const { vars, assertion } = slots[testIdx].selector;
    const reason = pass ? 'Assertion passed' : 'Threshold missed';
    const namedScores = { [metric]: score };
    return {
      ...template, id: `${template.id}-${testIdx}`, testIdx, vars, score, namedScores, success: pass,
      testCase: { ...template.testCase, ...run.config.tests[testIdx] },
      latencyMs: metric === 'L' ? score : template.latencyMs,
      failureReason: pass ? 0 : 1, ...(!pass && { error: reason }),
      gradingResult: {
        ...template.gradingResult, score, pass, reason: pass ? 'All assertions passed' : reason,
        namedScores, namedScoreWeights: { [metric]: 1 },
        componentResults: [{ pass, score, reason, assertion }],
      },
    };
  });
  const { stats, prompts } = run.results;
  const { metrics } = prompts[0];
  const passes = grades.filter(grade => grade.pass).length;
  const fails = grades.length - passes;
  Object.assign(metrics, {
    score: total, namedScores: { [metric]: total }, namedScoresCount: { [metric]: grades.length },
    namedScoreWeights: { [metric]: grades.length }, testPassCount: passes, testFailCount: fails,
    assertPassCount: passes, assertFailCount: fails,
    totalLatencyMs: metric === 'L' ? total : template.latencyMs * grades.length,
  });
  Object.assign(stats, { successes: passes, failures: fails });
  stats.tokenUsage.numRequests = metrics.tokenUsage.numRequests = grades.length;
}

function deepevalRows(run, slots, grades) {
  const template = run.testCases.find(row => row.input === 'Kenya');
  run.testCases = grades.map(({ score, pass }, order) => {
    const { input, metric } = slots[order].selector;
    return {
      ...template, input, order, name: `test_case_${order}`, success: pass,
      metricsData: [{ ...metric, score, success: pass, flaky: false }],
    };
  });
  run.testPassed = grades.filter(grade => grade.pass).length;
  run.testFailed = grades.length - run.testPassed;
  run.metricsScores = [{
    metric: slots[0].metric, scores: grades.map(grade => grade.score),
    passes: run.testPassed, fails: run.testFailed, errors: 0,
  }];
}

function numericRule(metric, overrides) {
  const defaults = metric === 'L'
    ? { unit: 'ms', direction: 'lower', range: [0, 1000], predicate: { max: 110 }, bound: { max: 120 }, allowedLoss: 10_000_000 }
    : { unit: 'ratio', direction: 'higher', range: [0, 1], predicate: { min: JSON.rawJSON('0.80') }, bound: { min: JSON.rawJSON('0.60') }, allowedLoss: 20_000 };
  return { class: 'noncritical', ...defaults, ...overrides };
}

function numericSelector(reader, base, metric, threshold, trial) {
  if (reader === 'promptfoo') {
    const vars = trial ? { ...base.vars, trial } : base.vars;
    return { provider: base.provider, vars, assertion: { type: metric === 'L' ? 'latency' : 'javascript', metric, threshold } };
  }
  return {
    input: trial ? `${base.input} [trial=${trial}]` : base.input,
    expectedOutput: base.expectedOutput, metric: { name: metric, threshold, strictMode: false },
  };
}

export function numericTrials(reader, metric, { reference, candidate, totals }, overrides = {}) {
  const data = sample(reader, 'good-again');
  const base = data.manifest.required.find(slot => slot.id === trialIds[0]);
  const rule = numericRule(metric, overrides);
  const threshold = rule.predicate.min ?? rule.predicate.max;
  const predicateSha256 = definitionHash([metric, rule.direction, rule.predicate]);
  const slots = reference.map((_, index) => {
    const trial = `t${index + 1}`;
    return {
      ...base, id: trialIds[index], metric, trial, predicateSha256,
      scorer: `scorer-${metric}`, assertionId: `threshold-${metric}`,
      selector: numericSelector(reader, base.selector, metric, threshold, reference.length > 1 ? trial : null),
    };
  });
  data.manifest.required = slots;
  data.policy.rules = slots.map(({ id }) => ({ id, ...rule }));
  for (const [side, rows] of Object.entries({ reference, candidate })) {
    const grades = rows.map(([token, pass]) => ({ score: JSON.rawJSON(token), pass }));
    if (reader === 'promptfoo') {
      const total = totals ? JSON.rawJSON(totals[side]) : grades[0].score;
      promptfooRows(data[side], slots, grades, total);
    } else {
      deepevalRows(data[side], slots, grades);
    }
  }
  return seal(data);
}

export function numeric(reader, metric, reference, candidate, overrides) {
  return numericTrials(reader, metric, { reference: [reference], candidate: [candidate] }, overrides);
}
