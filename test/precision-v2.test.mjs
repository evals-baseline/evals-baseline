import { test } from 'node:test';
import { approve, expectDecision, numeric } from './support/decision-samples.mjs';
import { ids } from './support/v2.mjs';

const slot = ids['KE.cap'];
const loss = { side: 'candidate', slot, code: 'excess-loss' };
const breach = { side: 'candidate', slot, code: 'hard-breach' };
const failure = { side: 'candidate', slot, code: 'new-failure' };
const floor = { bound: { min: JSON.rawJSON('0.89') } };
const ceiling = { bound: { max: 95 } };
const signed = {
  unit: 'offset', range: [-1, 1], predicate: { min: JSON.rawJSON('-0.5') }, bound: { min: -1 }, allowedLoss: 0,
};
const reversedLatency = {
  unit: 'ms', range: [0, 120], predicate: { min: 10 }, bound: { min: 0 }, allowedLoss: 10_000_000,
};

const trends = [
  ['N01 higher loss equals allowance', 'H', ['0.90', true], ['0.88', true], 'PASS', {}],
  ['N02 higher loss exceeds allowance by one millionth', 'H', ['0.90', true], ['0.879999', true],
    'REGRESSION', { findings: [loss] }],
  ['N03 latency increase equals allowance', 'L', ['90', true], ['100', true], 'PASS', {}],
  ['N04 latency increase exceeds allowance by one millionth', 'L', ['90', true], ['100.000001', true],
    'REGRESSION', { findings: [loss] }],
  ['N05 round the original latency at the half tie', 'L', ['90', true], ['100.0000005', true],
    'REGRESSION', { findings: [loss] }],
  ['N05 full-precision reversal hides the excess', 'H', ['30', true], ['19.9999995', true],
    'PASS', {}, reversedLatency],
  ['N05 rounding before reversal preserves the excess', 'H', ['30', true], ['19.999999', true],
    'REGRESSION', { findings: [loss] }, reversedLatency],
  ['N06 a new failure below the loss allowance', 'H', ['0.80', true], ['0.79', false],
    'REGRESSION', { findings: [failure] }],
  ['N07 a new failure below the latency allowance', 'L', ['110', true], ['111', false],
    'REGRESSION', { findings: [failure] }],
  ['N08 a raw predicate miss with identical rounded scores', 'H', ['0.80', true], ['0.7999996', false],
    'REGRESSION', { findings: [failure] }],
  ['N09 a raw latency miss with identical rounded scores', 'L', ['110', true], ['110.0000004', false],
    'REGRESSION', { findings: [failure] }],
  ['N10 exact floor is inclusive', 'H', ['0.90', true], ['0.89', true], 'PASS', {}, floor],
  ['N11 rounding must not rescue a raw floor breach', 'H', ['0.90', true], ['0.8899996', true],
    'REGRESSION', { findings: [breach] }, floor],
  ['N12 exact ceiling is inclusive', 'L', ['90', true], ['95', true], 'PASS', {}, ceiling],
  ['N13 a passing score can exceed the ceiling', 'L', ['90', true], ['96', true],
    'REGRESSION', { findings: [breach] }, ceiling],
  ['N14 rounding must not rescue a raw ceiling breach', 'L', ['90', true], ['95.0000004', true],
    'REGRESSION', { findings: [breach] }, ceiling],
  ['N17 hard predicate failure above the floor', 'H', ['0.80', true], ['0.79', false],
    'REGRESSION', { findings: [breach, failure] }, { class: 'hard' }],
  ['N18 lower latency is a gain', 'L', ['100', true], ['90', true], 'PASS', { gains: [slot] }],
  ['N19 decimal tie survives the binary rounding trap', 'L', ['55.000001', true], ['65.0000015', true],
    'REGRESSION', { findings: [loss] }],
  ['N20 fractional millionths are not a valid allowance', 'H', ['0.90', true], ['0.90', true],
    'INVALID', { findings: [{ side: 'control', slot: null, code: 'invalid' }] }, { allowedLoss: JSON.rawJSON('20000.5') }],
  ['N21 negative half tie rounds to zero without a gain', 'H', ['-0.0000005', true], ['0', true],
    'PASS', {}, signed],
  ['N22 round the operands, not their difference', 'H', ['0.9000005', true], ['0.9000004', true],
    'REGRESSION', { findings: [loss] }, { allowedLoss: 0 }],
  ['negative tie below zero rounds toward positive infinity', 'H', ['-0.0000015', true], ['-0.000001', true],
    'PASS', {}, signed],
  ['just below a negative tie is not a tie', 'H', ['-0.000001', true], ['-0.0000015000000000000001', true],
    'REGRESSION', { findings: [loss] }, signed],
  ['a decimal just below a positive tie must not round up', 'L', ['90', true], ['100.00000049999999999999', true],
    'PASS', {}],
  ['the original exponent spelling preserves a half tie', 'L', ['9e1', true], ['1000000005e-7', true],
    'REGRESSION', { findings: [loss] }],
  ['a floor stricter than the nearest binary float still binds', 'H', ['0.90', true], ['0.89', true],
    'REGRESSION', { findings: [breach] }, { bound: { min: JSON.rawJSON('0.89000000000000001') } }],
  ['a ceiling stricter than the nearest binary float still binds', 'L', ['90', true], ['95', true],
    'REGRESSION', { findings: [breach] }, { bound: { max: JSON.rawJSON('94.9999999999999999999') } }],
];

const reviewed = [
  ['N15 approved failure at the exact floor', 'H', '0.60', '0.60', false, 'PASS', { outstanding: [slot] }],
  ['N16 approved failure at the exact ceiling', 'L', '120', '120', false, 'PASS', { outstanding: [slot] }],
  ['approval cannot hide a raw floor breach', 'H', '0.60', '0.599999999999999999', false,
    'REGRESSION', { findings: [breach], outstanding: [slot] }],
  ['approval cannot hide a raw ceiling breach', 'L', '120', '120.000000000000001', false,
    'REGRESSION', { findings: [breach], outstanding: [slot] }],
  ['a predicate fix counts even with zero rounded gain', 'H', '0.7999999', '0.80', true,
    'PASS', { gains: [slot] }],
  ['a latency fix counts even with zero rounded gain', 'L', '110.0000001', '110', true,
    'PASS', { gains: [slot] }],
  ['a still-failing latency increase has zero allowance', 'L', '111', '112', false,
    'REGRESSION', { findings: [loss], outstanding: [slot] }],
];

const contradictions = [
  ['higher score below the predicate marked passing', 'H', '0.79999999999999999999', true],
  ['higher score equal to the predicate marked failing', 'H', '0.80', false],
  ['latency above the predicate marked passing', 'L', '110.000000000000000001', true],
  ['latency equal to the predicate marked failing', 'L', '110', false],
  ['predicate itself differs beyond binary precision', 'H', '0.80', true,
    { predicate: { min: JSON.rawJSON('0.800000000000000001') } }],
];

for (const reader of ['promptfoo', 'deepeval']) {
  for (const [name, metric, reference, candidate, status, expected, rule] of trends) {
    test(`${reader}: ${name}`, () => {
      expectDecision(numeric(reader, metric, reference, candidate, rule), status, expected);
    });
  }

  for (const [name, metric, before, after, pass, status, expected] of reviewed) {
    test(`${reader}: ${name}`, () => {
      const data = numeric(reader, metric, [before, false], [after, pass]);
      approve(data, slot);
      expectDecision(data, status, expected);
    });
  }

  for (const [name, metric, token, pass, rule] of contradictions) {
    for (const side of ['reference', 'candidate']) {
      test(`${reader}: reject ${side} ${name}`, () => {
        const valid = metric === 'H' ? ['0.90', true] : ['90', true];
        const invalid = [token, pass];
        const data = side === 'reference'
          ? numeric(reader, metric, invalid, valid, rule)
          : numeric(reader, metric, valid, invalid, rule);
        expectDecision(data, 'INVALID', { findings: [{ side, slot, code: 'invalid-verdict' }] });
      });
    }
  }

  for (const [token, pass] of [['1.000000000000000001', true], ['-0.000000000000000001', false]]) {
    test(`${reader}: out-of-range ${token} is not a rounded score or a performance finding`, () => {
      const data = numeric(reader, 'H', ['0.90', true], [token, pass]);
      expectDecision(data, 'INVALID', { findings: [{ side: 'candidate', slot, code: 'invalid-score' }] });
    });
  }
}
