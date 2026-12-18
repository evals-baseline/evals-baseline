import { test } from 'node:test';
import { expectDecision } from './support/decision-samples.mjs';
import { capitalPlan, ids, sample, seal } from './support/v2.mjs';

const kenya = ids['KE.cap'];
const candidate = (code, slot = null) => ({ side: 'candidate', slot, code });
const missingKenya = [candidate('missing', kenya), candidate('missing', ids['KE.fmt'])];

for (const side of ['reference', 'candidate']) {
  const peru = ids['PE.cap'];
  const format = ids['PE.fmt'];
  const invalidCapital = { side, slot: peru, code: 'invalid' };

  function providerOutage() {
    const data = side === 'candidate' ? sample('promptfoo', 'error-one') : sample('promptfoo', 'good-again', 'error-one');
    const receipt = side === 'reference' ? data.trust.reference : data.trust.candidates[0];
    return { data, receipt };
  }

  test(`a ${side} provider outage cannot support a required scorer throw`, () => {
    const { data, receipt } = providerOutage();
    const formatGap = { side, slot: format, code: 'unscored' };
    expectDecision(data, side === 'candidate' ? 'INCOMPLETE' : 'INVALID', {
      findings: [{ side, slot: peru, code: 'unscored' }, formatGap],
    });
    receipt.errors = [peru];
    expectDecision(data, 'INVALID', { findings: [invalidCapital, formatGap] });
  });

  test(`a ${side} provider outage contradicts each claimed diagnostic scorer throw`, () => {
    const { data, receipt } = providerOutage();
    const isPeru = ({ id }) => id === peru || id === format;
    data.manifest.diagnostic = data.manifest.required.filter(isPeru);
    data.manifest.required = data.manifest.required.filter(slot => !isPeru(slot));
    data.policy.rules = data.policy.rules.filter(rule => !isPeru(rule));
    expectDecision(seal(data), 'PASS');
    receipt.errors = [peru];
    expectDecision(data, 'INVALID', { findings: [invalidCapital] });
    receipt.errors = [format, peru];
    expectDecision(data, 'INVALID', { findings: [invalidCapital, { side, slot: format, code: 'invalid' }] });
  });

  test(`a ${side} throw cannot claim an absent optional diagnostic`, () => {
    const data = sample('promptfoo', 'good');
    const diagnostic = capitalPlan('promptfoo', true).manifest.required.find(slot => slot.assertionId === 'initial');
    data.manifest.diagnostic.push(diagnostic);
    expectDecision(seal(data), 'PASS');
    const receipt = side === 'reference' ? data.trust.reference : data.trust.candidates[0];
    receipt.errors = [diagnostic.id];
    expectDecision(data, 'INVALID', { findings: [{ side, slot: diagnostic.id, code: 'invalid' }] });
  });
}

test('a DeepEval scorer error supports a protected throw but a measured zero does not', () => {
  const error = sample('deepeval', 'error-one');
  error.trust.candidates[0].errors = [ids['PE.cap']];
  expectDecision(error, 'INCOMPLETE', {
    findings: [candidate('unscored', ids['PE.cap']), candidate('unscored', ids['PE.fmt'])],
  });

  const measured = sample('deepeval', 'worse');
  measured.trust.candidates[0].errors = [kenya];
  expectDecision(measured, 'INVALID', { findings: [candidate('invalid', kenya)] });
});

test('a protected throw is not an observation for an absent required slot', () => {
  const data = sample('promptfoo', '3tests');
  data.trust.candidates[0].errors = [kenya];
  expectDecision(data, 'INVALID', { findings: [candidate('invalid', kenya), ...missingKenya] });
});

test('two plausible failed zeros cannot identify one protected throw', () => {
  const data = sample('promptfoo', 'worse');
  const row = data.candidate.results.results.find(row => row.testCase.vars.country === 'Kenya');
  const component = row.gradingResult.componentResults.find(component => component.assertion.metric === 'accuracy');
  row.testCase.assert.push(component.assertion);
  row.gradingResult.componentResults.push(component);
  row.gradingResult.namedScoreWeights.accuracy++;
  row.score = row.gradingResult.score = 1 / 3;
  const metrics = data.candidate.results.prompts[0].metrics;
  metrics.score = 3 + 1 / 3;
  metrics.namedScoreWeights.accuracy++;
  metrics.namedScoresCount.accuracy++;
  metrics.assertFailCount++;
  seal(data);
  data.trust.candidates[0].errors = [kenya];
  expectDecision(data, 'INVALID', { findings: [candidate('duplicate', kenya), candidate('invalid', kenya)] });
});

test('an unsupported export cannot establish a missing throw or missing slots', () => {
  const data = sample('promptfoo', '3tests');
  delete data.candidate.metadata;
  seal(data);
  data.trust.candidates[0].errors = [kenya];
  expectDecision(data, 'INVALID', { findings: [candidate('unsupported')] });
});

for (const change of ['extra', 'replaced']) {
  test(`C06: an ${change} unreadable property in France cannot cover Kenya`, () => {
    const data = sample('deepeval', 'drop-one');
    const france = data.candidate.testCases.find(row => row.input === 'France');
    if (change === 'extra') france.metricsData.push(null);
    else france.metricsData[0] = null;
    expectDecision(seal(data), 'INVALID', { findings: [candidate('unsupported'), ...missingKenya] });
  });
}

test('C06: a row with no case evidence could be Kenya', () => {
  const data = sample('deepeval', 'drop-one');
  data.candidate.testCases.push(null);
  expectDecision(seal(data), 'INVALID', { findings: [candidate('unsupported')] });
});
