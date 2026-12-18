# What the exit code tells you

Part of the [evals-baseline documentation](../README.md#documentation).

**For `check`, accept only `PASS` with exit 0.** A report can contain several problems.
The first applicable row below decides the exit. Do not sort by exit number.

| Result | What to do |
| --- | --- |
| `INVALID (2)` | Stop. Check the controls, reference, bindings and report structure. |
| `INCOMPLETE (3)` | Recover the missing candidate report, score or verdict. |
| `REGRESSION (1)` | Inspect the affected answer, rule and reference. |
| `PASS (0)` | Review gains and any outstanding failures. |

`INVALID` means the comparison cannot be trusted. `INCOMPLETE` means the candidate lacks
evidence. `REGRESSION` means at least one required slot got worse than allowed. `PASS` means
nothing blocks the check, not that every answer is right.

## When problems overlap

- Kenya regressed and Peru's scorers failed: `INCOMPLETE` retains Kenya's three findings and both Peru errors.
- The same run also has a wrong pass count: `INVALID` retains those findings and reports `run-passed` too.
- If the **reference** has a wrong pass count, `INVALID` still lists independently known candidate input defects. It does not claim a regression or gain against that reference.
- If the reference lacks a required grade, the result is `INVALID`, not `INCOMPLETE`. A missing candidate file is `INCOMPLETE`; an unreadable or unbound candidate is `INVALID`.

## Command errors

Use exactly `check <candidate-file> --treatment <name> [--json]` or
`record <reference-file> --treatment <name>`. Put arguments in that order and use the shown case.
File names and treatments must be nonblank and cannot start with `-`. Use `./-run.json` for
a file named `-run.json`. There is no stdin, options separator or check-time policy override.

Bad syntax exits 2 before the tool opens the inputs. Normally it prints usage to stderr.
If a malformed `check` includes the exact token `--json`, stdout instead carries one compact
`INVALID` result with a `control` finding, null slot and code `invalid`.

`record` exits 0 with `PROPOSED` only after creating a new proposal. It exits 2 on refusal.
Neither result is a comparison. `--help` and `--version` each stand alone and exit 0.

## In automation

Use [the JSON result](reading-a-report.md#where-the-output-appears) for details. Keep the process
exit even when storing the output. Stop on an absent, malformed or contradictory result, an unexpected
exit or a signal. A command that never ran is not a pass. The [Action](github-action.md) fails its
step on every non-pass; its `exit-code` output carries the comparison's number.
