import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { deriveControls } from '../fixtures/suites/derive-controls-data.mjs';
import { fixturePath, readFixtureText, repositoryRoot } from './support/fixtures.mjs';

const kenya = '00000000000000000000000000000001';
const peru = '00000000000000000000000000000007';
const formats = [2, 4, 6, 8].map(n => String(n).padStart(32, '0'));
const outcomes = { PASS: 0, REGRESSION: 1, INVALID: 2, INCOMPLETE: 3 };
const controls = ['manifest.json', 'rules.json', 'policy.json', 'evals-trust.json'];

function candidate(slot, code) {
  return { side: 'candidate', slot, code };
}

function losses(slot) {
  return ['excess-loss', 'hard-breach', 'new-failure'].map(code => candidate(slot, code));
}

function expectCheck(directory, file, treatment, status, findings = [], gains = [], outstanding = []) {
  const exit = outcomes[status];
  const command = [join(repositoryRoot, 'src', 'cli.mjs'), 'check', file, '--treatment', treatment, '--json'];
  const child = spawnSync(process.execPath, command, { cwd: fixturePath(directory), env: {}, encoding: 'utf8', timeout: 5000 });
  if (child.error) throw child.error;
  assert.equal(child.stderr, '');
  assert.equal(child.status, exit, child.stdout);
  assert.deepEqual(JSON.parse(child.stdout), { schema: 'result/2.0', status, exit, findings, gains, outstanding });
}

function read(directory, file) {
  return JSON.parse(readFixtureText(directory, file));
}

const readers = ['promptfoo', 'deepeval'];

test('public controls and edited examples reproduce byte for byte from the frozen exports', () => {
  const files = deriveControls();
  const expected = readers.flatMap(reader => [
    ...controls.map(file => `${reader}/${file}`),
    ...[...controls, 'reference.json', 'candidate.json'].map(file => `${reader}/exchange/${file}`),
  ]);
  assert.deepEqual([...files.keys()].sort(), expected.sort());
  for (const [path, text] of files) assert.deepEqual(readFileSync(fixturePath(path)), Buffer.from(text), path);
});

for (const reader of readers) {
  const promptfoo = reader === 'promptfoo';
  const missingKenya = [candidate(kenya, 'missing'), candidate(formats[0], 'missing')];
  const cases = [
    ['good', 'PASS'],
    ['good-again', 'PASS'],
    ['worse', 'REGRESSION', losses(kenya)],
    ['error-one', 'INCOMPLETE', [candidate(peru, 'unscored'), candidate(formats[3], 'unscored')]],
    ['nometric', 'INCOMPLETE', formats.map(id => candidate(id, 'missing'))],
    [promptfoo ? '3tests' : 'drop-one', 'INCOMPLETE', missingKenya],
    [promptfoo ? 'swapped' : 'swap', 'INVALID', [candidate(null, 'unexpected'), ...missingKenya]],
    ['extra', 'INVALID', [candidate(null, 'unexpected')]],
  ];

  for (const [treatment, status, findings] of cases) {
    test(`${reader}: checked-in run-${treatment}.json yields ${status}`, () => {
      expectCheck(reader, `run-${treatment}.json`, treatment, status, findings);
    });
  }

  const exchange = `${reader}/exchange`;
  test(`${reader}: local receipts permit exactly the documented native treatments`, () => {
    const trust = read(reader, 'evals-trust.json');
    assert.equal(trust.referenceFile, 'run-good.json');
    assert.deepEqual(trust.candidates.map(item => item.treatment).sort(), cases.map(([name]) => name).sort());
    assert.deepEqual(read(reader, 'policy.json').rules, read(reader, 'rules.json'));
    assert.deepEqual(trust.approvals, []);
  });

  test(`${reader}: exchange keeps an unedited reference and only approves Kenya's capital`, () => {
    const parent = promptfoo ? 'run-weighted.json' : 'run-worse.json';
    assert.equal(readFixtureText(exchange, 'reference.json'), readFixtureText(reader, parent));
    const trust = read(exchange, 'evals-trust.json');
    assert.deepEqual(trust.approvals.map(item => item.id), [kenya]);
    assert.deepEqual(read(exchange, 'policy.json').rules, read(exchange, 'rules.json'));
    expectCheck(exchange, 'reference.json', 'reference', 'PASS', [], [], [kenya]);
  });

  test(`${reader}: identical totals hide a gain in Kenya and a hard regression in Peru`, () => {
    const reference = read(exchange, 'reference.json');
    const derived = read(exchange, 'candidate.json');
    if (promptfoo) {
      assert.deepEqual(derived.config.providers[0].config.answers, { Peru: 'Quito' });
      for (const run of [reference, derived]) {
        const { metrics } = run.results.prompts[0];
        assert.deepEqual([metrics.namedScores.accuracy, metrics.namedScoresCount.accuracy, metrics.namedScoreWeights.accuracy], [15, 8, 16]);
      }
      const outputs = derived.results.results.map(row => [row.vars.country, row.response.output]);
      assert.deepEqual(Object.fromEntries(outputs), { France: 'Paris', Japan: 'Tokyo', Peru: 'Quito', Kenya: 'Nairobi' });
    } else {
      for (const run of [reference, derived]) {
        const metric = run.metricsScores.find(item => item.metric === 'Accuracy');
        assert.deepEqual([metric.passes, metric.fails, metric.scores.length], [3, 1, 4]);
      }
      const outputs = derived.testCases.map(row => [row.input, row.actualOutput]);
      assert.deepEqual(Object.fromEntries(outputs), { France: 'Paris', Japan: 'Tokyo', Peru: 'Quito', Kenya: 'Nairobi' });
    }
    expectCheck(exchange, 'candidate.json', 'swap', 'REGRESSION', losses(peru), [kenya]);
  });
}
