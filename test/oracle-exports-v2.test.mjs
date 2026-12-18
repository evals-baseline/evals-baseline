import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runCli } from './support/cli-process.mjs';
import { definitionHash } from './support/decision-samples.mjs';
import { readFixtureText } from './support/fixtures.mjs';
import { capitalPlan, collectionScorers, ids } from './support/v2.mjs';

const kenya = ids['KE.cap'];
const candidate = (code, slot = null) => ({ side: 'candidate', slot, code });
const peruErrors = [candidate('unscored', ids['PE.cap']), candidate('unscored', ids['PE.fmt'])];

async function checkPair(t, pair, status, findings, outstanding = []) {
  const cwd = mkdtempSync(join(tmpdir(), 'oracle-exports-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const { manifest, policy, trust, reference, candidate } = pair;
  writeFileSync(join(cwd, 'manifest.json'), manifest);
  writeFileSync(join(cwd, 'policy.json'), policy);
  writeFileSync(join(cwd, 'evals-trust.json'), JSON.stringify(trust));
  writeFileSync(join(cwd, trust.referenceFile), reference);
  writeFileSync(join(cwd, 'candidate.json'), candidate);
  const treatment = trust.candidates[0].treatment;
  const result = await runCli(cwd, ['check', 'candidate.json', '--treatment', treatment, '--json']);
  const exit = status === 'PASS' ? 0 : 2;
  assert.equal(result.stderr, '');
  assert.equal(result.exit, exit, result.stdout);
  assert.deepEqual(JSON.parse(result.stdout), { schema: 'result/2.0', status, exit, findings, gains: [], outstanding });
}

function frozenPair(reader, weighted = false) {
  const directory = weighted ? 'promptfoo/exchange' : reader;
  const trust = JSON.parse(readFixtureText(directory, 'evals-trust.json'));
  trust.candidates = trust.candidates.filter(item => item.treatment === trust.reference.treatment);
  const reference = readFixtureText(reader, weighted ? 'run-weighted.json' : 'run-good.json');
  return {
    manifest: readFixtureText(directory, 'manifest.json'),
    policy: readFixtureText(directory, 'policy.json'),
    trust, reference, candidate: reference,
  };
}

test('promptfoo: W03 the actual weighted Kenya failure is inadmissible under an all-hard policy', async t => {
  const pair = frozenPair('promptfoo', true);
  const policy = JSON.parse(pair.policy);
  Object.assign(policy.rules.find(rule => rule.id === kenya), { class: 'hard', bound: { min: 1 } });
  policy.exceptions = [];
  pair.policy = JSON.stringify(policy);
  pair.trust.policySha256 = definitionHash(policy);
  pair.trust.approvals = [];
  await checkPair(t, pair, 'INVALID', [{ side: 'reference', slot: kenya, code: 'hard-breach' }]);
});

const accuracy = '"metric": "Accuracy", "scores": [1.0, 1.0, 1.0, 1.0], "passes": 4';
const accuracyError = '"metric": "Accuracy", "scores": [1.0, 1.0, 1.0], "passes": 3, "fails": 0, "errors": 1';
const wrongWeight = ['"accuracy": 16,', '"accuracy": 15,'];
const wrongCount = ['"accuracy": 8,', '"accuracy": 7,'];
const summaryCases = [
  ['promptfoo', 'S01', 'W', [wrongWeight], [candidate('prompt-weight')]],
  ['promptfoo', 'S02', 'W', [wrongCount], [candidate('prompt-count')]],
  ['promptfoo', 'S03', 'W', [wrongWeight, wrongCount], [candidate('prompt-count'), candidate('prompt-weight')]],
  ['promptfoo', 'S04', 'E', [['"testErrorCount": 1', '"testErrorCount": 0']], [candidate('prompt-tests-errors'), ...peruErrors]],
  ['promptfoo', 'S05', 'G', [['"successes": 4', '"successes": 3']], [candidate('run-passed')]],
  ['deepeval', 'S01', 'G', [[accuracy, accuracy.replace('[1.0', '[0.0')]], [candidate('metric-scores')]],
  ['deepeval', 'S02', 'G', [[accuracy, accuracy.replace('passes": 4', 'passes": 3')]], [candidate('metric-passed')]],
  ['deepeval', 'S03', 'G', [[accuracy, accuracy.replace('[1.0', '[0.0').replace('passes": 4', 'passes": 3')]],
    [candidate('metric-passed'), candidate('metric-scores')]],
  ['deepeval', 'S04', 'E', [[accuracyError, accuracyError.replace('errors": 1', 'errors": 0')]],
    [candidate('metric-errors'), ...peruErrors]],
  ['deepeval', 'S05', 'G', [['"testPassed": 4', '"testPassed": 3']], [candidate('run-passed')]],
];

for (const [reader, label, source, changes, findings] of summaryCases) {
  test(`${reader}: ${label} only the specified ${source} summary tokens change against the frozen reference`, async t => {
    const pair = frozenPair(reader, source === 'W');
    if (source === 'E') pair.candidate = readFixtureText(reader, 'run-error-one.json');
    for (const [before, after] of changes) {
      const edited = pair.candidate.replace(before, after);
      assert.notEqual(edited, pair.candidate, before);
      pair.candidate = edited;
    }
    pair.trust.candidates[0].treatment = label;
    pair.trust.candidates[0].sha256 = createHash('sha256').update(pair.candidate).digest('hex');
    await checkPair(t, pair, 'INVALID', findings, source === 'W' ? [kenya] : []);
  });
}

const extraIds = [9, 10, 11, 12].map(value => value.toString(16).padStart(32, '0'));
const budgetIds = [13, 14, 15, 16].map(value => value.toString(16).padStart(32, '0'));

function extraSlot(base, id, scorer, definition) {
  const metric = definition.name ?? definition.metric;
  const selector = definition.name
    ? { ...base.selector, metric: definition }
    : { ...base.selector, assertion: definition };
  const predicateSha256 = definitionHash({ scorer, version: '1', predicate: definition });
  return { ...base, id, metric, scorer, assertionId: scorer, predicateSha256, selector };
}

function directionPlan(reader) {
  const { manifest, rules } = capitalPlan(reader);
  const capitals = manifest.required.filter(slot => slot.assertionId === 'cap');
  const cost = reader === 'promptfoo';
  if (cost) manifest.required = [...capitals];
  const reviewed = cost ? rules.filter(rule => capitals.some(slot => slot.id === rule.id)) : rules;
  for (const [i, capital] of capitals.entries()) {
    const raw = cost
      ? extraSlot(capital, extraIds[i], 'raw-cost', { type: 'cost', metric: 'cost', weight: 0 })
      : extraSlot(capital, extraIds[i], 'failure-rate', { name: 'Failure rate', threshold: 0.5, strictMode: false });
    const max = cost ? 0.003 : 0.5;
    manifest.required.push(raw);
    reviewed.push({
      id: raw.id, class: 'hard', predicate: { max }, bound: { max }, direction: 'lower',
      unit: cost ? 'USD' : 'rate', range: [0, 1], allowedLoss: 0,
    });
    if (cost) {
      const bit = { type: 'cost', threshold: 0.003, metric: 'within-budget' };
      manifest.required.push(extraSlot(capital, budgetIds[i], 'within-budget', bit));
      reviewed.push({ ...rules.find(rule => rule.id === capital.id), id: budgetIds[i] });
    }
  }
  return { manifest, rules: reviewed };
}

function directionPair(reader, file, sha256) {
  const { manifest, rules } = directionPlan(reader);
  const manifestSha256 = definitionHash(manifest);
  const policy = {
    schema: 'policy/2.0', manifestSha256, referenceSha256: sha256, referenceTreatment: 'direction', rules, exceptions: [],
  };
  const receipt = { sha256, treatment: 'direction', profile: manifest.profile, scorers: collectionScorers(manifest), errors: [] };
  const trust = {
    schema: 'trust/2.0', manifestSha256, policySha256: definitionHash(policy), referenceFile: 'reference.json',
    reference: receipt, candidates: [receipt], approvals: [],
  };
  const reference = readFixtureText(reader, file);
  return { manifest: JSON.stringify(manifest), policy: JSON.stringify(policy), trust, reference, candidate: reference };
}

test('promptfoo: Z01 zero-weight cost is unsupported on both sides, not corrupt arithmetic', async t => {
  const pair = directionPair('promptfoo', 'direction/run-cost.json', '6e5dffb9b76340dee2d869a2d5d86b151b4b9726e50e4447b12b332f843b404d');
  const findings = ['candidate', 'reference'].flatMap(side =>
    [null, ...extraIds].map(slot => ({ side, slot, code: 'unsupported' })));
  await checkPair(t, pair, 'INVALID', findings);
});

test('deepeval: Z01 four successful zero failure rates satisfy the explicit lower ceiling', async t => {
  const pair = directionPair('deepeval', 'run-inverted.json', '78e8e0c18136adaf32e87d5e46814af55a62c29f021c488f4efe5ee07623e671');
  await checkPair(t, pair, 'PASS', []);
});
