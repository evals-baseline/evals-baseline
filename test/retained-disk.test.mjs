import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { runCli } from './support/cli-process.mjs';
import { sample, workspace } from './support/v2.mjs';

const posix = { skip: process.platform === 'win32' };
const unprivileged = { skip: posix.skip || process.getuid?.() === 0 };
const refusal = { exit: 2, stdout: '', stderr: 'evals-baseline: cannot create proposal\n' };
const success = { exit: 0, stdout: 'PROPOSED\n', stderr: '' };
const record = treatment => ['record', 'run-good.json', '--treatment', treatment];
const proposal = 'policy.proposed.json';

function setup(t, candidate = 'worse') {
  const data = sample('promptfoo', candidate);
  const cwd = workspace(data);
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'rules.json'), JSON.stringify(data.policy.rules));
  return { cwd, policy: data.policy };
}

function contents(cwd) {
  return Object.fromEntries(readdirSync(cwd).map(name => [name, readFileSync(join(cwd, name))]));
}

test('a partial write under the process file limit leaves neither a proposal nor a temporary file', posix, async t => {
  const { cwd, policy } = setup(t);
  const before = contents(cwd);
  const name = 'large'.repeat(1000);
  assert.deepEqual(await runCli(cwd, record(name), { fileSizeLimitInBlocks: 1 }), refusal);
  assert.deepEqual(contents(cwd), before);
  assert.deepEqual(await runCli(cwd, record(name), { fileSizeLimitInBlocks: 64 }), success);
  assert.deepEqual(JSON.parse(readFileSync(join(cwd, proposal), 'utf8')), { ...policy, referenceTreatment: name });
});

test('a read-only working directory refuses creation without changing any active bytes', unprivileged, async t => {
  const { cwd } = setup(t);
  const before = contents(cwd);
  chmodSync(cwd, 0o555);
  try {
    assert.deepEqual(await runCli(cwd, record('good')), refusal);
    assert.deepEqual(contents(cwd), before);
  } finally {
    chmodSync(cwd, 0o700);
  }
  assert.deepEqual(await runCli(cwd, record('good')), success);
});

test('concurrent proposals publish exactly one complete winner and never modify the active inputs', async t => {
  const { cwd, policy } = setup(t);
  const before = contents(cwd);
  const names = ['first', 'second'];
  const results = await Promise.all(names.map(name => runCli(cwd, record(name))));
  const winner = results.findIndex(result => result.exit === 0);
  assert.deepEqual(results[winner], success);
  assert.deepEqual(results[1 - winner], refusal);
  const { [proposal]: bytes, ...active } = contents(cwd);
  assert.deepEqual(active, before);
  assert.deepEqual(JSON.parse(bytes), { ...policy, referenceTreatment: names[winner] });
  assert.deepEqual(await runCli(cwd, record(names[winner])), refusal);
  assert.deepEqual(readFileSync(join(cwd, proposal)), bytes);
});

test('a complete proposal becomes usable only after separate promotion and approval of its exact bytes', async t => {
  const { cwd, policy } = setup(t, 'good-again');
  const check = ['check', 'candidate.json', '--treatment', 'good-again'];
  const passed = { exit: 0, stdout: 'PASS (0)\n', stderr: '' };
  const rules = policy.rules.toReversed();
  writeFileSync(join(cwd, 'rules.json'), JSON.stringify(rules));
  assert.deepEqual(await runCli(cwd, record('good')), success);
  const bytes = readFileSync(join(cwd, proposal));
  assert.deepEqual(JSON.parse(bytes), { ...policy, rules });
  assert.deepEqual(await runCli(cwd, check), passed);
  writeFileSync(join(cwd, 'policy.json'), bytes);
  assert.deepEqual(await runCli(cwd, check), { exit: 2, stdout: 'INVALID (2)\ncontrol - binding\n', stderr: '' });
  const anchor = join(cwd, 'evals-trust.json');
  const trust = JSON.parse(readFileSync(anchor));
  trust.policySha256 = createHash('sha256').update(bytes).digest('hex');
  writeFileSync(anchor, JSON.stringify(trust));
  assert.deepEqual(await runCli(cwd, check), passed);
});

test('a directory at the proposal destination and its contents survive a refused write', async t => {
  const { cwd } = setup(t);
  const directory = join(cwd, proposal);
  mkdirSync(directory);
  writeFileSync(join(directory, 'keep'), 'do not replace');
  const names = readdirSync(cwd).sort();
  assert.deepEqual(await runCli(cwd, record('good')), refusal);
  assert.deepEqual(readdirSync(cwd).sort(), names);
  assert.deepEqual(contents(directory), { keep: Buffer.from('do not replace') });
});

test('a pipe without a writer cannot block check or record or count as an absent run', posix, async t => {
  const { cwd } = setup(t);
  execFileSync('mkfifo', ['pipe'], { cwd });
  assert.deepEqual(await runCli(cwd, ['check', 'pipe', '--treatment', 'worse']), {
    exit: 2, stdout: 'INVALID (2)\ncandidate - invalid\n', stderr: '',
  });
  assert.deepEqual(await runCli(cwd, ['record', 'pipe', '--treatment', 'good']), refusal);
  assert.equal(readdirSync(cwd).includes(proposal), false);
});

test('permission denial is invalid rather than missing even for a candidate with a receipt', unprivileged, async t => {
  const { cwd } = setup(t);
  const file = join(cwd, 'candidate.json');
  const check = ['check', 'candidate.json', '--treatment', 'worse'];
  chmodSync(file, 0);
  try {
    assert.deepEqual(await runCli(cwd, check), { exit: 2, stdout: 'INVALID (2)\ncandidate - invalid\n', stderr: '' });
  } finally {
    chmodSync(file, 0o600);
  }
  assert.equal((await runCli(cwd, check)).exit, 1);
});
