import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ACTION_PAGE, real } from './doc-fixtures.mjs';
import { runNode, scratchDirectory } from './support.mjs';
import { fencesOf } from './transcript-steps.mjs';

const workflow = [...fencesOf(real.documents[ACTION_PAGE])].find(block => block.language === 'yaml');
const script = workflow.lines.join('\n').match(/^          node <<'NODE'\n([\s\S]+?)\n          NODE$/m)?.[1];
const pass = { schema: 'result/2.0', status: 'PASS', exit: 0, findings: [], gains: [], outstanding: [] };
const payload = changes => JSON.stringify({ ...pass, ...changes });
const ids = Array.from({ length: 513 }, (_, i) => i.toString(16).padStart(32, '0'));
const [first, second] = ids;

function verify(t, changes) {
  assert.ok(script, 'the workflow needs an executable verification step');
  const cwd = scratchDirectory(t, 'verify-pass');
  const output = join(cwd, 'output');
  writeFileSync(output, '');
  const env = {
    GITHUB_OUTPUT: output, OUTCOME: 'success', CONCLUSION: 'success', STATUS: 'PASS', CODE: '0', RESULT: payload(), ...changes,
  };
  const { code, stdout, stderr } = runNode(['-e', script], { cwd, env });
  return { code, stdout, stderr, marker: readFileSync(output, 'utf8') };
}

const accepted = { code: 0, stdout: '', stderr: '', marker: 'verified=1\n' };
const denied = { code: 1, stdout: '', stderr: 'No verified PASS\n', marker: '' };

for (const [name, changes] of [
  ['clean', {}],
  ['gain', { gains: [second] }],
  ['outstanding exception', { outstanding: [first] }],
  ['improved but still outstanding', { gains: [first, second], outstanding: [second] }],
  ['512 distinct IDs in both lists', { gains: ids.slice(1), outstanding: ids.slice(1) }],
]) {
  test(`the documented gate marks a verified PASS: ${name}`, t => {
    const RESULT = payload(changes);
    assert.ok(Buffer.byteLength(RESULT) < 36 * 1024);
    assert.deepEqual(verify(t, { RESULT }), accepted);
  });
}

for (const field of ['OUTCOME', 'CONCLUSION']) {
  for (const value of ['', 'skipped', 'cancelled', 'failure']) {
    test(`${field}=${value} denies even a plausible PASS with the other step state successful`, t => {
      assert.deepEqual(verify(t, { [field]: value }), denied);
    });
  }
}

for (const [name, changes] of [
  ['missing status', { STATUS: '' }],
  ['case-folded status', { STATUS: 'pass' }],
  ['non-pass status', { STATUS: 'INVALID' }],
  ['missing exit', { CODE: '' }],
  ['padded exit', { CODE: '00' }],
  ['nonzero exit', { CODE: '1' }],
  ['missing result', { RESULT: '' }],
  ['failed comparison without exporting the failure payload', { OUTCOME: 'failure', CONCLUSION: 'failure', STATUS: 'INVALID', CODE: '2', RESULT: '' }],
]) {
  test(`the documented gate denies ${name}`, t => {
    assert.deepEqual(verify(t, changes), denied);
  });
}

for (const [name, RESULT] of [
  ['malformed input containing a workflow command', '{\n::error::unsafe'],
  ['null', 'null'],
  ['wrong schema', payload({ schema: 'result/1.0' })],
  ['non-pass in the result', payload({ status: 'REGRESSION' })],
  ['nonzero exit in the result', payload({ exit: 1 })],
  ['string exit', payload({ exit: '0' })],
  ['negative zero', payload().replace('"exit":0', '"exit":-0')],
  ['blocker', payload({ findings: [{ side: 'candidate', slot: first, code: 'hard-breach' }] })],
  ['missing findings', payload({ findings: undefined })],
  ['missing gains', payload({ gains: undefined })],
  ['missing outstanding', payload({ outstanding: undefined })],
  ['extra key', payload({ extra: false })],
  ['duplicate key', payload().replace('{', '{"status":"INVALID",')],
  ['noncanonical order', JSON.stringify({ status: 'PASS', ...pass })],
  ['trailing whitespace', `${payload()} `],
  ['non-array gains', payload({ gains: {} })],
  ['non-array outstanding', payload({ outstanding: first })],
  ['string-coercible ID', payload({ gains: [[first]] })],
  ['uppercase ID', payload({ outstanding: ['A'.repeat(32)] })],
  ['nonhex ID', payload({ gains: ['g'.repeat(32)] })],
  ['short ID', payload({ gains: [first.slice(1)] })],
  ['long ID', payload({ outstanding: [first + '0'] })],
  ['repeated gain', payload({ gains: [first, first] })],
  ['repeated outstanding ID', payload({ outstanding: [second, second] })],
  ['unsorted gains', payload({ gains: [second, first] })],
  ['unsorted outstanding IDs', payload({ outstanding: [second, first] })],
  ['513 distinct IDs across otherwise legal arrays', payload({ gains: ids.slice(1), outstanding: [first] })],
]) {
  test(`the documented gate rejects ${name} without publishing a marker or leaking the input`, t => {
    assert.deepEqual(verify(t, { RESULT }), denied);
  });
}
