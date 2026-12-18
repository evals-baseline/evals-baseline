import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ids, sample, seal, workspace } from '../support/v2.mjs';
import { ROOT, runNode, scratchDirectory } from './support.mjs';

const script = join(ROOT, 'dist', 'action.mjs');
const losses = slot => ['excess-loss', 'hard-breach', 'new-failure'].map(code => ({ side: 'candidate', slot, code }));

function assertDecision(t, data, status, exit, findings, annotations) {
  const cwd = workspace(data);
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const output = join(scratchDirectory(t, 'outputs'), 'result');
  writeFileSync(output, 'earlier=value\n');
  const env = {
    INPUT_CANDIDATE: 'candidate.json',
    INPUT_TREATMENT: data.trust.candidates[0].treatment,
    INPUT_STRICT: 'false',
    GITHUB_OUTPUT: output,
  };
  const action = runNode([script], { cwd, env });
  assert.equal(action.code, exit);
  assert.equal(action.stderr, '');
  assert.equal(action.stdout, annotations);
  const result = { schema: 'result/2.0', status, exit, findings, gains: [], outstanding: [] };
  assert.equal(readFileSync(output, 'utf8'), `earlier=value\nstatus=${status}\nexit-code=${exit}\nresult=${JSON.stringify(result)}\n`);
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader} regressions cannot become warnings or disappear when strict mode is disabled`, t => {
    const slot = ids['KE.cap'];
    const annotations = `::error::candidate ${slot} excess-loss\n::error::candidate ${slot} hard-breach\n::error::candidate ${slot} new-failure\n`;
    assertDecision(t, sample(reader), 'REGRESSION', 1, losses(slot), annotations);
  });

  test(`${reader} missing evidence reports reviewed ids without any producer error text`, t => {
    const slots = [ids['PE.cap'], ids['PE.fmt']];
    const findings = slots.map(slot => ({ side: 'candidate', slot, code: 'unscored' }));
    const annotations = `::error::candidate ${slots[0]} unscored\n::error::candidate ${slots[1]} unscored\n`;
    assertDecision(t, sample(reader, 'error-one'), 'INCOMPLETE', 3, findings, annotations);
  });
}

test('a report carrying runner commands cannot inject output entries or workflow commands', t => {
  const findings = [{ side: 'candidate', slot: null, code: 'unexpected' }];
  assertDecision(t, sample('promptfoo', 'injection'), 'INVALID', 2, findings, '::error::candidate - unexpected\n');
});

test('four authenticated hard losses produce ten errors and a notice, with all twelve findings in the output', t => {
  const data = sample('deepeval', 'good-again');
  for (const row of data.candidate.testCases) {
    row.success = false;
    const accuracy = row.metricsData.find(metric => metric.name === 'Accuracy');
    accuracy.success = false;
    accuracy.score = 0;
  }
  const summary = data.candidate.metricsScores.find(metric => metric.metric === 'Accuracy');
  summary.scores.fill(0);
  summary.passes = 0;
  summary.fails = 4;
  data.candidate.testPassed = 0;
  data.candidate.testFailed = 4;
  const findings = ['KE.cap', 'FR.cap', 'JP.cap', 'PE.cap'].flatMap(key => losses(ids[key]));
  const annotations = findings.slice(0, 10).map(({ slot, code }) => `::error::candidate ${slot} ${code}\n`).join('')
    + '::notice::Additional findings omitted. See the result output.\n';
  assertDecision(t, seal(data), 'REGRESSION', 1, findings, annotations);
});
