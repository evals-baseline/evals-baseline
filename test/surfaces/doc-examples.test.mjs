import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { approve, expectDecision, numeric } from '../support/decision-samples.mjs';
import { ids } from '../support/v2.mjs';
import { BASELINE_PAGE, README, WHY_PAGE } from './doc-constants.mjs';
import { everywhere, planted, real } from './doc-fixtures.mjs';
import { averageProblems, corpusProblems, numericRule, replayProblems, workedScores } from './doc-measurements.mjs';
import { ROOT, runNode, scratchDirectory } from './support.mjs';

const { documents } = real;
const vectors = JSON.parse(readFileSync(join(ROOT, 'fixtures/vectors.json'), 'utf8')).vectors;
const readers = ['promptfoo', 'deepeval'];
const slot = ids['KE.cap'];
const loss = { side: 'candidate', slot, code: 'excess-loss' };
const failure = { side: 'candidate', slot, code: 'new-failure' };
const exchange = (reader, side) => JSON.parse(readFileSync(join(ROOT, 'fixtures', reader, 'exchange', `${side}.json`), 'utf8'));

test('the reported replay separates commands, program executions and reader scenarios', () => {
  assert.deepEqual(corpusProblems(documents[WHY_PAGE], vectors), []);
});

for (const [from, to, issue] of [
  ['matched all 59 vectors', 'expects all 59 vectors', 'executions'],
  ['59 vectors', '159 vectors', 'executions'],
  ['159 executions', '59 executions', 'executions'],
  ['59 package, 59 standalone and 41 Action', '41 package, 59 standalone and 59 Action', 'executions'],
  ['23 distinct reader cases', '59 distinct reader cases', 'reader cases'],
  ['11 Promptfoo and 12 DeepEval', '12 Promptfoo and 11 DeepEval', 'reader cases'],
  ['4/4 statuses and 4/4 exact results', '8/8 statuses and 8/8 exact results', 'subset matches'],
  ['Both readers matched', 'Both readers could match', 'subset matches'],
]) {
  test(`the published corpus figures reject ${to}`, () => {
    const guide = planted(WHY_PAGE, from, to).documents[WHY_PAGE];
    assert.deepEqual(corpusProblems(guide, vectors), [issue]);
  });
}

test('a new control-only command increases executions without changing the reader count', () => {
  const control = vectors.find(row => row.argv[0] === 'check' && row.covers.includes('control'));
  assert.ok(control);
  const changed = [...vectors, { ...control, id: 'other-control', scenario: 'other-control' }];
  assert.deepEqual(corpusProblems(documents[WHY_PAGE], changed), ['executions']);
});

test('the replay denominator counts cases, not formats, and both readers have the diagnoses in the guide', () => {
  assert.deepEqual(replayProblems(documents, vectors), []);
});

for (const [page, from, to, issue] of [
  [README, '| Promptfoo 0.125.1 | 4/4 | 4/4 |', '| Promptfoo 0.125.1 | 8/8 | 8/8 |', 'reader comparison'],
  [README, '| DeepEval 4.3.3 | 4/4 | 4/4 |', '| DeepEval 4.3.3 | 4/4 | 3/4 |', 'reader comparison'],
  [WHY_PAGE, 'REGRESSION (1)', 'INVALID (2)', 'case diagnoses'],
  [WHY_PAGE, 'No slot: `unexpected`', 'No slot: `missing`', 'case diagnoses'],
  [WHY_PAGE, 'Kenya capital: `excess-loss`', 'Peru capital: `excess-loss`', 'case diagnoses'],
]) {
  test(`rejects a misleading ${issue}: ${to}`, () => {
    assert.deepEqual(replayProblems(planted(page, from, to).documents, vectors), [issue]);
  });
}

for (const [name, change] of [
  ['missing case', () => []],
  ['duplicate case', row => [row, row]],
  ['a gain that the reader was not told about', row => [{ ...row, result: { ...row.result, gains: [slot] } }]],
  ['an unexpected outstanding approval', row => [{ ...row, result: { ...row.result, outstanding: [slot] } }]],
  ['different exit', row => [{ ...row, code: 2 }]],
  ['same label but a different treatment', row => [{ ...row, argv: ['check', 'run-worse.json', '--treatment', 'good'] }]],
  ['same result but incomplete human text', row => [{ ...row, stdout: 'REGRESSION (1)\n' }]],
  ['wrong finding despite correct exit', row => [{ ...row, result: { ...row.result, findings: [loss] } }]],
]) {
  test(`the summary must not count ${name} as an exact match`, () => {
    const id = 'deepeval-worse-human';
    assert.ok(vectors.some(row => row.id === id));
    const mutated = vectors.flatMap(row => row.id === id ? change(row) : row);
    assert.deepEqual(replayProblems(documents, mutated), [id]);
  });
}

for (const reader of readers) {
  for (const scenario of ['good', 'worse', 'absent', 'extra']) {
    const id = `${reader}-${scenario}-json`;
    test(`${id}: both formats and every local program reproduce the counted case on the reader's actual files`, t => {
      const cwd = join(ROOT, 'fixtures', reader);
      const row = vectors.find(item => item.id === id);
      const human = vectors.find(item => item.id === `${reader}-${scenario}-human`);
      for (const example of [human, row]) {
        assert.equal(example.argv[0], 'check');
        for (const file of ['src/cli.mjs', 'dist/evals-baseline.mjs']) {
          const child = runNode([join(ROOT, file), ...example.argv], { cwd });
          assert.equal(child.code, row.result.exit, child.output);
          assert.equal(child.stderr, '');
          assert.equal(child.stdout, example.stdout, `${file} ${example.id}`);
        }
      }
      const output = join(scratchDirectory(t, 'measure'), 'step');
      writeFileSync(output, '');
      const env = { INPUT_CANDIDATE: row.argv[1], INPUT_TREATMENT: row.argv[3], GITHUB_OUTPUT: output };
      const action = runNode([join(ROOT, 'dist/action.mjs')], { cwd, env });
      assert.equal(action.code, row.result.exit, action.output);
      assert.equal(action.stderr, '');
      const full = `status=${row.result.status}\nexit-code=${row.result.exit}\nresult=${JSON.stringify(row.result)}\n`;
      assert.equal(readFileSync(output, 'utf8'), full);
    });
  }

  for (const side of ['reference', 'candidate']) {
    test(`${reader} ${side}: compute the published scores from each grade, not the native summary`, () => {
      const report = exchange(reader, side);
      assert.deepEqual(averageProblems(documents, reader, side, report), []);
      if (reader === 'promptfoo') {
        report.results.results[0].gradingResult.componentResults.find(grade => grade.assertion.weight === 3).assertion.weight = 2;
      } else {
        report.testCases[0].metricsData.find(metric => metric.name === 'Accuracy').score = 0.5;
      }
      assert.ok(averageProblems(documents, reader, side, report).includes('accuracy calculation'));
    });
  }
}

for (const [page, reader, from, to] of [
  [README, 'promptfoo', '**15/16**', '**7/8**'],
  [WHY_PAGE, 'promptfoo', '3 + 4 × 3 = 15', '4 + 4 × 3 = 16'],
  [WHY_PAGE, 'deepeval', '3/4 = 75%', '3/4 = 80%'],
  [WHY_PAGE, 'deepeval', '**8 checks**', '**12 checks**'],
  [WHY_PAGE, 'deepeval', 'average at least 75%?', 'average above 75%?'],
]) {
  test(`the printed numerator, denominator, percentage and sample size must match the export: ${from}`, () => {
    const changed = planted(page, from, to).documents;
    assert.ok(averageProblems(changed, reader, 'candidate', exchange(reader, 'candidate')).includes('published arithmetic'));
  });
}

test('changing a failing country while preserving the average contradicts the example table', () => {
  const report = exchange('deepeval', 'candidate');
  const peru = report.testCases.find(row => row.input === 'Peru');
  const kenya = report.testCases.find(row => row.input === 'Kenya');
  [peru.metricsData, kenya.metricsData] = [kenya.metricsData, peru.metricsData];
  assert.deepEqual(averageProblems(documents, 'deepeval', 'candidate', report), ['capital exchange']);
});

test('a stable average does not excuse reporting the wrong answer or failing country', () => {
  const report = exchange('deepeval', 'candidate');
  const changed = planted(README, 'Quito · **new failure**', 'Lima · **new failure**').documents;
  assert.ok(averageProblems(changed, 'deepeval', 'candidate', report).includes('capital exchange'));
});

test('the numeric policy in the guide is a complete noncritical ratio rule, not a Boolean capital rule', () => {
  const rule = numericRule(documents);
  assert.match(rule.id, /^[a-f0-9]{32}$/);
  assert.deepEqual(rule, {
    id: rule.id, class: 'noncritical', unit: 'ratio', range: [0, 1], predicate: { min: 0.80 },
    direction: 'higher', bound: { min: 0.60 }, allowedLoss: 20_000,
  });
  assert.throws(() => numericRule(everywhere(BASELINE_PAGE, '"allowedLoss": 20000', '"allowedLoss": 0, "allowedLoss": 20000').documents), /invalid/iu);
});

const examples = [
  ['0.90', '0.88', 'PASS', []],
  ['0.90', '0.879999', 'REGRESSION', [loss]],
  ['0.80', '0.79', 'REGRESSION', [failure]],
  ['0.80', '0.7999996', 'REGRESSION', [failure]],
];

test('every printed threshold case uses the documented numeric rule with the real verifier and comparison', () => {
  const { id, ...rule } = numericRule(documents);
  const rows = workedScores(documents);
  assert.deepEqual(rows, examples.map(([from, to, status]) => [from, to, status]));
  for (const [index, [from, to, status]] of rows.entries()) {
    const data = numeric('deepeval', 'H', [from, true], [to, Number(to) >= rule.predicate.min], rule);
    expectDecision(data, status, { findings: examples[index][3] });
  }
});

test('the example ceiling, change in milliseconds and raw threshold use the lower-is-better direction', () => {
  for (const [from, to, pass, status, findings] of [
    ['90', '100', true, 'PASS', []],
    ['90', '100.000001', true, 'REGRESSION', [loss]],
    ['110', '111', false, 'REGRESSION', [failure]],
  ]) {
    const data = numeric('promptfoo', 'L', [from, true], [to, pass], {
      unit: 'ms', direction: 'lower', predicate: { max: 110 }, bound: { max: 120 }, allowedLoss: 10_000_000,
    });
    expectDecision(data, status, { findings });
  }
});

test('the approved reference in the guide keeps zero loss allowance until reviewers promote its fix', () => {
  const { id, ...rule } = numericRule(documents);
  for (const [to, verdict, status, result] of [
    ['0.69', false, 'REGRESSION', { findings: [loss], outstanding: [slot] }],
    ['0.75', false, 'PASS', { gains: [slot], outstanding: [slot] }],
    ['0.85', true, 'PASS', { gains: [slot] }],
  ]) {
    const data = numeric('deepeval', 'H', ['0.70', false], [to, verdict], rule);
    approve(data, slot);
    expectDecision(data, status, result);
  }
});
