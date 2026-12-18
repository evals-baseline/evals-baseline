import { isDeepStrictEqual } from 'node:util';
import { SLOT_LIMIT } from '../../src/controls.mjs';
import { MAX_NUMBER_BYTES } from '../../src/decimal.mjs';
import { CONTROL_LIMIT, RUN_LIMIT } from '../../src/json.mjs';
import {
  ACTION_PAGE, BASELINE_PAGE, CONTRIBUTING, EXIT_PAGE, README, REPORT_PAGE, SECURITY, SITUATIONS_PAGE, WHY_PAGE,
} from './doc-constants.mjs';
import { tableRows } from './doc-tables.mjs';
import { shellBlocks } from './transcript-steps.mjs';

const required = {
  [README]: {
    replay: ['`node build/parity.mjs`', 'matched all four statuses and all four exact results', 'not model quality or a hosted runner'],
    example: ['**Expect exit 1.**', 'candidate was edited', 'not proof of a live collection.'],
    'example manifest': ['[example-manifest]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/fixtures/promptfoo/exchange/manifest.json'],
    trust: ['not a pull-request checkout.', 'The candidate may supply report bytes only.',
      'It must not choose the program, rules, proof, file paths or expected treatment.'],
    approval: ['`record` creates only `policy.proposed.json`.',
      'A reviewer approves and installs the matching `policy.json`, reference and `evals-trust.json` separately.'],
    migration: ['Collect a fresh reference and review the plan.', 'cannot recover individual verdicts or approvals.'],
    'local scope': ['opens no network connection.', 'They may need network access or credentials.'],
    denominator: ['one case per status per reader', 'once per reader, not once per output format or program',
      'the decision and exit', 'every finding, gain and outstanding ID'],
    'report identity': ['Three findings, one failed check.', 'the ID ending in `07` is Peru\'s capital.', 'The `01` gain is Kenya\'s capital.'],
    'status priority': ['Only `PASS` succeeds.', 'If several apply, the first row wins.'],
  },
  [CONTRIBUTING]: {
    'repository commands': ['`node --test test/examples-v2.test.mjs`', '`npm test`', '`npm run build`',
      '`npm run build -- --check`', '`npm run parity`', '`npm run guards`'],
  },
  [BASELINE_PAGE]: {
    'native readers': ['Use the same reader profile on both sides.', '`promptfoo@0.125.1`', '`promptfoo eval --output results.json`',
      '`deepeval@4.3.3`', '`DEEPEVAL_RESULTS_FOLDER=./runs deepeval test run test_eval.py`', '`DisplayConfig(results_folder="./runs")`'],
    'protected collection': ["If you cannot observe and protect collection independently, don't use the result as a release gate.",
      "In CI put just the intended collection's receipt in the `candidates` array."],
    'receipt scope': ['For every planned slot, including diagnostics, `scorers` records `id`, `scorer`, `version`, `caseRevision` and `predicateSha256` from independent execution evidence.',
      'false verdict with zero score, record the affected slot ID.', 'It cannot make a dishonest observation true.'],
    proposal: ['`PROPOSED` means the file was created, **not** that the reference passed review.'],
    approval: ['A copied review ID is not approval.', 'The checker never retires the exception or advances the reference.'],
    precision: ['check range, predicate and inclusive bound on the original decimals.',
      'round each score separately to the nearest millionth, ties toward positive infinity.'],
    'approved numeric example': ['An approved failure has **zero** permitted additional loss.',
      'approved 0.70 reference, 0.69 regresses. A 0.75 candidate is both a gain and outstanding. A 0.85 candidate fixes the failure.'],
    latency: ['110, a ceiling of 120 and `allowedLoss` of 10000000 allow 90 → 100 ms, not 90 → 100.000001 ms.',
      'A 110 → 111 ms change still starts failing'],
  },
  [REPORT_PAGE]: {
    privacy: ['The checker does not print the input texts, scores, paths, treatment, evaluator messages or raw errors.'],
    'output safety': ['one compact UTF-8 line ending in LF.', '`INVALID (2)` with `control - limit`, not a truncated report'],
    'untrusted reference': ['A broken control or reference prevents claims about performance, gains and outstanding failures.'],
  },
  [EXIT_PAGE]: {
    usage: ['`check <candidate-file> --treatment <name> [--json]` or `record <reference-file> --treatment <name>`.',
      'Bad syntax exits 2 before the tool opens the inputs.', 'There is no stdin, options separator or check-time policy override.'],
    'incomplete comparison': ['If the reference lacks a required grade, the result is `INVALID`, not `INCOMPLETE`.',
      'A missing candidate file is `INCOMPLETE`; an unreadable or unbound candidate is `INVALID`.'],
    automation: ['A command that never ran is not a pass.', 'Stop on an absent, malformed or contradictory result'],
  },
  [SITUATIONS_PAGE]: {
    scope: ['Every nonzero exit here is intentional.', 'The controls are local examples.'],
    'missing evidence': ['Do not compare only the surviving checks.'],
  },
  [WHY_PAGE]: {
    replay: ['`node build/parity.mjs`'],
    denominator: ["A missing or skipped observation doesn't count as a match.", 'The denominator stays four per reader.'],
    scope: ['the local adapter, not a hosted job', 'It cannot show how often real agents regress'],
    precision: ['the loss is 20,001 millionths, not 20,000.', 'The trend rounds to zero loss. The raw value still fails.'],
  },
  [SECURITY]: {
    boundary: ['Only candidate file contents may be untrusted.', 'Prevent path replacement and concurrent writes.'],
    isolation: ['not a sandbox, a signature verifier or a trusted collector.', 'Never run pull-request scripts in the protected comparison job.'],
    'no override': ['Require a completed, valid `PASS`; never accept a missing result.'],
  },
  [ACTION_PAGE]: {
    pinning: ['full 40-character lowercase hexadecimal SHA, without angle brackets.',
      'Use the commit itself, not an abbreviated hash, tag object, version alias, branch or moving tip.'],
    trust: ['A branch-name test alone does not protect an editable workflow.', 'Do not check out a pull request here'],
    collection: ['The trusted collector must have independently observed the run for `prompt-b` and supplied its protected receipt.'],
    automation: ['Treat skipped, cancelled, missing or inconsistent results as no decision, never a pass.'],
    outputs: ['Do not interpolate untrusted values into a shell script.', 'Protect that channel from other processes.'],
  },
};

const limits = [
  ['Each native export', `${RUN_LIMIT / 1048576} MiB, local regular file`],
  ['Each control, including a proposal', `${CONTROL_LIMIT / 1048576} MiB, local regular file`],
  ['Total required and diagnostic slots', String(SLOT_LIMIT)],
  ['JSON nesting', '32 containers, counting the root container as 1'],
  ['JSON values per document', '100,000, including the root and containers, not object keys'],
  ['Number token', `${MAX_NUMBER_BYTES} bytes; absolute exponent at most 64`],
  ['Compact result', '256 KiB before the final LF'],
];

const statuses = ['`INVALID (2)`', '`INCOMPLETE (3)`', '`REGRESSION (1)`', '`PASS (0)`'];

export function contentProblems(documents) {
  const errors = [];
  for (const [path, rules] of Object.entries(required)) {
    const text = documents[path].replace(/\s+/g, ' ');
    for (const [name, clauses] of Object.entries(rules)) {
      if (!clauses.every(clause => text.includes(clause))) errors.push(`${path}: ${name}`);
    }
  }
  for (const page of [README, EXIT_PAGE]) {
    const rows = tableRows(documents[page], /^\| Result \| What to do \|$/);
    if (!isDeepStrictEqual(rows?.map(row => row[0]), statuses) || rows.some(row => row.length !== 2 || !row[1])) {
      errors.push(`${page}: status table`);
    }
  }
  const table = tableRows(documents[REPORT_PAGE], /^\| Item \| Limit \|$/);
  if (!isDeepStrictEqual(table, limits)) errors.push(`${REPORT_PAGE}: input and output limits`);
  const shell = shellBlocks(documents[README]);
  const args = 'check candidate.json --treatment prompt-b --json';
  if (!isDeepStrictEqual(shell[1], [`node evals-baseline.mjs ${args}`])) errors.push(`${README}: standalone invocation`);
  const local = './node_modules/.bin/evals-baseline';
  if (shell.length !== 3 || !isDeepStrictEqual(shell[2], [`${local} --version`, `${local} ${args}`]) ||
      !documents[README].includes('`node_modules/evals-baseline/fixtures/`')) errors.push(`${README}: local invocation`);
  return errors;
}
