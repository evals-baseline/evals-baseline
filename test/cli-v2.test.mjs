import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, truncateSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { command } from '../src/command.mjs';
import { sample, workspace } from './support/v2.mjs';

const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));
const usage = 'usage: evals-baseline check <candidate-file> --treatment <name> [--json]\n'
  + '       evals-baseline record <reference-file> --treatment <name>\n'
  + '       evals-baseline --help\n'
  + '       evals-baseline --version\n';
const jsonError = '{"schema":"result/2.0","status":"INVALID","exit":2,"findings":[{"side":"control","slot":null,"code":"invalid"}],"gains":[],"outstanding":[]}\n';
const operands = ['private.json', '--treatment', 'secret'];

function prepare(t, data = sample('promptfoo', 'good-again')) {
  const cwd = workspace(data);
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

function invoke(cwd, file, treatment = 'good-again') {
  const result = spawnSync(process.execPath, [cli, 'check', file, '--treatment', treatment, '--json'], {
    cwd,
    timeout: 5000,
    encoding: 'utf8',
    env: { GITHUB_WORKSPACE: join(cwd, 'runs'), EVALS_BASELINE_CWD: join(cwd, 'runs') },
  });
  assert.ifError(result.error);
  assert.equal(result.stderr, '');
  const parsed = JSON.parse(result.stdout);
  assert.equal(result.stdout, `${JSON.stringify(parsed)}\n`);
  assert.equal(result.status, parsed.exit);
  return parsed;
}

test('help and version are standalone stdout commands, not implicit usage successes', () => {
  assert.deepEqual(command(['--help']), { stdout: usage, stderr: '', exit: 0 });
  assert.deepEqual(command(['--version']), { stdout: '2.0.0\n', stderr: '', exit: 0 });
  for (const argv of [
    [], ['help'], ['--help', 'check'], ['--version', 'extra'], ['check', '--help'],
    ['constructor', ...operands], ['show', '--json'], ['--json', 'check', ...operands],
    ['record', ...operands, '--json'], ['record', ...operands, '--replace'],
    ['check'], ['check', 'private.json'], ['check', 'private.json', '--treatment'],
    ['check', ...operands, '--treatment', 'twice'], ['check', '--treatment', 'secret', 'private.json'],
    ['check', 'private.json', '--treatment=secret'], ['check', ...operands, '--json=false'],
    ['record', '--', ...operands], ['check', ...operands, '--strict'],
  ]) {
    assert.deepEqual(command(argv), { stdout: '', stderr: usage, exit: 2 }, JSON.stringify(argv));
  }
});

test('paths and treatments must be present, nonblank and distinct from switches', () => {
  for (const verb of ['record', 'check']) {
    for (const value of ['', '\t ', '-', '--', '-file', '--strict', '--treatment']) {
      for (const argv of [[verb, value, '--treatment', 'secret'], [verb, 'private.json', '--treatment', value]]) {
        assert.deepEqual(command(argv), { stdout: '', stderr: usage, exit: 2 }, JSON.stringify(argv));
      }
    }
  }
});

test('a standalone --json anywhere in a malformed check selects only the bounded JSON refusal', () => {
  for (const rest of [
    ['--json'], ['--json', ...operands], ['private.json', '--treatment', '--json'],
    [...operands, '--json', '--json'], [...operands, '--json', 'false'],
    [...operands, '--baseline', 'private\n::notice::', '--json'],
    [...operands, '--trust', 'private', '--json'], [...operands, '--json', '--reverse'],
    ['--json', '--treatment', 'secret'], ['private.json', '--json', '--treatment', 'secret'],
  ]) {
    assert.deepEqual(command(['check', ...rest]), { stdout: jsonError, stderr: '', exit: 2 }, JSON.stringify(rest));
  }
});

test('unexpected reader and proposal errors fail closed without their messages or stack traces', t => {
  const data = sample('promptfoo', 'good-again');
  const cwd = prepare(t, data);
  const src = join(cwd, 'src');
  cpSync(fileURLToPath(new URL('../src/', import.meta.url)), src, { recursive: true });
  writeFileSync(join(cwd, 'rules.json'), JSON.stringify(data.policy.rules));
  for (const target of ['promptfoo', 'record']) {
    const file = join(src, `${target}.mjs`);
    const source = readFileSync(file, 'utf8');
    const boundary = new RegExp(String.raw`export function ${target}\([^)]*\) \{`);
    const changed = source.replace(boundary, `$&\n  writeSync(3, '${target}');\n  throw new RangeError('private\\n::warning::hidden');`);
    assert.notEqual(changed, source);
    writeFileSync(file, `import { writeSync } from 'node:fs';\n${changed}`);
  }
  const check = ['check', 'candidate.json', '--treatment', 'good-again'];
  for (const [argv, reached, stdout, stderr] of [
    [check, 'promptfoo', 'INVALID (2)\ncontrol - invalid\n', ''],
    [[...check, '--json'], 'promptfoo', jsonError, ''],
    [['record', 'run-good.json', '--treatment', 'good'], 'record', '', 'evals-baseline: cannot create proposal\n'],
  ]) {
    const run = spawnSync(process.execPath, [join(src, 'cli.mjs'), ...argv], {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe', 'pipe'], timeout: 5000,
    });
    assert.ifError(run.error);
    assert.equal(run.output[3].toString(), reached);
    assert.equal(run.status, 2);
    assert.equal(run.stdout, stdout);
    assert.equal(run.stderr, stderr);
    assert.equal(existsSync(join(cwd, 'policy.proposed.json')), false);
  }
});

test('a literal relative operand cannot redirect authority to adjacent controls or the workspace variable', t => {
  const cwd = prepare(t);
  mkdirSync(join(cwd, 'runs'));
  for (const name of ['manifest.json', 'evals-trust.json', 'policy.json', 'run-good.json']) {
    writeFileSync(join(cwd, 'runs', name), '{');
  }
  const path = 'runs/ two words.json ';
  renameSync(join(cwd, 'candidate.json'), join(cwd, path));
  assert.equal(invoke(cwd, path).status, 'PASS');
  assert.equal(invoke(cwd, path, 'good-again ').status, 'INVALID');
  renameSync(join(cwd, path), join(cwd, '-name'));
  assert.equal(invoke(cwd, './-name').status, 'PASS');
});

test('missing native files survive independently and are not expanded into guessed slots', t => {
  const cwd = prepare(t);
  rmSync(join(cwd, 'run-good.json'));
  const result = invoke(cwd, 'absent.json');
  assert.equal(result.exit, 2);
  assert.deepEqual(result.findings, [
    { side: 'candidate', slot: null, code: 'missing' },
    { side: 'reference', slot: null, code: 'missing' },
  ]);
});

test('an unsafe reference selector does not add a guessed missing reference diagnosis', t => {
  const data = sample('promptfoo', 'good-again');
  data.trust.referenceFile = 'runs/private.json';
  const cwd = prepare(t, data);
  rmSync(join(cwd, 'private.json'));
  const result = invoke(cwd, 'absent.json');
  assert.equal(result.exit, 2);
  assert.deepEqual(result.findings, [
    { side: 'candidate', slot: null, code: 'missing' },
    { side: 'control', slot: null, code: 'invalid' },
  ]);
});

test('a duplicate decoded control key does not hide a missing candidate', t => {
  const cwd = prepare(t);
  writeFileSync(join(cwd, 'policy.json'), '{"private":1,"\\u0070rivate":2}');
  const result = invoke(cwd, 'absent.json');
  assert.equal(result.exit, 2);
  assert.deepEqual(result.findings, [
    { side: 'candidate', slot: null, code: 'missing' },
    { side: 'control', slot: null, code: 'invalid' },
  ]);
});

test('control and export caps apply independently before syntax errors or digest binding', t => {
  const cwd = prepare(t);
  truncateSync(join(cwd, 'policy.json'), 1_048_577);
  truncateSync(join(cwd, 'candidate.json'), 8_388_609);
  truncateSync(join(cwd, 'run-good.json'), 8_388_609);
  const result = invoke(cwd, 'candidate.json');
  assert.equal(result.exit, 2);
  assert.deepEqual(result.findings, [
    { side: 'candidate', slot: null, code: 'limit' },
    { side: 'control', slot: null, code: 'limit' },
    { side: 'reference', slot: null, code: 'limit' },
  ]);
});
