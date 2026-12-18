# Reading a report

Part of the [evals-baseline documentation](../README.md#documentation).

**Read the status first, then group lines by slot.** Three findings with the same ID can mean
one answer broke three rules. [See an example](situations.md#a-score-fell).

[Input problems](#the-findings-it-can-print) · [Approvals](#review-and-performance) · [Totals](#summary-checks) · [JSON](#where-the-output-appears) · [Limits](#input-and-output-limits)

## The words the report uses

| Word | Meaning |
| --- | --- |
| `control` | A command, protected file, rule, receipt or approval needs attention. |
| `reference` | The saved run that reviewers chose as the baseline. |
| `candidate` | The run being compared with the reference. |
| `slot` | One planned assertion on one subject, case and trial. Look up its ID in `manifest.json`. |
| `gain` | An improvement or fix. It cannot pay for another slot's loss. |
| `outstanding` | An approved noncritical failure that still fails. It may also have improved. |

## The parts of a report

1. The first line is the [status and exit code](exit-codes.md). Only `PASS (0)` succeeds.
2. Each blocking finding gives **side, slot, code**. A dash means no particular slot. Findings are distinct, sorted by side (`candidate`, `control`, `reference`), then slot (no slot first), then code.
3. `gain` and `outstanding` lines list unique sorted IDs separately. A gain does not change the status. `PASS` can have outstanding work.

A broken control or reference prevents claims about performance, gains and outstanding failures.
Independent candidate defects still matter. A problem in one candidate slot does not erase a
reliable comparison in another. [See mixed outcomes](exit-codes.md#when-problems-overlap).

## The findings it can print

### Inputs and identity

| Finding | Meaning and next action |
| --- | --- |
| `limit` | A file, structure, plan or report exceeds a [limit](#input-and-output-limits). Reduce the reviewed scope, not the evidence after collection. |
| `invalid` | Invalid command, unreadable input, malformed JSON, invalid field or inconsistent control. Check syntax and exact schemas. |
| `missing` | A file or required slot is absent. Check staging and the planned coverage. |
| `binding` | File bytes or treatment do not match the expected binding. Retrieve the original bytes and matching receipt. |
| `provenance` | Execution evidence is missing or inconsistent. Check protected receipts and profile. |
| `scorer-mismatch` | The scorer or version differs. Verify which implementation ran. |
| `revision-mismatch` | The case revision differs. Check the selected suite. |
| `definition-mismatch` | The predicate digest differs. Check the reviewed scoring definition. |
| `unsupported` | The native shape or feature is outside the supported reader. Use the [documented export](baseline.md#producing-a-run-file). |
| `duplicate` | An identity or observation repeats. Give each intended trial a distinct identity. |
| `unexpected` | The plan does not own this observation. Check for extra cases, assertions or metrics. |
| `ambiguous` | A unique match cannot be established. Separate indistinguishable selectors in the suite. |

### Scores and verdicts

| Finding | Meaning and next action |
| --- | --- |
| `unscored` | No usable score, including a known scorer error. Recover the grade; don't supply zero. |
| `missing-verdict` | A score lacks its pass/fail decision. Restore the native verdict. |
| `invalid-score` | A score has the wrong form or falls outside the reviewed range. Check unit and scale. |
| `invalid-verdict` | The verdict is malformed or contradicts the score and predicate. Check the raw value before rounding. |

### Review and performance

| Finding | Meaning and next action |
| --- | --- |
| `exception` | An exception is not eligible, for example on a passing, missing or hard slot. Correct the reviewed policy. |
| `unverified-approval` | A claimed review lacks independent proof. Retrieve the protected review record. |
| `stale-approval` | The review targets different evidence. Review this exact reference and definition again. |
| `unapproved` | A failing noncritical reference lacks valid approval. Fix the failure or obtain a scoped decision. |
| `hard-breach` | A hard assertion failed or an absolute floor or ceiling was breached. No waiver can cover it. |
| `new-failure` | A passing assertion now fails. A small loss allowance cannot turn this into a pass. |
| `excess-loss` | The direction-adjusted loss exceeds the slot's allowance. An approved failure may not worsen. |

### Summary checks

The checker rebuilds native totals from observations. It checks the totals for consistency,
not to decide which loss matters. A disagreement makes the run invalid. Recover the untouched
export and check the upstream calculation. Don't just edit the summary to fit.

**Both readers**

| Finding | Meaning and next action |
| --- | --- |
| `case-verdict` | The case verdict conflicts with the component or metric outcomes. Inspect the case's pass rule. |
| `run-passed` | The run's number of passing cases disagrees. Check case successes. |
| `run-failed` | The run's number of failing cases disagrees. Check how the evaluator counted failures. |

**Promptfoo**

| Finding | Meaning and next action |
| --- | --- |
| `case-sum` | A case's named scores disagree. Check weighted component contributions. |
| `case-count` | A case's named counts disagree. Count the contributing assertions. |
| `case-weight` | A case's named weights disagree. Sum the weights for each metric. |
| `case-grade` | A case grade disagrees. Check the overall weighted component score. |
| `prompt-sum` | Prompt named totals disagree. Check metric contributions across cases. |
| `prompt-count` | Prompt named counts disagree. Count contributions, not cases. |
| `prompt-weight` | Prompt named weights disagree. Check the weight denominator. |
| `prompt-grade` | The prompt grade disagrees. Check the combined case scores. |
| `prompt-assertions-passed` | The prompt's assertion pass count differs. Check component passes. |
| `prompt-assertions-failed` | The prompt's assertion failure count differs. Check component failures. |
| `prompt-tests-passed` | The prompt's passing test count differs. Check case passes. |
| `prompt-tests-failed` | The prompt's failing test count differs. Separate ordinary failures from errors. |
| `prompt-tests-errors` | The prompt's test error count differs. Check errored cases. |
| `run-errors` | The run error count differs. Reconcile errors across prompts. |

**DeepEval**

| Finding | Meaning and next action |
| --- | --- |
| `metric-scores` | The metric's scored values differ. Check repeated scores too; order alone does not matter. |
| `metric-passed` | The pass count differs. Count judged passes for that metric. |
| `metric-failed` | The failure count differs. Count judged failures, not errors. |
| `metric-errors` | The error count differs. Account for errors and score-only observations without verdicts. |

## Where the output appears

`check` writes the report to stdout. Append `--json` for one compact UTF-8 line ending in LF.
See [the clean result](situations.md#a-clean-run). The fields are `schema` (`result/2.0`), `status`,
`exit`, `findings`, `gains` and `outstanding`. Each finding has `side`, `slot` and `code`. An absent
slot is JSON `null`, not the printed dash. Both other lists contain IDs, not finding objects.

Use a JSON parser. Reject missing or extra keys, invalid IDs, unknown or impossible side/code
combinations and disagreements between status, exit and process result. Don't treat empty output,
a partial line or a shell pipeline's final status as success. The [Action](github-action.md) also
exposes the compact result; its annotations can omit findings.

## Text that came from your files

Only reviewed slot IDs should identify data in the report. The checker does not print the input
texts, scores, paths, treatment, evaluator messages or raw errors. Map the ID back to the private
manifest and inspect the original export in a trusted environment. Protect those files and the ID map.

## Input and output limits

| Item | Limit |
| --- | --- |
| Each native export | 8 MiB, local regular file |
| Each control, including a proposal | 1 MiB, local regular file |
| Total required and diagnostic slots | 512 |
| JSON nesting | 32 containers, counting the root container as 1 |
| JSON values per document | 100,000, including the root and containers, not object keys |
| Number token | 64 bytes; absolute exponent at most 64 |
| Compact result | 256 KiB before the final LF |

Use UTF-8 JSON without duplicate decoded object keys. A result over the output limit becomes
`INVALID (2)` with `control - limit`, not a truncated report that looks complete.
