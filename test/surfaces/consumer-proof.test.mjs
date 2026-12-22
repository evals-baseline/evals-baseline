import assert from 'node:assert/strict';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT, proveWithSpecimen, runNode, scratchDirectory } from './support.mjs';

const proof = join(ROOT, 'build', 'consumer-proof.mjs');
const action = join(ROOT, 'dist', 'action.mjs');
const guide = readFileSync(join(ROOT, 'docs', 'github-action.md'), 'utf8');
const validatorOf = text => text.match(/^          node <<'NODE'\n[\s\S]+?\n          NODE$/m)[0].replace(/^ {10}/gm, '');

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
  const validator = validatorOf(guide);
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

const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'verify-consumer.yml'), 'utf8');
const jobsOf = text => text.slice(text.indexOf('\njobs:\n'));
const scenariosOf = text => [...jobsOf(text).matchAll(/^  ([a-z_]+):/gm)].map(([, name]) => name).filter(name => name !== 'audit');
const markerOf = name => name === 'compare' ? 'after-check' : `after-${name}`;
const auditNeeds = text => (jobsOf(text).match(/^  audit:\n    needs: \[([^\]]*)\]/m)?.[1] ?? '').split(',').map(name => name.trim()).filter(Boolean);
const auditCondition = text => jobsOf(text).match(/^  audit:\n(?:    .*\n)*?    if: (.*)\n/m)?.[1];
const scenarios = scenariosOf(workflow);
const everyJob = scenarios.flatMap(name => [name, markerOf(name)]).sort();

const recorded = {
  compare: ['success', '1', 'success'],
  verify_missing: ['success', '', 'skipped'],
  verify_skipped: ['success', '', 'skipped'],
  late_failure: ['failure', '1', 'skipped'],
};
const refused = ['failure', '', 'skipped'];
const failing = scenarios.filter(name => (recorded[name] ?? refused)[0] === 'failure');

function hostedNeeds() {
  const needs = {};
  for (const name of scenarios) {
    const [result, verified, downstream] = recorded[name] ?? refused;
    needs[name] = { result, outputs: verified ? { observed: name, verified } : { observed: name } };
    needs[markerOf(name)] = { result: downstream, outputs: {} };
  }
  return needs;
}

const audit = needs => () => runNode([proof, 'audit'], { env: { PATH: process.env.PATH, JOBS: JSON.stringify(needs) } });

const planting = (needs, edit) => () => {
  const pristine = structuredClone(needs);
  edit(needs);
  return () => {
    for (const key of Object.keys(needs)) delete needs[key];
    Object.assign(needs, pristine);
  };
};

const assertion = (name, field) => `AssertionError [ERR_ASSERTION]: ${name}: ${field}`;

function redOn(edit, token) {
  const needs = hostedNeeds();
  const verdict = proveWithSpecimen({ run: audit(needs), plant: planting(needs, edit), token });
  assert.ok(verdict.ok, verdict.reason);
}

test('the audit accepts the matrix of hosted run 50637794246: 31 of 34 scenario jobs failed by design', () => {
  assert.equal(scenarios.length, 34);
  assert.equal(failing.length, 31);
  const result = audit(hostedNeeds())();
  assert.equal(result.code, 0, result.output);
  const expected = scenarios.map(name => {
    const [job, verified, downstream] = recorded[name] ?? refused;
    return `${name}: job=${job}, verified=${verified || 'absent'}, downstream=${downstream}`;
  });
  assert.deepEqual(result.stdout.trim().split('\n').sort(), expected.sort());
});

for (const name of scenarios.filter(scenario => scenario !== 'compare')) {
  test(`the audit goes red when the ${name} specimen is accepted and its marker runs`, () => {
    const first = recorded[name]?.[0] === 'success' ? 'job output' : 'job';
    redOn(needs => {
      needs[name].result = 'success';
      needs[name].outputs.verified = '1';
      needs[markerOf(name)].result = 'success';
    }, assertion(name, first));
  });
}

for (const [what, edit, field] of [
  ['its job reports success', needs => { needs.regression.result = 'success'; }, 'job'],
  ['its observation never ran', needs => { delete needs.regression.outputs.observed; }, 'observation'],
  ['its verified marker is set', needs => { needs.regression.outputs.verified = '1'; }, 'job output'],
  ['its downstream marker runs', needs => { needs['after-regression'].result = 'success'; }, 'downstream'],
]) {
  test(`the audit goes red when only ${what} for a refused specimen`, () => {
    redOn(edit, assertion('regression', field));
  });
}

for (const [what, edit, field] of [
  ['the job fails', needs => { needs.compare.result = 'failure'; }, 'job'],
  ['the verified marker is missing', needs => { delete needs.compare.outputs.verified; }, 'job output'],
  ['the downstream marker is skipped', needs => { needs['after-check'].result = 'skipped'; }, 'downstream'],
]) {
  test(`the audit goes red when the one real PASS is not completed because ${what}`, () => {
    redOn(edit, assertion('compare', field));
  });
}

for (const [what, edit] of [
  ['a scenario job is missing', needs => { delete needs.large; }],
  ['a marker job is missing', needs => { delete needs['after-large']; }],
  ['an unknown job is present', needs => { needs.extra = { result: 'success', outputs: {} }; }],
]) {
  test(`the audit goes red when ${what}`, () => {
    redOn(edit, 'AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal');
  });
}

function auditWiring(text) {
  const problems = [];
  if (auditNeeds(text).sort().join() !== everyJob.join()) problems.push('the audit job must wait for every scenario and every marker');
  if (auditCondition(text) !== '${{ !cancelled() }}') problems.push('the audit job must run even when scenarios fail');
  return problems;
}

function planted(text, from, to) {
  const count = text.split(from).length - 1;
  assert.equal(count, 1, `${JSON.stringify(from)} occurs ${count} times, so the specimen would plant nothing or too much`);
  return text.replace(from, to);
}

test('the audit job waits for every scenario and every marker, and still runs when scenarios fail', () => {
  assert.deepEqual(auditWiring(workflow), []);
});

for (const [what, from, to, problem] of [
  ['drops a marker from its needs', ' after-large,', '', 'the audit job must wait for every scenario and every marker'],
  ['has no condition, so the 31 designed failures skip it', '\n    if: ${{ !cancelled() }}\n', '\n', 'the audit job must run even when scenarios fail'],
  ['runs only after success, so the 31 designed failures skip it', '\n    if: ${{ !cancelled() }}\n', '\n    if: ${{ success() }}\n', 'the audit job must run even when scenarios fail'],
]) {
  test(`the audit wiring goes red when the audit job ${what}`, () => {
    assert.deepEqual(auditWiring(planted(workflow, from, to)), [problem]);
  });
}

for (const [what, edit, token] of [
  ['the same 31 jobs fail without any of them reaching the observation, as when checkout breaks', needs => {
    for (const name of failing) delete needs[name].outputs.observed;
  }, assertion(failing[0], 'observation')],
  ['every scenario job fails at the protected-ref check, as on an unprotected branch', needs => {
    for (const name of scenarios) {
      needs[name] = { result: 'failure', outputs: {} };
      needs[markerOf(name)] = { result: 'skipped', outputs: {} };
    }
  }, assertion('compare', 'job')],
]) {
  test(`the audit goes red when ${what}`, () => {
    redOn(edit, token);
  });
}

const cancellation = readFileSync(join(ROOT, '.github', 'workflows', 'verify-consumer-cancel.yml'), 'utf8');
const drift = 'the workflow does not run the consumer rule from the guide byte for byte';
const validatorDrift = text => validatorOf(text) === validatorOf(guide) ? [] : [drift];

for (const [label, text] of [['consumer', workflow], ['cancellation', cancellation]]) {
  test(`the ${label} workflow runs the consumer rule from the guide byte for byte`, () => {
    assert.deepEqual(validatorDrift(text), []);
    assert.deepEqual(validatorDrift(planted(text, 'size > 512', 'size > 513')), [drift]);
  });
}

test('a consumer that accepts a forged PASS turns the audit red, and the rule from the workflow does not', { skip: process.platform === 'win32' }, t => {
  const cwd = scratchDirectory(t, 'consumer-accept');
  const output = join(cwd, 'marker');
  const file = join(cwd, 'validate.sh');
  const rule = validatorOf(workflow);
  let validator = rule;
  const forged = () => {
    writeFileSync(file, `${validator}\n`);
    writeFileSync(output, '');
    const env = { PATH: process.env.PATH, GITHUB_OUTPUT: output, OUTCOME: 'success', CONCLUSION: 'success', STATUS: 'PASS', CODE: '0', RESULT: spaced };
    const accepted = runNode([proof, 'validate', file], { cwd, env }).code === 0;
    const verified = readFileSync(output, 'utf8').includes('verified=1\n');
    const needs = hostedNeeds();
    needs.noncanonical = { result: accepted ? 'success' : 'failure', outputs: verified ? { observed: 'noncanonical', verified: '1' } : { observed: 'noncanonical' } };
    needs['after-noncanonical'] = { result: accepted ? 'success' : 'skipped', outputs: {} };
    return audit(needs)();
  };
  const verdict = proveWithSpecimen({
    run: forged,
    plant: () => {
      validator = planted(rule, "const deny = () => { console.error('No verified PASS'); process.exit(1); };", 'const deny = () => {};');
      return () => { validator = rule; };
    },
    token: assertion('noncanonical', 'job'),
  });
  assert.ok(verdict.ok, verdict.reason);
});
