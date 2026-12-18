import { test } from 'node:test';
import { definitionHash, expectDecision } from './support/decision-samples.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const briefIds = ['9', 'a', 'b', 'c'].map(id => id.padStart(32, '0'));
const formats = [ids['KE.fmt'], ids['FR.fmt'], ids['JP.fmt'], ids['PE.fmt']];
const briefAssertion = { type: 'regex', value: '^.{0,10}$', metric: 'extra' };
const briefMetric = { name: 'Brevity', threshold: 0.5, strictMode: false };

function briefSlots(manifest) {
  return manifest.required.filter(slot => slot.assertionId === 'cap').map((slot, index) => {
    const property = slot.selector.assertion ? { assertion: briefAssertion } : { metric: briefMetric };
    return {
      ...slot, id: briefIds[index], scorer: 'brevity', assertionId: 'brief',
      metric: property.assertion?.metric ?? property.metric.name,
      predicateSha256: definitionHash(property), selector: { ...slot.selector, ...property },
    };
  });
}

function promptBrief(run, judged) {
  for (const row of run.results.results) {
    const entries = row.gradingResult.componentResults;
    const component = entries.find(entry => entry.assertion.metric === 'extra');
    component.assertion = briefAssertion;
    if (!judged) delete component.pass;
    for (const declaration of [row.testCase, run.config.tests[row.testIdx]]) {
      const index = declaration.assert.findIndex(entry => entry.metric === 'extra');
      declaration.assert[index] = briefAssertion;
    }
  }
  if (!judged) run.results.prompts[0].metrics.assertPassCount -= 4;
}

function deepJudgedBrief(run) {
  for (const row of run.testCases) {
    const metric = row.metricsData.find(entry => entry.name === 'Brevity');
    Object.assign(metric, { success: true, threshold: 0.5 });
  }
  const summary = run.metricsScores.find(entry => entry.metric === 'Brevity');
  Object.assign(summary, { passes: 4, errors: 0, scores: [1, 1, 1, 1] });
}

function brevity(reader, role, judgedReference = false) {
  const extension = reader === 'promptfoo' ? 'extra' : 'score-only';
  const data = sample(reader, extension, role === 'required' ? extension : 'good');
  if (reader === 'promptfoo') promptBrief(data.candidate, false);
  const slots = briefSlots(data.manifest);
  if (role === 'required') {
    if (reader === 'promptfoo') promptBrief(data.reference, judgedReference);
    else if (judgedReference) deepJudgedBrief(data.reference);
    data.manifest.required.push(...slots);
    for (const { id } of slots) data.policy.rules.push({ ...data.policy.rules[0], id });
  } else if (role === 'diagnostic') {
    data.manifest.diagnostic = slots;
  }
  return seal(data);
}

function omitPeruCapital(run) {
  if (run.testCases) {
    const row = run.testCases.find(entry => entry.input === 'Peru');
    row.metricsData = row.metricsData.filter(metric => metric.name !== 'Accuracy');
    const accuracy = run.metricsScores.find(metric => metric.metric === 'Accuracy');
    accuracy.scores.pop();
    accuracy.passes--;
  } else {
    const row = run.results.results.find(entry => entry.testCase.vars.country === 'Peru');
    const grade = row.gradingResult;
    const { metrics } = run.results.prompts[0];
    grade.componentResults = grade.componentResults.filter(entry => entry.assertion.metric !== 'accuracy');
    const assertions = row.testCase.assert.filter(entry => entry.metric !== 'accuracy');
    row.testCase.assert = assertions;
    run.config.tests[row.testIdx].assert = assertions;
    delete grade.namedScores.accuracy;
    delete grade.namedScoreWeights.accuracy;
    delete row.namedScores.accuracy;
    metrics.namedScores.accuracy--;
    metrics.namedScoresCount.accuracy--;
    metrics.namedScoreWeights.accuracy--;
    metrics.assertPassCount--;
  }
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: C09 and C10 missing checks depend on the inventory, not the intersection`, () => {
    const missing = side => formats.map(slot => ({ side, slot, code: 'missing' }));
    expectDecision(sample(reader, 'nometric'), 'INCOMPLETE', { findings: missing('candidate') });
    const data = sample(reader, 'nometric', 'nometric');
    expectDecision(data, 'INVALID', { findings: [...missing('candidate'), ...missing('reference')] });
    data.manifest.required = data.manifest.required.filter(slot => slot.assertionId === 'cap');
    data.policy.rules = data.policy.rules.filter(rule => !formats.includes(rule.id));
    expectDecision(seal(data), 'PASS');
  });

  test(`${reader}: D01 present score-only diagnostics need not appear in the reference`, () => {
    expectDecision(brevity(reader, 'diagnostic'), 'PASS');
  });

  test(`${reader}: D02 required score-only evidence lacks verdicts even at score one`, () => {
    expectDecision(brevity(reader, 'required', true), 'INCOMPLETE', {
      findings: briefIds.map(slot => ({ side: 'candidate', slot, code: 'missing-verdict' })),
    });
  });

  test(`${reader}: D03 the same verdict gaps on both sides invalidate the reference`, () => {
    expectDecision(brevity(reader, 'required'), 'INVALID', {
      findings: ['candidate', 'reference'].flatMap(side => briefIds.map(slot => ({ side, slot, code: 'missing-verdict' }))),
    });
  });

  test(`${reader}: D04 undeclared score-only checks are unexpected`, () => {
    expectDecision(brevity(reader, 'undeclared'), 'INVALID', {
      findings: [{ side: 'candidate', slot: null, code: 'unexpected' }],
    });
  });

  test(`${reader}: D05 four diagnostics cannot fill a required gap`, () => {
    const data = brevity(reader, 'diagnostic');
    omitPeruCapital(data.candidate);
    expectDecision(seal(data), 'INCOMPLETE', {
      findings: [{ side: 'candidate', slot: ids['PE.cap'], code: 'missing' }],
    });
  });
}

test('DeepEval: a duplicated diagnostic and a missing required check survive together', () => {
  const data = brevity('deepeval', 'diagnostic');
  omitPeruCapital(data.candidate);
  const row = data.candidate.testCases.find(entry => entry.input === 'Peru');
  row.metricsData.push(row.metricsData.find(metric => metric.name === 'Brevity'));
  data.candidate.metricsScores.find(metric => metric.metric === 'Brevity').errors++;
  expectDecision(seal(data), 'INVALID', { findings: [
    { side: 'candidate', slot: ids['PE.cap'], code: 'missing' },
    { side: 'candidate', slot: briefIds[3], code: 'duplicate' },
  ] });
});

test('DeepEval: two possible thresholds prevent attributing a missing verdict by elimination', () => {
  const data = brevity('deepeval', 'diagnostic');
  const slot = data.manifest.diagnostic[0];
  const metric = { ...briefMetric, threshold: 0.75 };
  const second = 'd'.padStart(32, '0');
  data.manifest.diagnostic.push({
    ...slot, id: second, assertionId: 'shorter', scorer: 'shorter', predicateSha256: definitionHash(metric),
    selector: { ...slot.selector, metric },
  });
  const kenya = data.candidate.testCases.find(entry => entry.input === 'Kenya');
  kenya.metricsData.push({ ...metric, score: 1, success: true, flaky: false });
  const brief = data.candidate.metricsScores.find(entry => entry.metric === 'Brevity');
  Object.assign(brief, { scores: [1], passes: 1 });
  expectDecision(seal(data), 'INVALID', {
    findings: [slot.id, second].map(id => ({ side: 'candidate', slot: id, code: 'ambiguous' })),
  });
});
