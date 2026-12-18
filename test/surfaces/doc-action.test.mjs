import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACTION_PAGE, appended, planted, real, withoutDocument } from './doc-fixtures.mjs';
import { actionProblems } from './doc-rules-action.mjs';
import { docProblems } from './doc-rules.mjs';

const page = real.documents[ACTION_PAGE];
const problems = (text, metadata = real.actionYml) => actionProblems(text, metadata);

test('the Action page documents the checked metadata, trusted job and verified distribution', () => {
  assert.deepEqual(problems(page), []);
  assert.ok(docProblems(withoutDocument(ACTION_PAGE)).some(problem => problem.includes(`there is no ${ACTION_PAGE}`)));
});

for (const [from, to, issue] of [
  ['node24', 'node20', 'expected runs.using'],
  ['required: true', 'required: false', 'inputs.candidate must be required'],
  ['  treatment:', '  tolerances:', 'missing inputs.treatment'],
  ['  result:', '  report:', 'missing outputs.result'],
  ['  candidate:', '  candidate:\n    default: foo', 'unexpected inputs.candidate.default'],
]) {
  test(`changing action.yml must not silently change the guide contract: ${to}`, () => {
    const metadata = real.actionYml.replace(from, to);
    assert.notEqual(metadata, real.actionYml);
    const errors = problems(page, metadata);
    assert.equal(errors.length, 1);
    assert.ok(errors[0].includes(issue), errors[0]);
  });
}

for (const [from, to, expected] of [
  ['| Input | Default | Meaning |', '| Input | Required | Meaning |', 'input table'],
  ['| `candidate` | none, required |', '| `candidate` | candidate.json |', 'input table'],
  ['| `treatment` |', '| `candidate` |', 'input table'],
  ['| `treatment` |', '| `control` | none, required | Rules |\n| `treatment` |', 'input table'],
  ['| `result` |', '| `message` |', 'output table'],
  ['| `exit-code` |', '| `status` |', 'output table'],
  ['| `status` |', '| `detail` | Extra |\n| `status` |', 'output table'],
  ['`0`, `1`, `2` or `3`', '`0`, `1`, `3` or `2`', 'output table'],
  ['uses `node24`', 'uses `node22`', 'runner runtime'],
  ['2.327.1', '2.300.0', 'runner runtime'],
  ['on: workflow_dispatch', 'on: pull_request_target', 'trusted workflow'],
  ['  contents: read', '  contents: write', 'trusted workflow'],
  ['  compare:\n    runs-on:', '  compare:\n    if: github.ref == \'refs/heads/main\'\n    runs-on:', 'trusted workflow'],
  ['test "$GITHUB_REF" = refs/heads/main', 'true', 'trusted workflow'],
  ['actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', 'actions/checkout@main', 'trusted workflow'],
  ['ref: ${{ github.sha }}', 'ref: main', 'trusted workflow'],
  ['persist-credentials: false', 'persist-credentials: true', 'trusted workflow'],
  ['- id: compare', '- id: compare\n        continue-on-error: true', 'trusted workflow'],
  ['          candidate: candidate.json', '          candidate: ${{ inputs.path }}', 'trusted workflow'],
  ['          treatment: prompt-b', '          treatment: ${{ inputs.treatment }}', 'trusted workflow'],
  ['          treatment: prompt-b', '        treatment: prompt-b', 'trusted workflow'],
  ['- id: verify', '- id: verify\n        continue-on-error: true', 'trusted workflow'],
  ['if: ${{ !cancelled() }}', 'if: success()', 'trusted workflow'],
  ['OUTCOME: ${{ steps.compare.outcome }}', 'OUTCOME: ${{ steps.compare.conclusion }}', 'trusted workflow'],
  ['CONCLUSION: ${{ steps.compare.conclusion }}', 'CONCLUSION: success', 'trusted workflow'],
  ['STATUS: ${{ steps.compare.outputs.status }}', 'STATUS: PASS', 'trusted workflow'],
  ['CODE: ${{ steps.compare.outputs.exit-code }}', 'CODE: ${{ steps.compare.outputs.code }}', 'trusted workflow'],
  ["steps.compare.outcome == 'success' &&", '', 'trusted workflow'],
  ["steps.compare.conclusion == 'success' &&", '', 'trusted workflow'],
  ["steps.compare.outputs.status == 'PASS' &&", '', 'trusted workflow'],
  ["steps.compare.outputs.exit-code == '0' &&", '', 'trusted workflow'],
  ["steps.compare.outputs.result || ''", "steps.compare.outputs.status || ''", 'trusted workflow'],
  [' = process.env;', ' = ${{ steps.compare.outputs.result }};', 'trusted workflow'],
  ['verified: ${{ steps.verify.outputs.verified }}', "verified: '1'", 'trusted workflow'],
  ['needs: compare', 'needs: collect', 'trusted workflow'],
  ["needs.compare.result == 'success' &&", 'always() &&', 'trusted workflow'],
  [" && needs.compare.outputs.verified == '1'", '', 'trusted workflow'],
  ['Promptfoo normally exits 100', 'Promptfoo normally exits 1', 'evaluation failures'],
  ['`PROMPTFOO_FAILED_TEST_EXIT_CODE` to `0`', '`PROMPTFOO_FAILED_TEST_EXIT_CODE` to `1`', 'evaluation failures'],
  ['**only for the Promptfoo evaluation**', 'for the comparison', 'evaluation failures'],
  ['at most ten error annotations', 'one annotation per finding', 'Action output limits'],
  ['writes outputs through the runner\'s `GITHUB_OUTPUT`', 'writes outputs to stdout', 'Action output limits'],
  ['`shasum -a 256 evals-baseline.mjs`', '`shasum -a 1 evals-baseline.mjs`', 'download verification'],
  ['generated["dist/evals-baseline.mjs"]', 'generated["dist/action.mjs"]', 'download verification'],
  ['**independently reviewed**', 'downloaded', 'download verification'],
  ['Stop on a mismatch.', 'Run anyway.', 'download verification'],
  ['node evals-baseline.mjs', 'node copy.mjs', 'standalone invocation'],
]) {
  test(`reject drift in ${expected}: ${to}`, () => {
    const text = planted(ACTION_PAGE, from, to).documents[ACTION_PAGE];
    assert.deepEqual(problems(text), [`${ACTION_PAGE}: ${expected}`]);
  });
}

for (const file of ['evals-baseline.mjs', 'manifest.json']) {
  test(`the raw URL must select dist/${file} from the reviewed repository`, () => {
    const text = planted(ACTION_PAGE, `/dist/${file}\``, `/dist/${file}.bak\``).documents[ACTION_PAGE];
    assert.deepEqual(problems(text), [`${ACTION_PAGE}: download URLs`]);
  });
}

test('a second workflow cannot silently grant write access', () => {
  const altered = appended(ACTION_PAGE, '\n~~~yml\npermissions: write-all\n~~~\n').documents[ACTION_PAGE];
  assert.deepEqual(problems(altered), [`${ACTION_PAGE}: trusted workflow`]);
});
