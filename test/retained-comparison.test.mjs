import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare } from '../src/compare.mjs';
import { millionths } from '../src/decimal.mjs';
import { CONTROL_LIMIT, decode } from '../src/json.mjs';
import { verify } from '../src/verify.mjs';
import { expectDecision, numeric, numericTrials } from './support/decision-samples.mjs';
import { ids, inputs, sample, seal } from './support/v2.mjs';

const slots = [ids['KE.cap'], ids['KE.fmt'], ids['FR.cap']];
const loss = ['excess-loss', 'hard-breach', 'new-failure'];
const finding = (slot, code) => ({ side: 'candidate', slot, code });

function freeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

test('the seventh fractional digit breaks ties toward positive infinity at every magnitude', () => {
  for (const units of [0n, 1n, 999_999n, 4_000_000_000_000_000n, 2n ** 53n, 10n ** 55n]) {
    for (let digit = 0n; digit <= 9n; digit++) {
      const coefficient = units * 10n + digit;
      const positive = decode(Buffer.from(`${coefficient}e-7`), CONTROL_LIMIT);
      const negative = decode(Buffer.from(`-${coefficient}e-7`), CONTROL_LIMIT);
      assert.equal(millionths(positive), digit >= 5n ? units + 1n : units, positive.raw);
      assert.equal(millionths(negative), digit > 5n ? -units - 1n : -units, negative.raw);
    }
  }
});

const grades = [
  { eighths: 7, pass: true, codes: [] },
  { eighths: 6, pass: false, codes: ['excess-loss', 'new-failure'] },
  { eighths: 4, pass: false, codes: loss },
  { eighths: 8, pass: true, codes: [] },
];

function trialComparison(reader, trials) {
  const sum = trials.reduce((total, grade) => total + grade.eighths, 0);
  const data = numericTrials(reader, 'H', {
    reference: trials.map(() => ['0.875', true]),
    candidate: trials.map(({ eighths, pass }) => [String(eighths / 8), pass]),
    totals: { reference: '2.625', candidate: String(sum / 8) },
  });
  data.manifest.required.reverse();
  if (reader === 'promptfoo') data.candidate.results.results.reverse();
  else data.candidate.testCases.reverse();
  seal(data);
  data.trust.candidates[0].scorers.reverse();
  return data;
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: all 64 three-trial mixes keep independent gains, losses and failures in reviewed order`, () => {
    for (const first of grades) for (const second of grades) for (const third of grades) {
      const trials = [first, second, third];
      const findings = trials.flatMap(({ codes }, i) => codes.map(code => finding(slots[i], code)));
      const gains = slots.filter((_, i) => trials[i].eighths > 7);
      expectDecision(trialComparison(reader, trials), findings.length ? 'REGRESSION' : 'PASS', { findings, gains });
    }
  });

  test(`${reader}: verifying and comparing frozen snapshots twice neither edits inputs nor consumes observations`, () => {
    const data = sample(reader);
    data.manifest.required.reverse();
    const snapshots = freeze(inputs(seal(data)));
    const reviewed = verify(snapshots, 'worse');
    const expected = {
      schema: 'result/2.0', status: 'REGRESSION', exit: 1,
      findings: loss.map(code => finding(slots[0], code)), gains: [], outstanding: [],
    };
    assert.deepEqual(compare(reviewed), expected);
    assert.deepEqual(compare(reviewed), expected);
    assert.deepEqual(snapshots, inputs(data));
  });

  test(`${reader}: large scores still differ by a millionth without a global magnitude cutoff`, () => {
    const plan = { unit: 'points', range: [0, 20_000_000_000], predicate: { min: 0 }, bound: { min: 0 }, allowedLoss: 0 };
    const data = numeric(reader, 'H', ['10000000000.000001', true], ['10000000000', true], plan);
    expectDecision(data, 'REGRESSION', { findings: [finding(slots[0], 'excess-loss')] });
  });

  test(`${reader}: opposite-signed grades compare an exact integer allowance larger than Number.MAX_SAFE_INTEGER`, () => {
    const plan = {
      unit: 'points', range: [-20_000_000_000, 20_000_000_000], predicate: { min: -20_000_000_000 },
      bound: { min: -20_000_000_000 }, allowedLoss: JSON.rawJSON('20000000000000001'),
    };
    const drop = token => numeric(reader, 'H', ['10000000000', true], [token, true], plan);
    expectDecision(drop('-10000000000.000001'), 'PASS');
    expectDecision(drop('-10000000000.000002'), 'REGRESSION', { findings: [finding(slots[0], 'excess-loss')] });
  });
}
