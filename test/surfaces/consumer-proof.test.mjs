import assert from 'node:assert/strict';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT, runNode, scratchDirectory } from './support.mjs';

const proof = join(ROOT, 'build', 'consumer-proof.mjs');
const action = join(ROOT, 'dist', 'action.mjs');

function prepare(t, job) {
  const cwd = scratchDirectory(t, 'consumer');
  const control = runNode([proof, 'prepare'], { cwd, env: { GITHUB_JOB: job } });
  assert.equal(control.code, 0, control.output);
  return cwd;
}

function compare(cwd) {
  const output = join(cwd, 'decision');
  writeFileSync(output, '');
  const env = { INPUT_CANDIDATE: 'candidate.json', INPUT_TREATMENT: 'prompt-b', GITHUB_OUTPUT: output };
  const { code } = runNode([action], { cwd, env });
  const [status, exit, result] = readFileSync(output, 'utf8').trimEnd().split('\n');
  assert.equal(exit, `exit-code=${code}`);
  const report = JSON.parse(result.slice('result='.length));
  assert.equal(status, `status=${report.status}`);
  assert.equal(report.exit, code);
  return report;
}

for (const [job, status, exit] of [
  ['compare', 'PASS', 0], ['regression', 'REGRESSION', 1], ['masked', 'REGRESSION', 1],
  ['invalid', 'INVALID', 2], ['incomplete', 'INCOMPLETE', 3],
]) {
  test(`${job} binds exactly one reviewed candidate and produces ${status}/${exit}`, t => {
    const cwd = prepare(t, job);
    const trust = JSON.parse(readFileSync(join(cwd, 'evals-trust.json'), 'utf8'));
    assert.deepEqual(trust.candidates.map(receipt => receipt.treatment), ['prompt-b']);
    const report = compare(cwd);
    assert.equal(report.status, status);
    assert.equal(report.exit, exit);
    const observed = join(cwd, 'observation');
    const outcome = exit ? 'failure' : 'success';
    const env = {
      GITHUB_JOB: job, GITHUB_OUTPUT: observed, OUTCOME: outcome, CONCLUSION: job === 'masked' ? 'success' : outcome,
      STATUS: status, CODE: String(exit), RESULT: JSON.stringify(report), VALIDATION: outcome, VERIFIED: exit ? '' : '1',
      DENIED: exit ? '1' : '',
    };
    const observation = runNode([proof, 'observe'], { cwd, env });
    assert.equal(observation.code, 0, observation.output);
    assert.equal(readFileSync(observed, 'utf8'), `observed=${job}\n`);
  });
}

test('another passing export cannot replace the pinned candidate', t => {
  const cwd = prepare(t, 'compare');
  copyFileSync(join(cwd, 'run-good.json'), join(cwd, 'candidate.json'));
  assert.deepEqual(compare(cwd), {
    schema: 'result/2.0', status: 'INVALID', exit: 2,
    findings: [{ side: 'candidate', slot: null, code: 'binding' }], gains: [], outstanding: [],
  });
});

test('a masked failure cannot count as a tested denial when validation never ran or issued a marker', t => {
  const cwd = prepare(t, 'masked');
  const report = compare(cwd);
  const output = join(cwd, 'observation');
  writeFileSync(output, '');
  for (const [VALIDATION, VERIFIED] of [['skipped', ''], ['failure', '1'], ['success', '1']]) {
    const env = {
      GITHUB_JOB: 'masked', GITHUB_OUTPUT: output, OUTCOME: 'failure', CONCLUSION: 'success',
      STATUS: report.status, CODE: String(report.exit), RESULT: JSON.stringify(report), VALIDATION, VERIFIED,
      DENIED: VALIDATION === 'failure' ? '1' : '',
    };
    const denied = runNode([proof, 'observe'], { cwd, env });
    assert.equal(denied.code, 1);
    assert.match(denied.stderr, /masked: (validation|verified)/);
  }
  assert.equal(readFileSync(output, 'utf8'), '');
});

const success = { schema: 'result/2.0', status: 'PASS', exit: 0, findings: [], gains: [], outstanding: [] };
const canonical = JSON.stringify(success);
const spaced = canonical.replace('{', '{ ');

test('the hosted shell distinguishes an exact guide denial from launch and script errors', { skip: process.platform === 'win32' }, t => {
  const cwd = scratchDirectory(t, 'consumer-shell');
  const output = join(cwd, 'marker');
  const file = join(cwd, 'validate.sh');
  const guide = readFileSync(join(ROOT, 'docs', 'github-action.md'), 'utf8');
  const validator = guide.match(/^          node <<'NODE'\n[\s\S]+?\n          NODE$/m)[0].replace(/^ {10}/gm, '');
  for (const [script, RESULT, code, stderr, marker] of [
    [validator, canonical, 0, '', 'verified=1\n'],
    [validator, spaced, 1, 'No verified PASS\n', 'denied=1\n'],
    ['exit 1', spaced, 1, '', ''],
    ['echo "No verified PASS" >&2; echo "script error" >&2; exit 1', spaced, 1, 'No verified PASS\nscript error\n', ''],
    ['echo "No verified PASS" >&2; exit 2', spaced, 2, 'No verified PASS\n', ''],
  ]) {
    writeFileSync(file, `${script}\n`);
    writeFileSync(output, '');
    const env = {
      PATH: process.env.PATH, GITHUB_OUTPUT: output, OUTCOME: 'success', CONCLUSION: 'success',
      STATUS: 'PASS', CODE: '0', RESULT,
    };
    const child = runNode([proof, 'validate', file], { cwd, env });
    assert.equal(child.code, code, child.output);
    assert.equal(child.stderr, stderr);
    assert.equal(readFileSync(output, 'utf8'), marker);
  }
});

test('a nearly valid PASS needs the explicit denial; a large failure also needs intact transport', t => {
  const cwd = scratchDirectory(t, 'consumer-denial');
  const output = join(cwd, 'evidence');
  for (const [job, outcome, status, code, result] of [
    ['noncanonical', 'success', 'PASS', '0', spaced], ['large', 'failure', 'INVALID', '2', ''],
  ]) {
    const env = {
      GITHUB_JOB: job, GITHUB_OUTPUT: output, OUTCOME: outcome, CONCLUSION: outcome, STATUS: status,
      CODE: code, RESULT: result, VALIDATION: 'failure', VERIFIED: '', DENIED: '1', LARGE_INTACT: 'true',
    };
    writeFileSync(output, '');
    const observed = runNode([proof, 'observe'], { cwd, env });
    assert.equal(observed.code, 0, observed.output);
    assert.equal(readFileSync(output, 'utf8'), `observed=${job}\n`);
    for (const field of job === 'large' ? ['DENIED', 'LARGE_INTACT'] : ['DENIED']) {
      writeFileSync(output, '');
      const rejected = runNode([proof, 'observe'], { cwd, env: { ...env, [field]: field === 'DENIED' ? '' : 'false' } });
      assert.equal(rejected.code, 1);
      assert.ok(rejected.stderr.includes(`${job}: ${field}`), rejected.output);
      assert.equal(readFileSync(output, 'utf8'), '');
    }
  }
});

test('the separate expected transport matches every byte of the injected large failure', t => {
  const cwd = scratchDirectory(t, 'consumer-large');
  const expected = join(cwd, 'expected');
  const actual = join(cwd, 'actual');
  const env = { GITHUB_JOB: 'large', GITHUB_OUTPUT: expected };
  const control = runNode([proof, 'prepare'], { cwd, env });
  assert.equal(control.code, 0, control.output);
  const ORIGINAL = JSON.stringify({ status: 'PASS', 'exit-code': '0', result: canonical });
  const injected = runNode([proof, 'inject'], { cwd, env: { ...env, GITHUB_OUTPUT: actual, ORIGINAL } });
  assert.equal(injected.code, 2, injected.output);
  const result = readFileSync(expected, 'utf8').match(/^expected=(.*)\n$/)[1];
  assert.equal(Buffer.byteLength(result), 262144);
  assert.equal(readFileSync(actual, 'utf8'), `status=INVALID\nexit-code=2\nresult=${result}\n`);
});
