# Why a baseline rather than a threshold

Part of the [evals-baseline documentation](../README.md#documentation).

promptfoo can already fail a run below a pass rate. Its command-line page describes
`PROMPTFOO_PASS_RATE_THRESHOLD` as "Set a minimum pass rate threshold (as a percentage). If not
set, defaults to 100% (no failures allowed)" ([promptfoo command
line](https://www.promptfoo.dev/docs/usage/command-line/), read 2026-11-12).

A threshold and a baseline differ in three ways. A threshold is one percentage for the whole run,
where a baseline holds a value and a tolerance per metric. A threshold lives in a workflow line, so
the repository records nothing about when it was last true, where a baseline is a committed file
whose recording date is printed on every check. And a bar of 80 lets a metric fall from 0.98 to
0.81 and still pass.

That third point is measured, not argued. promptfoo 0.125.1 ran 100 synthetic cases with one
metric, `accuracy`, against a local provider that answers wrong for a fixed number of cases. The
baseline was recorded from a run scoring 0.98.

| Cases failing | `PROMPTFOO_PASS_RATE_THRESHOLD` | promptfoo exits | `check --strict` on the same run |
| --- | --- | --- | --- |
| 2 of 100 | not set | 100 | no findings, exit 0 |
| 2 of 100 | 80 | 0 | no findings, exit 0 |
| 19 of 100 | not set | 100 | exit 1: 0.81 over 100 samples is below the baseline 0.98 by 0.17 |
| 19 of 100 | 80 | 0 | exit 1: 0.81 over 100 samples is below the baseline 0.98 by 0.17 |
| 21 of 100 | 80 | 100 | exit 1: 0.79 over 100 samples is below the baseline 0.98 by 0.19 |

With the default of 100, promptfoo exits non-zero on any failing case, including the 2 in the first
row — so an evaluation with a handful of permanently failing cases needs a lower bar. The lower bar is
exactly what hides the drop: in row four, promptfoo printed `✗ 19 failed (19.00%)` and exited 0.

## A file, not a service

The baseline lives in your repository. There is no account to create, no quota to exceed, and
nothing to lose when a vendor changes plans. Three hosted evaluation products published the
following on their own pages, read on 2026-11-12:

- OpenAI: "Evals will become read-only for existing users on October 31, 2026, and the platform is
  scheduled to shut down on November 30, 2026." ([Working with
  evals](https://developers.openai.com/api/docs/guides/evals))
- Braintrust: the Starter plan, "$0 / month", lists "14-day retention."
  ([pricing](https://www.braintrust.dev/pricing))
- Confident AI: the Free plan lists "5 test runs per week."
  ([pricing](https://www.confident-ai.com/pricing))

This tool has no retention period and no run limit, because it reads two files and prints. A
baseline of two metrics is 439 bytes. Reading a 100-case run file of 289 kB took at most 0.19 s over
five runs on Node 26, Apple silicon.
