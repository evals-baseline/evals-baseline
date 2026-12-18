import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionOutput } from '../../build/entries/action-lib.mjs';

const pass = { schema: 'result/2.0', status: 'PASS', exit: 0, findings: [], gains: [], outstanding: [] };
const id = n => n.toString(16).padStart(32, '0');
const missing = { side: 'candidate', slot: null, code: 'missing' };
const incomplete = { ...pass, status: 'INCOMPLETE', exit: 3, findings: [missing] };

test('only a complete validated decision can become workflow commands and outputs', () => {
  for (const value of [
    null, undefined, 'PASS', { ...pass, schema: 'result/1.0' }, { ...pass, status: 'PASS\n::error::private' },
    { ...pass, raw: 'internal label' }, { ...pass, exit: '0' }, { ...pass, findings: [missing] },
    { ...pass, outstanding: undefined }, { ...pass, gains: {} }, { ...pass, gains: ['invalid\nstatus=PASS'] },
    { ...pass, gains: [id(2), id(1)] }, { ...pass, outstanding: [id(1), id(1)] },
    { ...incomplete, findings: [] }, { ...incomplete, findings: [missing, missing] },
    { ...incomplete, findings: [{ ...missing, code: 'missing\n::warning::private' }] },
    { ...incomplete, findings: [{ ...missing, detail: 'private' }] },
    { ...incomplete, findings: [{ ...missing, side: 'control' }] },
    { ...incomplete, findings: [{ ...missing, slot: id(1) }, missing] },
    { ...pass, gains: Array.from({ length: 512 }, (_, i) => id(i)), outstanding: [id(512)] },
  ]) {
    assert.equal(actionOutput(value, value?.exit), null);
  }
  assert.equal(actionOutput(pass, 1), null);
  assert.equal(actionOutput(incomplete, 0), null);
  assert.equal(actionOutput(pass, undefined), null);
});

test('a legal tuple vocabulary and slot budget do not bypass the compact byte cap', () => {
  function defects(count) {
    const findings = [];
    for (const side of ['candidate', 'reference']) {
      for (let i = 0; i < count; i++) {
        for (const code of ['definition-mismatch', 'provenance', 'revision-mismatch', 'scorer-mismatch']) {
          findings.push({ side, slot: id(i), code });
        }
      }
    }
    return { ...pass, status: 'INVALID', exit: 2, findings };
  }
  const smaller = defects(256);
  const oversized = defects(512);
  assert.ok(Buffer.byteLength(JSON.stringify(smaller)) < 262_144);
  assert.ok(Buffer.byteLength(JSON.stringify(oversized)) > 262_144);
  assert.equal(actionOutput(smaller, 2).exit, 2);
  assert.equal(actionOutput(oversized, 2), null);
});

test('a valid outstanding approval and a gain stay in the success output but not the annotations', () => {
  const result = { ...pass, gains: [id(1)], outstanding: [id(2)] };
  assert.deepEqual(actionOutput(result, 0), {
    stdout: '',
    output: `status=PASS\nexit-code=0\nresult=${JSON.stringify(result)}\n`,
    exit: 0,
  });
});

test('a missing candidate result uses a dash for its null slot and preserves exit 3', () => {
  assert.deepEqual(actionOutput(incomplete, 3), {
    stdout: '::error::candidate - missing\n',
    output: `status=INCOMPLETE\nexit-code=3\nresult=${JSON.stringify(incomplete)}\n`,
    exit: 3,
  });
});
