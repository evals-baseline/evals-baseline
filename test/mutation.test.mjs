import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { after, test } from 'node:test';
import { command } from '../src/command.mjs';
import { applyEdits, loadMutant, makeScratch } from './support/mutate.mjs';
import { mutations } from './support/mutations.mjs';
import { plant } from './support/planted.mjs';
import { namesForbiddenInPureModules, readSource } from './support/source.mjs';
import { expectCheck, inWorkspace } from './support/specimen-run.mjs';
import { specimens } from './support/specimen-table.mjs';

const scratch = makeScratch();
after(() => rmSync(scratch, { recursive: true, force: true }));
const byId = new Map(specimens.map(row => [row.id, row]));

function exercise(reader, mutation, mutant) {
  const { id, argv, expected } = byId.get(`${reader}/${mutation.input}`);
  const wrong = mutation.severity
    ? { ...expected, ...mutation.severity }
    : byId.get(`${reader}/${mutation.wrong}`).expected;
  assert.notDeepEqual(wrong, expected, id);
  const { files } = plant(reader, mutation.input);
  inWorkspace(files, () => {
    expectCheck(command, argv, expected);
    expectCheck(mutant, argv, wrong);
  });
}

test('the mutation matrix covers both readers, control binding, parsing, matching, comparison and status', () => {
  assert.equal(new Set(mutations.map(row => row.id)).size, mutations.length);
  for (const module of ['json', 'controls', 'verify', 'promptfoo', 'deepeval', 'match', 'compare', 'result']) {
    assert.ok(mutations.some(row => row.module === module), module);
  }
});

for (const mutation of mutations) {
  test(`${mutation.id}: only the specified change in behavior counts`, async () => {
    const mutant = await loadMutant(scratch, mutation);
    for (const reader of mutation.readers ?? ['promptfoo', 'deepeval']) exercise(reader, mutation, mutant);
  });
}

test('record must pin the reference separately from the reviewed manifest, with no exception for a failed reference', async () => {
  const mutated = await loadMutant(scratch, {
    id: 'repeat-manifest-hash', module: 'record',
    edits: [['sha256(referenceBytes)', 'sha256(manifestBytes)']],
  });
  for (const reader of ['promptfoo', 'deepeval']) {
    const { files, parents } = plant(reader, 'hard-reference');
    const { rules, manifestSha256 } = JSON.parse(files['policy.json']);
    files['rules.json'] = JSON.stringify(rules);
    assert.notEqual(manifestSha256, parents.reference.sha256);
    for (const [run, referenceSha256] of [[command, parents.reference.sha256], [mutated, manifestSha256]]) {
      const proposal = {
        schema: 'policy/2.0', manifestSha256, referenceSha256, referenceTreatment: 'proposed', rules, exceptions: [],
      };
      inWorkspace(files, () => {
        assert.deepEqual(run(['record', parents.reference.file, '--treatment', 'proposed']), {
          stdout: 'PROPOSED\n', stderr: '', exit: 0,
        });
      }, { 'policy.proposed.json': `${JSON.stringify(proposal)}\n` });
    }
  }
});

test('planting a clock read in the actual comparison module trips the pure-module guard', () => {
  const source = readSource('compare');
  const snippet = 'export function compare(';
  const changed = applyEdits(source, [[snippet, `Date.now();\n${snippet}`]], 'clock');
  assert.deepEqual(namesForbiddenInPureModules(source), []);
  assert.deepEqual(namesForbiddenInPureModules(changed), ['\\bDate\\b']);
});

test('a missing, repeated, unchanged or canceled edit is not a mutation', () => {
  assert.throws(() => applyEdits('a', [['b', 'c']], 'absent'), /occurs 0 times/);
  assert.throws(() => applyEdits('aa', [['a', 'b']], 'twice'), /occurs 2 times/);
  assert.throws(() => applyEdits('a', [['a', 'a']], 'noop'), /unchanged/);
  assert.throws(() => applyEdits('a', [['a', 'b'], ['b', 'a']], 'canceled'), /unchanged/);
});

test('syntax errors and behavior-preserving edits are not kills', async () => {
  const base = { module: 'compare', input: 'loss', wrong: 'pass' };
  const snippet = 'export function compare(';
  await assert.rejects(loadMutant(scratch, { ...base, id: 'broken', edits: [[snippet, `${snippet}{{{`]] }), SyntaxError);
  const unchanged = await loadMutant(scratch, { ...base, id: 'space', edits: [[snippet, ` ${snippet}`]] });
  assert.throws(() => exercise('promptfoo', base, unchanged), assert.AssertionError);
});

test('even a real behavioral difference is rejected when a different guard fired', async () => {
  const mutation = mutations.find(row => row.id === 'accept-decoded-duplicates');
  const mutant = await loadMutant(scratch, { ...mutation, id: 'wrong-guard' });
  assert.throws(() => exercise('deepeval', { ...mutation, wrong: 'loss' }, mutant), assert.AssertionError);
});
