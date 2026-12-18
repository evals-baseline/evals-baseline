import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ACTION_PAGE, BASELINE_PAGE, CONTRIBUTING, EXIT_PAGE, README, REPORT_PAGE, SECURITY, SITUATIONS_PAGE, WHY_PAGE,
} from './doc-constants.mjs';
import { contentProblems } from './doc-content.mjs';
import { everywhere, planted, real } from './doc-fixtures.mjs';

const { documents } = real;

test('the guides describe collection, approval, privacy, review and fail-closed operation at the point of use', () => {
  assert.deepEqual(contentProblems(documents), []);
});

for (const [page, issue, from, to] of [
  [README, 'example', '**Expect exit 1.**', '**Expect exit 0.**'],
  [README, 'example', 'not proof of a live collection', 'proof of a live collection'],
  [README, 'trust', 'may supply report bytes only', 'may supply report bytes and trust files'],
  [README, 'trust', 'It must not choose', 'It must choose'],
  [README, 'approval', 'A reviewer approves', 'The candidate approves'],
  [README, 'migration', 'Collect a fresh reference', 'Reuse the aggregate reference'],
  [README, 'local scope', 'opens no network connection', 'uploads the reports'],
  [README, 'replay', 'matched all four statuses', 'expect all four statuses'],
  [README, 'denominator', 'once per reader,', 'once per run,'],
  [README, 'denominator', 'one case per status per reader', 'one case per surface'],
  [README, 'denominator', 'every finding, gain and outstanding ID', 'just the status line'],
  [README, 'replay', 'not model quality or a hosted runner', 'and proves model quality'],
  [README, 'report identity', 'The `01` gain', 'The `07` gain'],
  [README, 'status priority', 'the first row wins', 'the last row wins'],
  [README, 'standalone invocation', 'node evals-baseline.mjs', 'node wrong.mjs'],
  [README, 'local invocation', './node_modules/.bin/evals-baseline --version', './node_modules/.bin/evals-baseline --help'],
  [README, 'local invocation', './node_modules/.bin/evals-baseline', './node_modules/.bin/wrong'],
  [README, 'local invocation', 'node_modules/evals-baseline/fixtures/', 'examples/'],
  [README, 'replay', 'node build/parity.mjs', 'node build/parity.js'],
  [WHY_PAGE, 'replay', 'node build/parity.mjs', 'node build/measure.mjs'],
  [CONTRIBUTING, 'repository commands', 'node --test test/examples-v2.test.mjs', 'node --test test/legacy.test.mjs'],
  [CONTRIBUTING, 'repository commands', 'npm run build -- --check', 'npm run build --check'],
  [CONTRIBUTING, 'repository commands', 'npm run guards', 'npm run parity'],
  [BASELINE_PAGE, 'native readers', 'promptfoo eval --output results.json', 'promptfoo eval --output results.csv'],
  [BASELINE_PAGE, 'native readers', 'DEEPEVAL_RESULTS_FOLDER=./runs', 'RESULTS_FOLDER=./runs'],
  [BASELINE_PAGE, 'native readers', 'Use the same reader profile', 'Use a different reader profile'],
  [BASELINE_PAGE, 'protected collection', 'independently, don\'t use the result', 'independently, use the result'],
  [BASELINE_PAGE, 'protected collection', 'just the intended collection\'s receipt', 'all receipts'],
  [BASELINE_PAGE, 'receipt scope', 'including diagnostics', 'except diagnostics'],
  [BASELINE_PAGE, 'receipt scope', 'It cannot make a dishonest observation true.', 'It proves the collector ran honestly.'],
  [BASELINE_PAGE, 'proposal', '**not** that the reference', 'including that the reference'],
  [BASELINE_PAGE, 'approval', 'A copied review ID is not approval.', 'A copied review ID is sufficient.'],
  [BASELINE_PAGE, 'approval', 'never retires the exception', 'retires the exception'],
  [BASELINE_PAGE, 'precision', 'ties toward positive infinity', 'ties away from zero'],
  [BASELINE_PAGE, 'precision', 'round each score separately', 'round the difference'],
  [BASELINE_PAGE, 'approved numeric example', '0.69 regresses', '0.69 passes'],
  [BASELINE_PAGE, 'approved numeric example', 'both a gain and outstanding', 'only a gain'],
  [BASELINE_PAGE, 'latency', 'not 90 → 100.000001 ms', 'and 90 → 100.000001 ms'],
  [REPORT_PAGE, 'privacy', 'does not print the input', 'prints the input'],
  [REPORT_PAGE, 'output safety', 'one compact UTF-8 line ending in LF', 'pretty-printed JSON'],
  [REPORT_PAGE, 'output safety', 'not a truncated report', 'a truncated report'],
  [REPORT_PAGE, 'untrusted reference', 'prevents claims about performance', 'still allows claims about performance'],
  [EXIT_PAGE, 'usage', '[--json]', '[--allow-loss]'],
  [EXIT_PAGE, 'usage', 'Bad syntax exits 2', 'Bad syntax exits 1'],
  [EXIT_PAGE, 'incomplete comparison', 'the result is `INVALID`, not `INCOMPLETE`', 'the result is `INCOMPLETE`'],
  [EXIT_PAGE, 'automation', 'A command that never ran is not a pass.', 'A skipped check passes.'],
  [SITUATIONS_PAGE, 'scope', 'Every nonzero exit here is intentional.', 'Expect all commands to succeed.'],
  [SITUATIONS_PAGE, 'missing evidence', 'Do not compare only the surviving checks.', 'Compare the surviving checks.'],
  [WHY_PAGE, 'denominator', 'The denominator stays four per reader.', 'Skip missing observations.'],
  [WHY_PAGE, 'scope', 'It cannot show how often real agents regress', 'It shows how often real agents regress'],
  [WHY_PAGE, 'scope', 'the local adapter, not a hosted job', 'a hosted job'],
  [WHY_PAGE, 'precision', '20,001 millionths, not 20,000', '20,000 millionths, not 20,001'],
  [SECURITY, 'boundary', 'Only candidate file contents may be untrusted.', 'The candidate supplies a path too.'],
  [SECURITY, 'boundary', 'Prevent path replacement and concurrent writes.', 'Allow updates during the check.'],
  [SECURITY, 'isolation', 'Never run pull-request scripts', 'Run pull-request scripts'],
  [SECURITY, 'isolation', 'not a sandbox', 'a sandbox'],
  [SECURITY, 'no override', 'never accept a missing result', 'allow a missing result'],
  [ACTION_PAGE, 'pinning', 'full 40-character lowercase hexadecimal SHA', 'short tag'],
  [ACTION_PAGE, 'pinning', 'Use the commit itself, not', 'Use'],
  [ACTION_PAGE, 'trust', 'A branch-name test alone does not protect', 'A branch-name test protects'],
  [ACTION_PAGE, 'trust', 'Do not check out a pull request here', 'Check out the pull request here'],
  [ACTION_PAGE, 'collection', 'independently observed the run', 'trusted the supplied proof'],
  [ACTION_PAGE, 'automation', 'no decision, never a pass', 'a pass'],
  [ACTION_PAGE, 'outputs', 'Do not interpolate untrusted', 'Interpolate untrusted'],
  [ACTION_PAGE, 'outputs', 'Protect that\nchannel from other processes.', 'Share the runner output file.'],
]) {
  test(`${page} cannot misstate ${issue}: ${to}`, () => {
    const altered = everywhere(page, from, to).documents;
    assert.deepEqual(contentProblems(altered), [`${page}: ${issue}`]);
  });
}

for (const page of [README, EXIT_PAGE]) {
  for (const [from, to] of [
    ['| `PASS (0)` |', '| `PASS (1)` |'],
    ['| `INCOMPLETE (3)` |', '| `INVALID (3)` |'],
    ['| `INVALID (2)` |', '| `INCOMPLETE (3)` | Duplicate |\n| `INVALID (2)` |'],
    ['| `REGRESSION (1)` |', '| `ERROR (1)` |'],
  ]) {
    test(`${page} rejects a misleading status or exit: ${to}`, () => {
      assert.deepEqual(contentProblems(planted(page, from, to).documents), [`${page}: status table`]);
    });
  }
}

for (const [from, to] of [
  ['8 MiB', '9 MiB'], ['1 MiB', '8 MiB'], ['512', '513'], ['32 containers', '33 containers'],
  ['100,000', '100,001'], ['64 bytes', '65 bytes'], ['at most 64', 'at most 65'], ['256 KiB', '256 MiB'],
]) {
  test(`the report guide rejects the wrong limit: ${to}`, () => {
    assert.deepEqual(contentProblems(everywhere(REPORT_PAGE, from, to).documents), [`${REPORT_PAGE}: input and output limits`]);
  });
}

test('a live repository link to the wrong example is not a valid path for the first run', () => {
  const changed = planted(README, '/fixtures/promptfoo/exchange/manifest.json', '/fixtures/promptfoo/manifest.json').documents;
  assert.deepEqual(contentProblems(changed), [`${README}: example manifest`]);
});
