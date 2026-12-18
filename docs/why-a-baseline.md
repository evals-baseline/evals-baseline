# Why a baseline rather than a threshold

Part of the [evals-baseline documentation](../README.md#documentation).

**Keep the threshold.** It answers “Is this good enough?” A baseline also asks “What got worse?”
The two questions disagree even when the evaluator and its arithmetic are correct.

## One fix hides a different failure

Two saved references each cover France, Japan, Kenya and Peru. The controlled candidates
change two answers. They fix Kenya and break Peru. The other two capitals still pass.

| Question | Reference | Candidate |
| --- | --- | --- |
| Kenya: does the answer match Nairobi? | No · approved exception | Yes |
| Peru: does the answer match Lima? | Yes | No · new failure |
| Is the accuracy average at least 75%? | Yes | Yes |
| Did every passing capital still pass? | Yes, against itself | **No** |

**Promptfoo 0.125.1:** the [native reference](../fixtures/promptfoo/exchange/reference.json)
and [edited candidate](../fixtures/promptfoo/exchange/candidate.json) each have **12 checks**.
Four capital assertions have weight 1. Four initial-letter assertions have weight 3 and share
the `accuracy` name. All four initials pass, so each run earns `3 + 4 × 3 = 15` out of
`4 + 4 × 3 = 16`. That's **93.75%** on both sides. The denominator is weight, not the eight
accuracy assertions. Four separate format assertions do not enter this calculation.

**DeepEval 4.3.3:** the [native reference](../fixtures/deepeval/exchange/reference.json)
and [edited candidate](../fixtures/deepeval/exchange/candidate.json) each have **8 checks**.
Three `Accuracy` scores are 1 and one is 0. The mean is **3/4 = 75%** in each run. The four
`Format` scores are separate. These profiles test different things; don't rank the tools by these numbers.

The checker reconciles the summaries, then compares slots. In both examples, Peru triggers
`new-failure`, `hard-breach` and `excess-loss`. Kenya appears once as a gain.
[Run the exchange](situations.md#same-average-different-failure) and look up the IDs in each manifest.

## A passing score can still fall too far

Suppose higher is better, the pass mark is `0.80`, the absolute minimum is `0.60` and the
permitted loss is `0.02`. The rule is noncritical. Change only this slot:

| Reference → candidate | Check | Why |
| --- | --- | --- |
| 0.90 → 0.88 | PASS | The loss equals the allowance. |
| 0.90 → 0.879999 | REGRESSION | Both pass, but the loss is 20,001 millionths, not 20,000. |
| 0.80 → 0.79 | REGRESSION | The loss fits, but a pass became a failure. |
| 0.80 → 0.7999996 | REGRESSION | The trend rounds to zero loss. The raw value still fails. |

[Write a rule](baseline.md#write-the-rules) for each trial. A better second trial cannot erase
a worse first trial. This is a policy decision, not a statistical significance test.

## Replay four decisions

From this 2.0.0 checkout, `node build/parity.mjs` runs the saved [case corpus](../fixtures/vectors.json).
The local replay matched all 59 vectors across 159 executions: 59 package, 59 standalone and 41 Action.
These vectors cover 23 distinct reader cases: 11 Promptfoo and 12 DeepEval. Multiple formats and
entry points exercise the same cases. An Action run here means the local adapter, not a hosted job.

For the [README comparison](../README.md#reproduce-the-comparison), use these four distinct
cases for **each** profile above. Expected results come from the cases, not a vote among implementations.

| Case | Expected result | Expected candidate findings |
| --- | --- | --- |
| `good` | PASS (0) | None |
| `worse` | REGRESSION (1) | Kenya capital: `excess-loss`, `hard-breach`, `new-failure` |
| `absent` | INCOMPLETE (3) | No slot: `missing` |
| `extra` | INVALID (2) | No slot: `unexpected` |

The vector names join the reader, case and format, for example `promptfoo-worse-json` and
`deepeval-worse-human`. Kenya's full slot ID is `00000000000000000000000000000001`.
All four cases expect empty gains and outstanding lists. These are **not** the exchange examples.

Both readers matched **4/4 statuses and 4/4 exact results** on that subset. Count one status
match when the decision and exit agree. Count one exact match only if all applicable local programs
and formats also report the specified findings and lists, with no extras. A missing or skipped
observation doesn't count as a match. The denominator stays four per reader.

Replay checks saved examples and local Action wiring. It cannot show how often real agents regress,
how a hosted runner is secured or whether a collector told the truth. Protect those inputs
[before treating an exit code as a release decision](github-action.md#running-it-in-a-workflow).
