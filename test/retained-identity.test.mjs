import { test } from 'node:test';
import { expectDecision, numeric } from './support/decision-samples.mjs';
import { ids, seal } from './support/v2.mjs';

const unknown = {
  findings: [
    { side: 'candidate', slot: null, code: 'unexpected' },
    { side: 'candidate', slot: ids['KE.cap'], code: 'missing' },
  ],
};

test('Promptfoo cannot use a joined provider and metric display key as proof of identity', () => {
  const data = numeric('promptfoo', 'accuracy :: x', ['1', true], ['1', true]);
  expectDecision(data, 'PASS');
  data.candidate = JSON.parse(JSON.stringify(data.candidate).replaceAll('"accuracy :: x"', '"x"'));
  const { prompts, results } = data.candidate.results;
  prompts[0].provider = 'agent :: accuracy';
  results[0].provider.label = 'agent :: accuracy';
  expectDecision(seal(data), 'INVALID', unknown);
});

test('DeepEval cannot shift a separator between input and expected output to cover a reviewed property', () => {
  const data = numeric('deepeval', 'H', ['1', true], ['1', true]);
  const original = { input: 'country\u0001capital', expectedOutput: 'answer' };
  Object.assign(data.manifest.required[0].selector, original);
  Object.assign(data.reference.testCases[0], original);
  Object.assign(data.candidate.testCases[0], original);
  expectDecision(seal(data), 'PASS');
  Object.assign(data.candidate.testCases[0], { input: 'country', expectedOutput: 'capital\u0001answer' });
  expectDecision(seal(data), 'INVALID', unknown);
});

test('nested prompt variables retain their decoded own keys and exact decimals across field reordering', () => {
  const data = numeric('promptfoo', 'H', ['1', true], ['1', true]);
  const vars = {
    country: 'Kenya',
    ['__proto__']: [{ value: JSON.rawJSON('1.0000000000000000001e-7'), constructor: 'key' }],
  };
  data.manifest.required[0].selector.vars = vars;
  const reference = data.reference.results.results[0];
  reference.vars = vars;
  reference.testCase.vars = vars;
  const candidateVars = {
    ['__proto__']: [{ constructor: 'key', value: JSON.rawJSON('10000000000000000001e-26') }],
    country: 'Kenya',
  };
  const candidate = data.candidate.results.results[0];
  candidate.vars = candidateVars;
  candidate.testCase.vars = candidateVars;
  expectDecision(seal(data), 'PASS');
  candidateVars.__proto__[0].value = JSON.rawJSON('1e-7');
  expectDecision(seal(data), 'INVALID', unknown);
});

for (const reader of ['promptfoo', 'deepeval']) {
  for (const metric of ['__proto__', 'constructor', 'toString']) {
    test(`${reader}: the own metric ${metric} cannot disappear into the object prototype`, () => {
      const data = numeric(reader, metric, ['1', true], ['0.5', false]);
      expectDecision(data, 'REGRESSION', {
        findings: ['excess-loss', 'hard-breach', 'new-failure'].map(code => ({
          side: 'candidate', slot: ids['KE.cap'], code,
        })),
      });
    });
  }
}
