import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ACTION_FILE, COMMITTED_DIRECTORY, COPY_FILE } from '../../build/lib/layout.mjs';
import { runParity } from '../../build/lib/parity.mjs';
import { snapshotDirectory } from '../../build/lib/scratch.mjs';
import { runScript, runScriptAsync } from '../../build/lib/surfaces.mjs';
import { ROOT, scratchDirectory } from './support.mjs';

const FIRST = '2026-11-11T12:00:00.000Z';
const SECOND = '2027-11-11T12:00:00.000Z';

function script(test, name, body) {
  const directory = scratchDirectory(test, 'script');
  const path = join(directory, name);
  writeFileSync(path, body);
  return { directory, path };
}

test('runScript returns the exit code, stdout and stderr exactly as the script wrote them', (t) => {
  const { directory, path } = script(t, 'a.mjs', "process.stdout.write('out\\n'); process.stderr.write('err\\n'); process.exitCode = 3;\n");
  assert.deepEqual(runScript({ script: path, cwd: directory, instant: FIRST }), { code: 3, stdout: 'out\n', stderr: 'err\n' });
});

test('runScript passes the arguments after the script', (t) => {
  const { directory, path } = script(t, 'a.mjs', 'process.stdout.write(JSON.stringify(process.argv.slice(2)));\n');
  const result = runScript({ script: path, args: ['check', 'two words.json', '--treatment', 'worse'], cwd: directory, instant: FIRST });
  assert.equal(result.stdout, '["check","two words.json","--treatment","worse"]');
});

test('runScript runs the script in the directory it is given', (t) => {
  const { directory, path } = script(t, 'a.mjs', 'process.stdout.write(process.cwd());\n');
  assert.equal(runScript({ script: path, cwd: directory, instant: FIRST }).stdout, realpathSync(directory));
});

test('runScript freezes new Date() and Date.now() at the instant it is given', (t) => {
  const { directory, path } = script(t, 'a.mjs', 'process.stdout.write(`${new Date().toISOString()} ${Date.now()}`);\n');
  assert.equal(runScript({ script: path, cwd: directory, instant: FIRST }).stdout, `${FIRST} ${Date.parse(FIRST)}`);
  assert.equal(runScript({ script: path, cwd: directory, instant: SECOND }).stdout, `${SECOND} ${Date.parse(SECOND)}`);
});

const ADDED_BY_THE_OPERATING_SYSTEM = ['__CF_USER_TEXT_ENCODING'];

test('runScript hands the script no environment but the time zone and the frozen instant', (t) => {
  const { directory, path } = script(t, 'a.mjs', 'process.stdout.write(JSON.stringify(process.env));\n');
  const seen = JSON.parse(runScript({ script: path, cwd: directory, instant: FIRST }).stdout);
  for (const name of ADDED_BY_THE_OPERATING_SYSTEM) delete seen[name];
  assert.deepEqual(seen, { TZ: 'UTC', EVALS_BASELINE_FROZEN_INSTANT: FIRST });
});

test('runScript adds only supplied runner inputs to the time zone and the frozen instant', (t) => {
  const { directory, path } = script(t, 'a.mjs', 'process.stdout.write(JSON.stringify(process.env));\n');
  const seen = JSON.parse(runScript({ script: path, cwd: directory, instant: FIRST, env: { INPUT_CANDIDATE: 'a.json', GITHUB_OUTPUT: '/tmp/out' } }).stdout);
  for (const name of ADDED_BY_THE_OPERATING_SYSTEM) delete seen[name];
  assert.deepEqual(seen, { TZ: 'UTC', EVALS_BASELINE_FROZEN_INSTANT: FIRST, INPUT_CANDIDATE: 'a.json', GITHUB_OUTPUT: '/tmp/out' });
});

test('runScript reports a script that throws as exit code 1 with the error on stderr', (t) => {
  const { directory, path } = script(t, 'a.mjs', "throw new Error('boom');\n");
  const result = runScript({ script: path, cwd: directory, instant: FIRST });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /boom/);
});

test('runScriptAsync returns what runScript returns for the same script, arguments, environment and instant', async (t) => {
  const bodies = [
    "process.stdout.write('out\\n'); process.stderr.write('err\\n'); process.exitCode = 3;\n",
    'process.stdout.write(`${new Date().toISOString()} ${process.cwd()} ${JSON.stringify(process.argv.slice(2))}`);\n',
    'process.stdout.write(JSON.stringify(process.env));\n',
    "throw new Error('boom');\n",
  ];
  for (const body of bodies) {
    const { directory, path } = script(t, 'a.mjs', body);
    const options = { script: path, args: ['x'], cwd: directory, instant: SECOND, env: { INPUT_CANDIDATE: 'a.json' } };
    assert.deepEqual(await runScriptAsync(options), runScript(options));
  }
});

test('snapshotDirectory lists every file under a directory with the hash of its bytes, in sorted order, with / in every path', (t) => {
  const directory = scratchDirectory(t, 'snapshot');
  mkdirSync(join(directory, 'nested', 'deeper'), { recursive: true });
  writeFileSync(join(directory, 'b.txt'), 'b');
  writeFileSync(join(directory, 'a.txt'), 'a');
  writeFileSync(join(directory, 'nested', 'deeper', 'c.txt'), 'c');
  const snapshot = snapshotDirectory(directory);
  assert.deepEqual(Object.keys(snapshot), ['a.txt', 'b.txt', 'nested/deeper/c.txt']);
  assert.equal(snapshot['a.txt'], createHash('sha256').update('a').digest('hex'));
});

test('snapshotDirectory changes for exactly the file whose bytes changed, and for a file added', (t) => {
  const directory = scratchDirectory(t, 'snapshot');
  writeFileSync(join(directory, 'a.txt'), 'a');
  writeFileSync(join(directory, 'b.txt'), 'b');
  const first = snapshotDirectory(directory);
  writeFileSync(join(directory, 'a.txt'), 'changed');
  writeFileSync(join(directory, 'c.txt'), 'c');
  const second = snapshotDirectory(directory);
  assert.notEqual(second['a.txt'], first['a.txt']);
  assert.equal(second['b.txt'], first['b.txt']);
  assert.deepEqual(Object.keys(second), ['a.txt', 'b.txt', 'c.txt']);
});

test('the package binary, the copied file and the Action each give every conformance vector its stdout, stderr, exit code and files', async () => {
  const { ok, lines } = await runParity({ root: ROOT, distDir: join(ROOT, COMMITTED_DIRECTORY) });
  assert.equal(ok, true, lines.join('\n'));
});

const entries = [
  ['package', 'src/cli.mjs'],
  ['copy', `${COMMITTED_DIRECTORY}/${COPY_FILE}`],
  ['action', `${COMMITTED_DIRECTORY}/${ACTION_FILE}`],
];

for (const [name, entry] of entries) {
  test(`${name} ignores clock, locale, timezone, environment overrides and installation path`, (t) => {
    const cwd = scratchDirectory(t, 'clock');
    const action = name === 'action';
    const expected = { schema: 'result/2.0', status: 'PASS', exit: 0, findings: [], gains: [], outstanding: [] };
    const json = `${JSON.stringify(expected)}\n`;
    const args = action ? [] : ['check', 'run-good-again.json', '--treatment', 'good-again', '--json'];
    const inputs = action ? { INPUT_CANDIDATE: 'run-good-again.json', INPUT_TREATMENT: 'good-again' }
      : { INPUT_CANDIDATE: 'run-worse.json', INPUT_TREATMENT: 'worse' };
    cpSync(join(ROOT, 'fixtures', 'promptfoo'), cwd, { recursive: true });
    const before = snapshotDirectory(cwd);
    let proposal;
    for (const [instant, TZ, LANG] of [[FIRST, 'Pacific/Kiritimati', 'C'], [SECOND, 'Pacific/Honolulu', 'tr_TR.UTF-8']]) {
      const install = scratchDirectory(t, 'install');
      if (name === 'package') cpSync(join(ROOT, 'src'), join(install, 'src'), { recursive: true });
      else cpSync(join(ROOT, entry), join(install, entry));
      const output = join(install, 'runner-output');
      const env = {
        ...inputs, TZ, LANG, GITHUB_OUTPUT: output, INPUT_STRICT: 'false', INPUT_TRUST: 'absent',
        EVALS_BASELINE_TRUST: 'missing', EVALS_BASELINE_POLICY: 'missing', EVALS_BASELINE_REFERENCE: 'missing',
      };
      writeFileSync(output, 'before=keep\n');
      const run = runScript({ script: join(install, entry), args, cwd, env, instant });
      assert.deepEqual(run, { code: 0, stdout: action ? '' : json, stderr: '' });
      assert.equal(readFileSync(output, 'utf8'), action ? `before=keep\nstatus=PASS\nexit-code=0\nresult=${json}` : 'before=keep\n');
      assert.deepEqual(snapshotDirectory(cwd), before);
      if (action) continue;
      const record = ['record', 'run-good.json', '--treatment', 'good'];
      const created = runScript({ script: join(install, entry), args: record, cwd, env, instant });
      assert.deepEqual(created, { code: 0, stdout: 'PROPOSED\n', stderr: '' });
      const path = join(cwd, 'policy.proposed.json');
      const text = readFileSync(path, 'utf8');
      if (proposal !== undefined) assert.equal(text, proposal);
      proposal = text;
      rmSync(path);
      assert.deepEqual(snapshotDirectory(cwd), before);
    }
  });
}

test('runner failures remain distinguishable from product decisions', async (t) => {
  const { directory, path } = script(t, 'signal.mjs', "process.kill(process.pid, 'SIGKILL');\n");
  const options = { script: path, cwd: directory, instant: FIRST };
  assert.throws(() => runScript(options), /stopped by SIGKILL/);
  await assert.rejects(runScriptAsync(options), /stopped by SIGKILL/);
});
