# Can a one-reference check reject a bad exception?

**Yes for four more rows after the original single-file checks:** A07, R06, R08 and R09. It cannot authenticate a review. This supplement used existing observations after the [original study](../native-results.md); it changes neither the [oracle](../oracle.md) nor the original scores.

## Measured scope

Each column below counts references, not verdicts on pairs. The same custom rule ran once per reference with no candidate, case id or expected result. Named exceptions were assumptions in this pass, not authenticated approvals.

| Reference set | Already blocked | Newly blocked | Eligible only | Of those, relied on a named exception |
| --- | ---: | ---: | ---: | ---: |
| Promptfoo native | 11 | 4 | 68 | 16 |
| Promptfoo augmented | 11 | 4 | 68 | 16 |
| DeepEval native | 10 | 4 | 69 | 13 |
| DeepEval augmented | 10 | 4 | 69 | 13 |

DeepEval’s earlier separate eligibility experiment already found these same four; do not add them twice. R03 and R04 passed this structural step: it knows neither collection authority nor candidate binding. T08 also passed under the assumption. These are **not** end-to-end decisions or counts of missed regressions.

## Expected and observed

All four profiles matched the 15 predeclared checks below (60 checks total). These overlap the primary rows. Seven per profile are separate probes. The other primary references have observations, not new predictions.

| Inputs | Expected and observed on each profile |
| --- | --- |
| A07; R06 | A passed but was named; A failed without an exception, respectively. Block both. |
| R08; R09 | Named target hard **and** passing (`KE.cap`); target not required (Promptfoo `YY.cap`, DeepEval `ghost`). Block both. |
| R07 | Numeric floor already blocked A. Skip eligibility. |
| W01; A01; A03 | Eligible only if the named review is assumed: `KE.cap`; A; A. |
| W04 left: A named / none | Actual failure `KE.A`. Eligible under the premise / blocked for unapproved A. |
| W04 right: none / A named | Actual failure `KE.B`. Block for unapproved B / also reject A because it passed. |
| T08: old / withheld old / fresh | Actual failure `KE.cap`. Stale plus unapproved / unverified plus unapproved / verified, eligible only. |

The W04 right export served **alone** as a new reference. We reused its own one-file observation and pinned its own digest and treatment, not the left reference’s. Neither W04 policy proves review. For T08 we authenticated the original [signed records](native-trust.json) against the [trust pins](native-trust.md) and joined the result to the failure list. We did not read the failure id from a trust label. Withholding old differs from DeepEval’s separate withheld-fresh producer control.

## Replay and cost

1. In [the data](native-eligibility.json), follow a profile’s `shape` or `probes` key to `observed`. Resolve `input.artifact` through `records`. The original blockers and failures come from Promptfoo findings/open or DeepEval blocks and notes prefixed `failed:`. The projection omits diagnostic notes. It does not re-score exports.
2. Stop on any prior block. Otherwise resolve `inventory` for required slots. Reject a named slot outside that set, hard, or not failed. List each failed non-hard required slot not covered by a valid exception. Without proof, a structurally valid named slot only counts under the explicit assumption.
3. For proof probes, check the signed policy and reference receipt against that reference’s digest, treatment and manifest. Match the policy slot and predicate to the inventory and verify the exact signed tuple and id. No record means unverified; an authentic mismatched tuple means stale. Neither covers a failure. Compare with `result`, then `expected`. R09 checks nonmembership, R07 the earlier floor.

The shared temporary JavaScript used 19 lines for eligibility, 104 for input adapters and integrity checks, 47 for signed scope and 70 for recording and checking results. Both options need maintained mappings to trusted one-file facts. This added no signatures or scoring runs. It measures neither production upkeep nor protection against bypass. Public projections allow replay from recorded facts, not independent recovery of the private exports.
