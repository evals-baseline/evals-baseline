# Keeping the baseline

Part of the [evals-baseline documentation](../README.md#documentation).

**Start with the checks you expect, not the rows that happened to run.** Otherwise a missing
check on both sides looks like success. Use one reviewed suite, one native profile and one reference.

[Choose an export](#producing-a-run-file) · [Write rules](#write-the-rules) · [Record](#propose-a-reference) · [Approve](#review-and-promote) · [Replace](#recording-again)

## Who supplies what

A **slot** is one planned assertion for one case, subject and trial. A **receipt** ties an exact
export to the execution a trusted collector observed. The **treatment** names which variant ran.
It can change between runs. It does not change which slots must match.

| Owner | File | Purpose |
| --- | --- | --- |
| Suite owner | [manifest.json](../fixtures/promptfoo/manifest.json) | List the slots before collection. |
| Reviewer | [rules.json](../fixtures/promptfoo/rules.json) | Decide what each required slot must satisfy. Only `record` reads this file. |
| Collector | [run-good.json](../fixtures/promptfoo/run-good.json) | Preserve the exact native reference, including its final newline if any. |
| Reviewer | [policy.json](../fixtures/promptfoo/policy.json) | Bind that manifest and reference to the reviewed rules and exceptions. |
| Trusted launcher | [evals-trust.json](../fixtures/promptfoo/evals-trust.json) | Assemble protected file hashes, receipts and independent approvals. |
| Launcher | [run-good-again.json](../fixtures/promptfoo/run-good-again.json) | Stage candidate bytes at a path it controls. |

These links show a complete **local example**. Its reusable receipts are for replay, not evidence
about your runs. The tool does not run evaluations, verify a signer's identity or provision a collector.
If you cannot observe and protect collection independently, don't use the result as a release gate.

## Plan the slots

Use the [Promptfoo manifest](../fixtures/promptfoo/manifest.json) or the
[DeepEval manifest](../fixtures/deepeval/manifest.json) as the shape, not a source of trusted IDs.
The root keys are `schema` (`manifest/2.0`), `suite`, `revision`, `profile`, `required` and `diagnostic`.

- Give each slot an opaque, unique `id` of 32 lowercase hexadecimal characters. The tool prints it, so keep the mapping private.
- Identify the work with `caseId`, `caseRevision`, `subject`, `metric`, `assertionId`, `predicateSha256`, `trial`, `scorer` and `version`. Keep the subject stable across treatments. The predicate digest identifies the exact reviewed scoring definition, including settings that change its meaning.
- Add a native `selector` as described below. The identity tuple, selector and ID must each be unique. Match by meaning, never by position, generated run ID or output text.
- Plan at least one required slot. Each must appear once on each side. A diagnostic slot can appear once or not at all. It has no rule but still participates in native consistency checks. No undeclared slots.

Control objects accept only their defined keys. Use nonblank strings and 64 lowercase hexadecimal
characters for SHA-256 values. In selectors, object key order and equivalent decimal spellings don't
matter. Array order and the exact strings do. **File hashes are different:** they cover the original
bytes, so even reformatting an export breaks its receipt.

## Producing a run file

Use the same reader profile on both sides. These are upstream commands for a trusted evaluation
environment, **not** offline checker commands. Audit the evaluator, configuration, providers,
credentials, caching and upload settings separately. Preserve the original JSON securely.

### Promptfoo

For `promptfoo@0.125.1`, run `promptfoo eval --output results.json` in a configured project.
Choose [full JSON output](https://www.promptfoo.dev/docs/configuration/outputs/#json-output),
not a table or summary. Expect `metadata.promptfooVersion`, `results.version` 3 and rows under
`results.results`. See a [native report](../fixtures/promptfoo/run-good.json).

- Use `selector: {provider, vars, assertion}`. The provider contains `id` and `label` (null if absent). Include the complete `testCase.vars`, including a distinct `trial` for repeated trials. Don't reuse a provider identity across indistinguishable prompts.
- Include the exact assertion object, including `type`, named `metric` and any weight. Each `gradingResult.componentResults` entry supplies its own `assertion`, `score` and `pass`. Match the declared assertions with their multiplicities, not by array index.
- Use positive weights (default 1). Keep the component results, case grades, prompt totals and run counts intact. Don't use nested assertions or [case score overrides](https://www.promptfoo.dev/docs/configuration/expected-outputs/#setting-a-score-requirement) to substitute a different pass rule.

### DeepEval

For `deepeval@4.3.3`, use [local JSON storage](https://deepeval.com/docs/evaluation-local-backend-storage#json-default).
For example, in a configured project, `DEEPEVAL_RESULTS_FOLDER=./runs deepeval test run test_eval.py`
sets the results directory. With Python, set `DisplayConfig(results_folder="./runs")` on the evaluation.
Keep the new `test_run_<timestamp>.json`, not a stale file from the same directory.

- Use `selector: {input, expectedOutput, metric}`. The expectation is null when absent. Include `name`, `threshold` and `strictMode` in `metric`. For repeated trials, include a distinct literal suffix such as ` [trial=t2]` in the collected input and selector.
- Use an [unwrapped, single-turn report](../fixtures/deepeval/run-good.json) with `testCases[].metricsData`. Each measured metric needs its own `score` and Boolean `success`. A number alone does not establish a pass.
- Keep `metricsScores` with its scores, passes, failures and errors, the case verdicts and `testPassed`/`testFailed`. A wrapper, summary, conversation, cache or SQLite database isn't this profile. The collector identifies the version; the checker cannot infer it from a filename.

## Write the rules

`rules.json` is an array. Include exactly one rule per required slot and none for diagnostics.
This is **one element** for a numeric slot, not a replacement for the example's Boolean capital check:

```json
{
  "id": "00000000000000000000000000000010",
  "class": "noncritical",
  "predicate": {"min": 0.80},
  "unit": "ratio",
  "range": [0, 1],
  "direction": "higher",
  "bound": {"min": 0.60},
  "allowedLoss": 20000
}
```

| Decision | Meaning |
| --- | --- |
| `predicate` | The evaluator must report a pass exactly when the score meets this test. A new failure always blocks. |
| `class` | A `hard` failure can never be approved. A failing `noncritical` reference needs independent approval. |
| `bound` | Absolute floor or ceiling. Even an approval cannot excuse a breach. |
| `allowedLoss` | Nonnegative integer in **millionths of the named unit**, not percent. Here 20,000 means 0.02. |

Use `min` with `higher` and `max` with `lower`. For latency in milliseconds, a predicate of at most
110, a ceiling of 120 and `allowedLoss` of 10000000 allow 90 → 100 ms, not 90 → 100.000001 ms.
A 110 → 111 ms change still starts failing, even though the increase fits the allowance.

For a Boolean check use `predicate: "boolean"`, `unit: "bit"`, `range: [0,1]`, `direction: "higher"`
and `allowedLoss: 0`. The [hard rules](../fixtures/deepeval/rules.json) require a minimum of 1.
The [noncritical Kenya exception](../fixtures/deepeval/exchange/rules.json) has a minimum of 0.
A missing grade or a contradictory verdict is not an ordinary failure.

**Precision:** check range, predicate and inclusive bound on the original decimals. For trend only,
round each score separately to the nearest millionth, ties toward positive infinity. Subtract candidate
from reference for `higher`, and reference from candidate for `lower`. Only a loss **above** the
allowance counts as `excess-loss`. [See boundary cases](why-a-baseline.md#a-passing-score-can-still-fall-too-far).

## Propose a reference

Use a fresh, disposable v2 checkout for this transcript. From its root, type the lines after `$`.
The command writes **one new file** in `fixtures/promptfoo`. It refuses to overwrite it.

```text
$ cd fixtures/promptfoo
$ node ../../src/cli.mjs record run-good.json --treatment good
PROPOSED
```

`record` reads the manifest, explicit rules and reference. It writes `policy.proposed.json`, not
`policy.json` or `evals-trust.json`. `PROPOSED` means the file was created, **not** that the reference
passed review. For another attempt, use a fresh staging directory. Keep old proposals for review.

## Review and promote

1. **Check the proposal.** Review the `policy/2.0` schema, `manifestSha256`, `referenceSha256`, `referenceTreatment`, every rule and the initially empty `exceptions`. Match the exact reference to the trusted collection. Reject missing, unscored, contradictory or hard-failing reference checks.
2. **Resolve known failures.** If you accept a failing noncritical slot within bounds, add `{id, reviewId}` to `exceptions`. Separately, the reviewer records `{reviewId, manifestSha256, referenceSha256, id, predicateSha256}` in protected approval history. Preserve old decisions. A copied review ID is not approval. Compare [the policy](../fixtures/promptfoo/exchange/policy.json) with [the independent record](../fixtures/promptfoo/exchange/evals-trust.json).
3. **Install the exact reviewed policy** as `policy.json` outside the checker. Compute SHA-256 over final bytes, for example `shasum -a 256 manifest.json policy.json run-good.json`. Don't replace independent evidence with hashes supplied by the candidate.
4. **Stage `evals-trust.json`** with `schema: "trust/2.0"`, `manifestSha256`, `policySha256`, `referenceFile`, `reference`, `candidates` and `approvals`. Use a plain filename in the same directory for `referenceFile`, not a path. `reference` is one protected receipt. In CI put just the intended collection's receipt in the `candidates` array. The examples list several distinct treatments for local replay.
5. **Run in the protected directory.** Keep the launcher, expected treatment, program, controls, reference, candidate path and output channels beyond the candidate's reach. Pass only the candidate bytes across the boundary. [Run a check](situations.md#a-clean-run) or [stage CI](github-action.md#running-it-in-a-workflow).

### What a receipt proves

Each receipt contains `sha256` of the exact export, `treatment`, `profile`, `scorers` and `errors`.
For every planned slot, including diagnostics, `scorers` records `id`, `scorer`, `version`,
`caseRevision` and `predicateSha256` from independent execution evidence. The collector must
observe which implementation and definition ran. Copying the expected values from the manifest
or believing labels inside a submitted file defeats the check.

Supply `errors: []` when there are no hidden scoring errors. If a scorer throw looks like an ordinary
false verdict with zero score, record the affected slot ID. Don't guess from zero alone. A receipt
can bind bytes to a protected observation. It cannot make a dishonest observation true.

## Recording again

An approved failure has **zero** permitted additional loss. With the numeric rule above and an
approved 0.70 reference, 0.69 regresses. A 0.75 candidate is both a gain and outstanding. A 0.85
candidate fixes the failure. The checker never retires the exception or advances the reference.

Promote that fix explicitly: collect and review the new reference, record a fresh proposal,
remove the resolved exception, renew any still-needed approvals and install the matching protected
set together. Until then, 0.70 can return as an approved failure. Once promoted, that relapse blocks.
A changed suite, predicate or 1.x aggregate baseline also needs a fresh review, not a file conversion.
