import assert from 'node:assert/strict';
import test from 'node:test';
import { validatePlan } from '../src/controls.mjs';
import { CONTROL_LIMIT, decode } from '../src/json.mjs';
import { expectDecision, numeric, numericTrials } from './support/decision-samples.mjs';
import { sample, seal } from './support/v2.mjs';

const invalid = { findings: [{ side: 'control', slot: null, code: 'invalid' }] };

function refuse({ manifest, policy }, code = 'invalid') {
  const plan = decode(Buffer.from(JSON.stringify([manifest, policy.rules])), CONTROL_LIMIT);
  assert.throws(() => validatePlan(...plan), { code });
}

function addDiagnostic(data, index = 9) {
  const slot = structuredClone(data.manifest.required[0]);
  slot.id = index.toString(16).padStart(32, '0');
  slot.caseId = `diagnostic-${index}`;
  slot.selector.vars = { probe: index };
  data.manifest.diagnostic.push(slot);
  return slot;
}

for (const [name, change] of [
  ['future manifest', manifest => { manifest.schema = 'manifest/2.1'; }],
  ['unpinned producer', manifest => { manifest.profile = 'promptfoo'; }],
  ['non-string revision', manifest => { manifest.revision = 1; }],
  ['missing diagnostics', manifest => { delete manifest.diagnostic; }],
  ['empty inventory', manifest => { manifest.required = []; }],
  ['empty trial', (_, slot) => { slot.trial = ''; }],
  ['numeric scorer version', (_, slot) => { slot.version = 1; }],
  ['array as id', (_, slot) => { slot.id = [slot.id]; }],
  ['noncanonical id', (_, slot) => { slot.id = 'A'.repeat(32); }],
  ['noncanonical digest', (_, slot) => { slot.predicateSha256 = 'A'.repeat(64); }],
  ['unknown slot key', (_, slot) => { slot.displayName = 'alias'; }],
  ['selector extension', (_, { selector }) => { selector.index = 0; }],
  ['implicit provider label', (_, { selector }) => { delete selector.provider.label; }],
  ['non-object variables', (_, { selector }) => { selector.vars = []; }],
  ['empty assertion type', (_, { selector }) => { selector.assertion.type = ''; }],
  ['metric mismatch', (_, { selector }) => { selector.assertion.metric = 'other'; }],
  ['wrong singleton discriminator', (_, { selector }) => { selector.vars.trial = 'other'; }],
]) {
  test(`plan refuses ${name}`, () => {
    const data = sample();
    change(data.manifest, data.manifest.required[0]);
    refuse(data);
  });
}

for (const [name, change] of [
  ['omitted expected output', selector => { delete selector.expectedOutput; }],
  ['extra metric key', selector => { selector.metric.scorer = 'trusted'; }],
  ['non-Boolean strict mode', selector => { selector.metric.strictMode = 'false'; }],
  ['metric mismatch', selector => { selector.metric.name = 'other'; }],
  ['quoted threshold', selector => { selector.metric.threshold = '0.5'; }],
  ['bit threshold admitting zero', selector => { selector.metric.threshold = 0; }],
  ['bit threshold rejecting one', selector => { selector.metric.threshold = JSON.rawJSON('1.00000000000000001'); }],
  ['wrong singleton suffix', selector => { selector.input += ' [trial=t2]'; }],
]) {
  test(`DeepEval plan refuses ${name}`, () => {
    const data = sample('deepeval');
    change(data.manifest.required[0].selector);
    refuse(data);
  });
}

test('a diagnostic cannot reuse a required id, tuple or selector independently', () => {
  for (const collision of ['id', 'tuple', 'selector']) {
    const data = sample();
    const required = data.manifest.required[0];
    const diagnostic = addDiagnostic(data);
    if (collision === 'id') diagnostic.id = required.id;
    if (collision === 'tuple') diagnostic.caseId = required.caseId;
    if (collision === 'selector') diagnostic.selector = required.selector;
    refuse(data);
  }
});

test('structural uniqueness ignores object order and equivalent decimals but preserves precision and array order', () => {
  const data = sample('promptfoo', 'good-again');
  addDiagnostic(data).selector.vars = { x: [0, 1], y: true };
  const other = addDiagnostic(data, 10);
  other.selector.vars = { y: true, x: [0, JSON.rawJSON('10e-1')] };
  refuse(data);
  other.selector.vars.x = [0, JSON.rawJSON('1.00000000000000001')];
  expectDecision(seal(data), 'PASS');
  other.selector.vars.x = [1, 0];
  expectDecision(seal(data), 'PASS');
});

test('both inventories count toward the 512 slot budget', () => {
  const data = sample('promptfoo', 'good-again');
  for (let index = 9; index <= 512; index++) addDiagnostic(data, index);
  expectDecision(seal(data), 'PASS');
  addDiagnostic(data, 513);
  refuse(data, 'limit');
});

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: each repeated trial needs its own matching native discriminator`, () => {
    for (const position of [0, 1]) {
      const rows = [['0.90', true], ['0.80', true]];
      const data = numericTrials(reader, 'H', { reference: rows, candidate: rows, totals: { reference: '1.7', candidate: '1.7' } });
      const { selector } = data.manifest.required[position];
      if (reader === 'promptfoo') delete selector.vars.trial;
      else selector.input = 'Kenya';
      refuse(data);
    }
  });

  test(`${reader}: exact threshold equality is required before a numeric rule may be used`, () => {
    const data = numeric(reader, 'H', ['0.90', true], ['0.90', true]);
    const { selector } = data.manifest.required[0];
    (selector.metric ?? selector.assertion).threshold = JSON.rawJSON('0.80000000000000001');
    expectDecision(seal(data), 'INVALID', invalid);
  });
}

test('rules must cover each required target once without borrowing a diagnostic or an unknown id', () => {
  for (const change of ['missing', 'duplicate', 'diagnostic', 'unknown']) {
    const data = sample();
    const diagnostic = addDiagnostic(data);
    const rules = data.policy.rules;
    if (change === 'missing') rules.pop();
    if (change === 'duplicate') rules[1] = rules[0];
    if (change === 'diagnostic') rules[1].id = diagnostic.id;
    if (change === 'unknown') rules[1].id = 'a'.repeat(32);
    expectDecision(seal(data), 'INVALID', invalid);
  }
});

test('hard and noncritical Boolean rules cannot alter bit semantics', () => {
  for (const override of [
    { class: 'other' }, { class: 'noncritical' }, { bound: { min: 0 } }, { unit: 'points' },
    { direction: 'lower' }, { range: [0, 2] }, { allowedLoss: 1 }, { predicate: { min: 1 } },
    { bound: { min: 1, max: 1 } }, { extension: null }, { allowedLoss: false },
  ]) {
    const data = sample();
    Object.assign(data.policy.rules[0], override);
    refuse(data);
  }
});

test('numeric rules enforce exact scale, direction, inclusive bounds and integral allowances', () => {
  for (const override of [
    { unit: 'bit' }, { unit: '' }, { range: [1, 0] }, { range: [0, '1'] }, { range: [0, 1, 2] },
    { range: [0, JSON.rawJSON('0.79999999999999999')] }, { bound: { min: JSON.rawJSON('-1e-64') } },
    { predicate: { min: 0.8, max: 1 } }, { bound: { max: 1 } }, { bound: null }, { direction: 'flat' },
    { allowedLoss: -1 }, { allowedLoss: '0' }, { allowedLoss: JSON.rawJSON('20000.000000000000001') },
  ]) {
    const data = numeric('deepeval', 'H', ['0.90', true], ['0.88', true]);
    Object.assign(data.policy.rules[0], override);
    refuse(data);
  }
  const exact = numeric('deepeval', 'H', ['0.90', true], ['0.88', true], { allowedLoss: JSON.rawJSON('2.0000e4') });
  expectDecision(exact, 'PASS');
});
