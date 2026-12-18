import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { runCli } from './support/cli-process.mjs';
import { ids, sample, seal, workspace } from './support/v2.mjs';

const hostile = [
  'private-key "\\ : $& %0A', '\n::error::forged\r\n##[stop-commands]secret',
  '\u001b[31m\t\b\u007f\u0085\u009b\u2028\u2029', '\u0301\u200b\u202e\u2066\ufeff\ue000',
  '\u2800\ufffc\u{13441}\u{13442}\u{16fe4}\u{11d45}\u{11d97}\u{e0061}',
  '\nPASS (0)\ngain ffffffffffffffffffffffffffffffff',
].join('');
const slot = ids['KE.cap'];
const regression = {
  schema: 'result/2.0', status: 'REGRESSION', exit: 1,
  findings: [
    { side: 'candidate', slot, code: 'excess-loss' },
    { side: 'candidate', slot, code: 'hard-breach' },
    { side: 'candidate', slot, code: 'new-failure' },
  ],
  gains: [], outstanding: [],
};
const human = `REGRESSION (1)\ncandidate ${slot} excess-loss\ncandidate ${slot} hard-breach\ncandidate ${slot} new-failure\n`;

function setup(t, data) {
  const cwd = workspace(data);
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

function hostileNames(reader) {
  const metric = reader === 'promptfoo' ? 'accuracy' : 'Accuracy';
  const native = JSON.stringify(sample(reader));
  const data = JSON.parse(native.replaceAll(JSON.stringify(metric), () => JSON.stringify(`${hostile}\0metric`)));
  data.manifest.suite = hostile;
  data.trust.candidates[0].treatment = hostile;
  for (const item of data.manifest.required) {
    item.subject = hostile;
    item.scorer += hostile;
  }
  if (reader === 'promptfoo') {
    for (const row of data.candidate.results.results) {
      row.response.output = hostile;
      row.gradingResult.reason = hostile;
    }
  } else {
    for (const row of data.candidate.testCases) {
      row.actualOutput = hostile;
      row.name = `${row.name}${hostile}`;
    }
  }
  return seal(data);
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: even reviewed labels, reasons, treatment and metric names cannot inject output`, async t => {
    const cwd = setup(t, hostileNames(reader));
    const filename = 'private proof 1234567890.json';
    renameSync(join(cwd, 'candidate.json'), join(cwd, filename));
    const check = ['check', filename, '--treatment', hostile];
    assert.deepEqual(await runCli(cwd, check), { exit: 1, stdout: human, stderr: '' });
    assert.deepEqual(await runCli(cwd, [...check, '--json']), {
      exit: 1, stdout: `${JSON.stringify(regression)}\n`, stderr: '',
    });
  });
}

test('record quotes a hostile treatment only inside the proposal and does not promote it', async t => {
  const data = hostileNames('deepeval');
  const cwd = setup(t, data);
  writeFileSync(join(cwd, 'rules.json'), JSON.stringify(data.policy.rules));
  const record = ['record', 'run-good.json', '--treatment', hostile];
  assert.deepEqual(await runCli(cwd, record), { exit: 0, stdout: 'PROPOSED\n', stderr: '' });
  const bytes = readFileSync(join(cwd, 'policy.proposed.json'));
  assert.deepEqual(JSON.parse(bytes), { ...data.policy, referenceTreatment: hostile });
  assert.deepEqual(await runCli(cwd, record), {
    exit: 2, stdout: '', stderr: 'evals-baseline: cannot create proposal\n',
  });
  assert.deepEqual(readFileSync(join(cwd, 'policy.proposed.json')), bytes);
  const check = ['check', 'candidate.json', '--treatment', hostile];
  assert.deepEqual(await runCli(cwd, check), { exit: 1, stdout: human, stderr: '' });
});

test('a malformed native key never reaches a parser diagnostic, even with a matching receipt', async t => {
  const data = sample('promptfoo');
  const key = JSON.stringify(hostile);
  const bytes = `{"metadata":{${key}:1,${key}:2}}`;
  data.trust.candidates[0].sha256 = createHash('sha256').update(bytes).digest('hex');
  const cwd = setup(t, data);
  writeFileSync(join(cwd, 'candidate.json'), bytes);
  assert.deepEqual(await runCli(cwd, ['check', 'candidate.json', '--treatment', 'worse']), {
    exit: 2, stdout: 'INVALID (2)\ncandidate - invalid\n', stderr: '',
  });
});

const aggregate = {
  spec: '1.0', source: { tool: 'promptfoo', toolVersion: '0.125.1', shape: 'promptfoo-results-3' },
  recordedAt: '2026-09-02T09:00:00.000Z', cases: { count: 4, digest: 'e6c6ecf167ab' },
  metrics: {
    'agent :: accuracy': { value: 1, samples: 4, tolerance: 0 },
    'agent :: format': { value: 1, samples: 4, tolerance: 0 },
  },
};

test('an aggregate snapshot is not a policy even if protected by an exact digest', async t => {
  const data = sample('promptfoo', 'good-again');
  data.policy = aggregate;
  data.trust.policySha256 = createHash('sha256').update(JSON.stringify(aggregate)).digest('hex');
  const cwd = setup(t, data);
  const check = ['check', 'candidate.json', '--treatment', 'good-again'];
  assert.deepEqual(await runCli(cwd, check), { exit: 2, stdout: 'INVALID (2)\ncontrol - invalid\n', stderr: '' });
  renameSync(join(cwd, 'policy.json'), join(cwd, 'evals-baseline.json'));
  assert.deepEqual(await runCli(cwd, check), { exit: 2, stdout: 'INVALID (2)\ncontrol - missing\n', stderr: '' });
});
