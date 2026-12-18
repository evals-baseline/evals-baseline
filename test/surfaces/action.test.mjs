import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { snapshotDirectory } from '../../build/lib/scratch.mjs';
import { sample, workspace } from '../support/v2.mjs';
import { ROOT, runNode, scratchDirectory } from './support.mjs';

const script = join(ROOT, 'dist', 'action.mjs');
const inputs = { INPUT_CANDIDATE: 'candidate.json', INPUT_TREATMENT: 'good-again' };
const success = 'status=PASS\nexit-code=0\nresult={"schema":"result/2.0","status":"PASS","exit":0,"findings":[],"gains":[],"outstanding":[]}\n';

function setup(t) {
  const cwd = workspace(sample('promptfoo', 'good-again'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const output = join(scratchDirectory(t, 'outputs'), 'step');
  writeFileSync(output, 'unrelated=retained\n');
  return { cwd, output };
}

test('missing runner inputs do not start a check or append a decision', t => {
  const { cwd, output } = setup(t);
  const before = snapshotDirectory(cwd);
  for (const values of [
    {}, { INPUT_CANDIDATE: 'private\n::warning::forged' },
    { INPUT_TREATMENT: 'good-again', 'INPUT_RUN-FILE': 'candidate.json' },
    { ...inputs, INPUT_CANDIDATE: '' }, { ...inputs, INPUT_TREATMENT: '' },
    { ...inputs, INPUT_CANDIDATE: ' \t ' }, { ...inputs, INPUT_TREATMENT: ' \n' },
  ]) {
    const action = runNode([script], { cwd, env: { ...values, GITHUB_OUTPUT: output } });
    assert.equal(action.code, 2);
    assert.equal(action.stdout, '::error::Invalid Action input or result.\n');
    assert.equal(action.stderr, '');
    assert.equal(readFileSync(output, 'utf8'), 'unrelated=retained\n');
  }
  assert.deepEqual(snapshotDirectory(cwd), before);
});

test('the Action checks literal paths under the process cwd, including names that look like switches', t => {
  const { cwd, output } = setup(t);
  mkdirSync(join(cwd, 'runs'));
  let current = inputs.INPUT_CANDIDATE;
  let expected = 'unrelated=retained\n';
  for (const candidate of ['--strict', 'runs/ two words.json ', '$(literal) [*];file.json', 'candidate.json']) {
    renameSync(join(cwd, current), join(cwd, candidate));
    current = candidate;
    const before = snapshotDirectory(cwd);
    const env = {
      ...inputs,
      INPUT_CANDIDATE: candidate === 'candidate.json' ? join(cwd, candidate) : candidate,
      INPUT_BASELINE: 'missing.json',
      INPUT_COMMAND: 'record',
      GITHUB_WORKSPACE: join(cwd, 'runs'),
      GITHUB_OUTPUT: output,
    };
    const action = runNode([script], { cwd, env });
    assert.equal(action.code, 0);
    assert.equal(action.stdout, '');
    assert.equal(action.stderr, '');
    expected += success;
    assert.equal(readFileSync(output, 'utf8'), expected);
    assert.deepEqual(snapshotDirectory(cwd), before);
  }
});

test('an unset or empty output file variable does not hide an actual missing file diagnosis', t => {
  const { cwd } = setup(t);
  const before = snapshotDirectory(cwd);
  for (const transport of [{}, { GITHUB_OUTPUT: '' }]) {
    const env = { ...inputs, ...transport, INPUT_CANDIDATE: 'not here\r\n::notice::private' };
    const action = runNode([script], { cwd, env });
    assert.equal(action.code, 3);
    assert.equal(action.stdout, '::error::candidate - missing\n');
    assert.equal(action.stderr, '');
  }
  assert.deepEqual(snapshotDirectory(cwd), before);
});

test('a missing policy publishes a control finding instead of a missing argument error', t => {
  const { cwd, output } = setup(t);
  rmSync(join(cwd, 'policy.json'));
  const action = runNode([script], { cwd, env: { ...inputs, GITHUB_OUTPUT: output } });
  assert.equal(action.code, 2);
  assert.equal(action.stdout, '::error::control - missing\n');
  assert.equal(action.stderr, '');
  assert.equal(readFileSync(output, 'utf8'), 'unrelated=retained\nstatus=INVALID\nexit-code=2\n'
    + 'result={"schema":"result/2.0","status":"INVALID","exit":2,"findings":[{"side":"control","slot":null,"code":"missing"}],"gains":[],"outstanding":[]}\n');
});

test('an append refusal overrides success without leaking the runner destination', t => {
  const { cwd } = setup(t);
  const destination = join(cwd, 'private\n::warning::hidden');
  mkdirSync(destination);
  const before = snapshotDirectory(cwd);
  for (const [candidate, annotations] of [['candidate.json', ''], ['absent.json', '::error::candidate - missing\n']]) {
    const env = { ...inputs, INPUT_CANDIDATE: candidate, GITHUB_OUTPUT: destination };
    const action = runNode([script], { cwd, env });
    assert.equal(action.code, 2);
    assert.equal(action.stdout, annotations);
    assert.equal(action.stderr, 'evals-baseline: cannot write Action outputs\n');
    assert.deepEqual(snapshotDirectory(cwd), before);
  }
});
