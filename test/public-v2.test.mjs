import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ids, sample, seal, workspace } from './support/v2.mjs';

const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));
const kenya = ids['KE.cap'];
const peru = ids['PE.cap'];
const hostile = 'private\n::error::not a result\u001b[31m';

function result(status, exit, findings = [], gains = [], outstanding = []) {
  return { schema: 'result/2.0', status, exit, findings, gains, outstanding };
}

function losses(slot) {
  return ['excess-loss', 'hard-breach', 'new-failure'].map(code => ({ side: 'candidate', slot, code }));
}

function fileError(side, code) {
  return result('INVALID', 2, [{ side, slot: null, code }]);
}

function setup(t, data) {
  const cwd = workspace(data);
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

function check(cwd, treatment, expected, { path = 'candidate.json', human } = {}) {
  const args = [cli, 'check', path, '--treatment', treatment];
  if (!human) args.push('--json');
  const child = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', env: {}, timeout: 5000 });
  if (child.error) throw child.error;
  assert.equal(child.stderr, '');
  assert.equal(child.status, expected.exit, child.stdout);
  if (human) {
    assert.equal(child.stdout, human);
  } else {
    const actual = JSON.parse(child.stdout);
    assert.deepEqual(actual, expected);
    assert.equal(child.stdout, `${JSON.stringify(actual)}\n`);
  }
}

function files(cwd) {
  return readdirSync(cwd).sort().map(name => [name, readFileSync(join(cwd, name))]);
}

function setPromptfooAnswer(run, country, output, pass) {
  const row = run.results.results.find(item => item.testCase.vars.country === country);
  const grade = row.gradingResult;
  const assertion = grade.componentResults.find(item => item.assertion.type === 'contains');
  const reason = pass ? 'All assertions passed' : 'Expected output to contain "Lima"';
  row.response.output = output;
  row.success = pass;
  row.failureReason = pass ? 0 : 1;
  if (pass) delete row.error;
  else row.error = reason;
  row.score = grade.score = pass ? 1 : 0.5;
  row.namedScores.accuracy = grade.namedScores.accuracy = Number(pass);
  grade.pass = pass;
  grade.reason = reason;
  Object.assign(assertion, { pass, score: Number(pass), reason });
}

function setDeepEvalAnswer(run, country, output, pass) {
  const row = run.testCases.find(item => item.input === country);
  row.actualOutput = output;
  row.success = pass;
  const metric = row.metricsData.find(item => item.name === 'Accuracy');
  Object.assign(metric, { score: Number(pass), success: pass });
}

function exchange(reader) {
  const data = sample(reader, 'worse', 'worse');
  const setAnswer = reader === 'promptfoo' ? setPromptfooAnswer : setDeepEvalAnswer;
  setAnswer(data.candidate, 'Kenya', 'Nairobi', true);
  setAnswer(data.candidate, 'Peru', 'Quito', false);
  if (reader === 'promptfoo') data.candidate.config.providers[0].config.answers = { Peru: 'Quito' };
  data.trust.candidates[0].treatment = 'swap';
  return seal(data);
}

function approveKenya(data) {
  const { manifest, policy, trust } = data;
  const rule = policy.rules.find(item => item.id === kenya);
  rule.class = 'noncritical';
  rule.bound.min = 0;
  const reviewId = 'private-review-1';
  policy.exceptions.push({ id: kenya, reviewId });
  trust.approvals.push({
    id: kenya,
    reviewId,
    manifestSha256: policy.manifestSha256,
    referenceSha256: policy.referenceSha256,
    predicateSha256: manifest.required.find(item => item.id === kenya).predicateSha256,
  });
  return seal(data);
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: a second good collection passes without changing the workspace`, t => {
    const data = sample(reader, 'good-again');
    const cwd = setup(t, data);
    const before = files(cwd);
    check(cwd, 'good-again', result('PASS', 0));
    assert.deepEqual(files(cwd), before);
  });

  test(`${reader}: the failed capital does not implicate the passing format`, t => {
    const cwd = setup(t, sample(reader));
    const expected = result('REGRESSION', 1, losses(kenya));
    check(cwd, 'worse', expected);
    check(cwd, 'worse', expected, {
      human: `REGRESSION (1)\ncandidate ${kenya} excess-loss\ncandidate ${kenya} hard-breach\ncandidate ${kenya} new-failure\n`,
    });
  });

  test(`${reader}: an execution error leaves both Peru grades unscored`, t => {
    const cwd = setup(t, sample(reader, 'error-one'));
    check(cwd, 'error-one', result('INCOMPLETE', 3, [
      { side: 'candidate', slot: peru, code: 'unscored' },
      { side: 'candidate', slot: ids['PE.fmt'], code: 'unscored' },
    ]));
  });

  test(`${reader}: invalid run totals retain independent assertion losses`, t => {
    const data = sample(reader);
    if (reader === 'promptfoo') data.candidate.results.stats.successes = 2;
    else data.candidate.testPassed = 2;
    const cwd = setup(t, seal(data));
    check(cwd, 'worse', result('INVALID', 2, [
      { side: 'candidate', slot: null, code: 'run-passed' },
      ...losses(kenya),
    ]));
  });

  test(`${reader}: an invalid reference suppresses both performance directions`, t => {
    const cwd = setup(t, exchange(reader));
    check(cwd, 'swap', result('INVALID', 2, [
      { side: 'reference', slot: kenya, code: 'hard-breach' },
    ]));
  });

  test(`${reader}: equal totals cannot hide a new Peru failure behind a Kenya gain`, t => {
    const cwd = setup(t, approveKenya(exchange(reader)));
    check(cwd, 'swap', result('REGRESSION', 1, losses(peru), [kenya]));
  });

  test(`${reader}: an unchanged approved failure remains visible on PASS`, t => {
    const data = approveKenya(sample(reader, 'worse', 'worse'));
    data.trust.candidates[0].treatment = 'unchanged';
    const cwd = setup(t, data);
    const expected = result('PASS', 0, [], [], [kenya]);
    check(cwd, 'unchanged', expected);
    check(cwd, 'unchanged', expected, { human: `PASS (0)\noutstanding ${kenya}\n` });
  });
}

test('hostile candidate path is not reported, and absence is not a failed grade', t => {
  const cwd = setup(t, sample());
  const missing = result('INCOMPLETE', 3, [{ side: 'candidate', slot: null, code: 'missing' }]);
  check(cwd, 'worse', missing, { path: hostile });
  check(cwd, 'worse', missing, { path: hostile, human: 'INCOMPLETE (3)\ncandidate - missing\n' });
});

for (const [file, side] of [
  ['manifest.json', 'control'],
  ['policy.json', 'control'],
  ['run-good.json', 'reference'],
  ['candidate.json', 'candidate'],
]) {
  test(`${file}: even whitespace outside the protected bytes breaks binding`, t => {
    const cwd = setup(t, sample());
    appendFileSync(join(cwd, file), '\n');
    check(cwd, 'worse', fileError(side, 'binding'));
  });
}

for (const [file, side] of [['evals-trust.json', 'control'], ['run-good.json', 'reference']]) {
  test(`${file}: missing protected evidence is invalid`, t => {
    const cwd = setup(t, sample());
    rmSync(join(cwd, file));
    check(cwd, 'worse', fileError(side, 'missing'));
  });
}

test('a receipt for the same candidate bytes under another treatment does not bind', t => {
  const cwd = setup(t, sample('deepeval', 'good-again'));
  check(cwd, 'other', fileError('candidate', 'binding'));
});

for (const [name, bytes, code] of [
  ['invalid UTF-8', Buffer.from([0x22, 0xff, 0x22]), 'invalid'],
  ['duplicate decoded key', String.raw`{"name":"private","\u006eame":0}`, 'invalid'],
  ['exponent over the numeric limit', '{"score":1e65}', 'limit'],
]) {
  test(`candidate bytes with ${name} stop at one file finding even with a receipt`, t => {
    const data = sample();
    data.trust.candidates[0].sha256 = createHash('sha256').update(bytes).digest('hex');
    const cwd = setup(t, data);
    writeFileSync(join(cwd, 'candidate.json'), bytes);
    check(cwd, 'worse', fileError('candidate', code));
  });
}

test('Promptfoo injection labels never reach the public result', t => {
  const cwd = setup(t, sample('promptfoo', 'injection'));
  const expected = fileError('candidate', 'unexpected');
  check(cwd, 'injection', expected);
  check(cwd, 'injection', expected, { human: 'INVALID (2)\ncandidate - unexpected\n' });
});

test('DeepEval unknown metric names cannot publish fake slot ids or annotations', t => {
  const data = sample('deepeval', 'extra');
  const names = data.candidate.testCases[0].metricsData.map(metric => metric.name);
  const extras = names.filter(name => name !== 'Accuracy' && name !== 'Format');
  const [fakeId, annotation] = extras.map(name => JSON.stringify(name));
  data.candidate = JSON.parse(JSON.stringify(data.candidate)
    .replaceAll(fakeId, JSON.stringify('f'.repeat(32)))
    .replaceAll(annotation, JSON.stringify(hostile)));
  const cwd = setup(t, seal(data));
  const expected = fileError('candidate', 'unexpected');
  check(cwd, 'extra', expected);
  check(cwd, 'extra', expected, { human: 'INVALID (2)\ncandidate - unexpected\n' });
});
