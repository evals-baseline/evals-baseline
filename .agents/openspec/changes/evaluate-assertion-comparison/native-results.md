# Native study: defer the assertion-comparison major

**[Current decision after the isolated prototype](prototype-results.md): defer the major. Keep 1.x and its existing baseline authoritative.** Product implementation is not approved.

This page preserves the earlier native study. It measured reviewed one-sample metrics against unchanged strict 1.x and treated the [proposed design](design.md) as a paper forecast. Strict signalled all 18 labelled regressions on each reader without blocking an expected pass. It did not explain every decision. The later prototype used a separate collection and graded complete decisions. Do not pool the results.

## What changed since the saved-file study

Separate authorization covered temporary dependency installation, deterministic local framework runs and recording this evidence. The [earlier calibration](results.md#replay-index) simulated additional keys. Here Promptfoo 0.125.1 and DeepEval 4.3.3 produced them. No model, remote grading, product changes, distribution checks or rollout were involved. The source CLI was `evals-baseline 1.0.0` at `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, Node 25.9.0.

Each raw and augmented profile attempted the same **83 primary ids**. The profiles are separate collections. Within each profile the unchanged CLI and the conditional paper reading used the same underlying pair; the CLI consumed a selected baseline from the reference, not the reference itself. The forecasts assume verified identities and a profile that recognizes auxiliary channels without counting them as extra trials. Neither a forecast nor a nonzero exit proves the right reasons.

| Reader | Primary pairs per profile: native / edited / absent | Raw strict regression signals | Reviewed singleton signals | Expected passes blocked, raw → singleton |
|---|---:|---:|---:|---:|
| [Promptfoo findings](evidence/native-promptfoo.md) · [ledger](evidence/native-promptfoo.json) | 65 / 16 / 2 | 5/18 | 18/18 | 0/17 → 0/17 |
| [DeepEval findings](evidence/native-deepeval.md) · [ledger](evidence/native-deepeval.json) | 71 / 10 / 2 | 5/18 | 18/18 | 5/18 → 0/18 |

Both raw profiles signalled C03, A02, A06, N02 and N22. DeepEval also refused seven regressions and five passes (N03, N12, N16, N18, Z01) on direction. Those are not detected losses. The clean C01 repeats passed. The singleton checks still exited 0 on 28/39 Promptfoo and 25/38 DeepEval INVALID rows. For each reader eight of nine INCOMPLETE rows exited 1 and one exited 3, not nine diagnoses of incompleteness.

**Not stock setup.** The reviewed baselines select one sample per required key, zero tolerance on bits and approved failing scores, and the stated allowance on other trends. With stock zero tolerance on recorded DeepEval augmentations, N01, N03, N10 and N12 falsely blocked. R05's errored reference refused recording on both readers; a partial probe returning 0 is not eligibility. Blanket producer failure would also reject W01, A01, A03, A05, N15 and N16 on both readers. DeepEval's separate `assert_test` probe is not its export operation.

## What the smaller option preserves

The producers emitted original predicate and hard-bound bits **before rounding**, plus a higher-is-better trend for numeric slots. Round each original decimal operand to millionths, ties toward positive infinity, then use `120 − rounded latency` for the observed lower-is-better cases. This result covers the [Promptfoo operands](evidence/native-promptfoo.md#numeric-traces) and [DeepEval operands](evidence/native-deepeval.md#exact-operands-and-transformed-controls), not arbitrary precision or the full 0–1,000 ms range.

- **Without the bound bit**, each partial run signalled 12/15 regressions (31 Promptfoo rows, 32 DeepEval). Substituting those results and retaining the untouched singleton rows gives **15/18**, not another full run. N11's 0.8899996 falls below 0.89; N13's 96 and N14's 95.0000004 ms exceed 95. All pass their predicates and stay within trend allowance. The separate bound bit caught all three. N08/N09 instead require the unrounded predicate even when trend ties.
- **Reversing first** signalled 5/7 latency regressions per reader. N05's 90→100.0000005 becomes 30→19.9999995, read as a permitted drop of 10. N19's 55.000001→65.0000015 also loses the tie. Round-first gives 10.000001 loss in both. N21's negative half-tie rounds to zero; N22 loses one millionth despite a raw difference of 0.0000001.

## What remains unexplained

**Smallest reporting counterexample: A01 versus A03.** Against reviewed 0.70, unchanged 0.70 and improved 0.75 both exit 0 and leave the same local failed slot A below 0.80. The required lists differ: `~A` versus `+A, ~A`. The scores differ; the strict decision and one-file failure lists cannot tell which gained. Someone must compare the scores. A04's fix does not promote itself; recurrence in A05 still passes. Only explicit promotion and exception retirement make A06 regress. Generated reviewer labels are not approvals.

**W02** kept Promptfoo accuracy at 15/16 and DeepEval at 3/4. Both singletons named the Peru drop but omitted the Kenya recovery. One hard bit loss requires separate hard, new and excess-loss findings. **X01** adds a duplicate and an omission alongside such a loss. A note about more samples is not a duplicate rejection. C05 likewise needs Peru unscored **and** Kenya's loss, with INCOMPLETE taking precedence. A review can combine these facts; software matching two runs to decide them is another comparator, not free producer enforcement.

## Controls and review cost

The original custom checks were at different layers. Promptfoo strict plus both local reports stopped 33/39 invalid pairs before eligibility. DeepEval's two file checks stopped 31/38; its separate eligibility step brought that to 35/38. Do not compare 33 with 35 as framework performance. Promptfoo tolerates tiny aggregate differences even on named counts and skips some arithmetic after malformed rows. DeepEval did not range-check optional verdictless scores. Both check declared identities, not proof of executed code.

**Count the combined guards and exception check as another assertion-aware comparator for both readers.** The guards map components to slots. The eligibility check decides which failed slots a review covers. Under [the hidden-comparator rule](specs/assertion-adoption/spec.md#scenario-a-hidden-second-comparator), that is additional comparison logic even on one reference. It is not native enforcement, a two-run comparison or a running v2. The smaller option therefore does not meet the stop criterion.

- [Shared reference eligibility](evidence/native-eligibility.md) · [observations](evidence/native-eligibility.json). After the original file checks, the same reference-only rule rejected A07, R06, R08 and R09 in all four profiles. Do not count DeepEval's four twice. The held-out W04 right reference failed `KE.B`, not `KE.A`. The rule took 19 lines, plus 104 for adapters and integrity, 47 for signed scope and 70 for evidence checks. No candidate, scoring rerun or general proof of review.
- [Signed controls](evidence/native-trust.md) · [public records](evidence/native-trust.json). All 108 scoped checks matched expectations across four profiles. R02–04/R10 exercised byte, role, treatment and inventory challenges. T08 on unchanged revised files distinguished authentic old (stale), withheld old (unverified) and fresh (admitted). Both rejections leave the reference failure unapproved. The verifier used a fixed `KE.cap` label; the eligibility supplement separately derived the failed slot and checked its signed scope. Admission is not a pair verdict. One operator simulated distinct signing roles. No independent human approval, deployed trust chain or bypass protection was established.

Setup used one source of definitions, not a second manual list. Promptfoo W grew from 12 to 24 declarations; DeepEval G from two to ten groups. Both needed custom mapping, coverage, summary checks and trust logic. T07 changed one real Kenya predicate per reader (`contains`→`icontains`; 0.5→0.75). One of eight keys changed; seven stayed fixed. T08 required a new manifest, reference, policy and unique approval per revised tuple. Each profile used four setup signatures and four revision signatures. These are observed edits, not labor estimates. Neither design gets that work for free.

## Frozen labels and additional controls

Independent blind review reproduced the [oracle](oracle.md) counts before strict replay: PASS / REGRESSION / INCOMPLETE / INVALID = **17/18/9/39** and **18/18/9/38** respectively. Reviewers challenged the new rows and sealed expectations before comparison. C11 authorized, T08 fresh and absent proof, numeric alternatives and native support probes do not enlarge the 83. The separately declared X controls below are also outside it. All four target INVALID on both readers.

| Control | Predeclared reasons and review resolution |
|---|---|
| X01 | Duplicate `FR.cap`, missing `FR.fmt`, `KE.cap` hard + new + loss. Do not pick a duplicate. |
| X02 | Duplicate diagnostic `KE.brief`; never fills a required slot. |
| X03 | Two unexpected subject observations with null public ids, missing `KE.cap` and `KE.fmt`. Promptfoo's native override retained the observed subject; use the edited observation. DeepEval's edit kept old keys; the separate native witness regenerated them. |
| X04 | Only Promptfoo's named accuracy sum 4→3 or DeepEval's Accuracy failures 0→1. No case attribution. |

Other objections survived review. Promptfoo C13 emitted a failed zero; only the controlled omission models an unscored slot. Its score-only attempts also became failures. DeepEval C14 dropped the score after the throw; only the edit restores it. DeepEval's separate absent-proof policy withheld fresh, not the signed withheld-old control. Both mean unverified, not stale. Promptfoo's real zero case weight with named weight four remains unsupported by the proposed positive-weight profile, not proven corrupt arithmetic.

The reader reports give input recipes, ledger keys and collection seals. Per raw or augmented profile, Promptfoo counted 83 primaries + two companions + 15 support attempts + four X controls; DeepEval counted 83 + three controls + four native witnesses + four X controls. With numeric variants, Promptfoo's 281 rows reuse 244 distinct calls. DeepEval's 231 supplied checks exclude 216 additional recorded-baseline checks. The original freeze covered 1,123 Promptfoo and 738 DeepEval entries. SHA-256 anchors for the pre-replay review texts, not hashes of the published ledgers:

| Review | SHA-256 |
|---|---|
| Blind labels | `a04ecfe57f103590c7337a350a55968f5e9017da9514bf61319fd5eb525f4420` |
| Additional controls | `00bfc4761cd2dcad02bc2e3fa4547718d316577ae2f16828bf837dd6f5de0adf` |
| Native challenges | `a3b153dd08f9478b4c4662fb5b6754de824b3731c42024b19f8538d432245d58` |

The eligibility supplement fixed its own expectations after the original replay, before that separate exercise. Public records allow inspection of recorded facts and offline signature verification. They omit private exports and temporary drivers. Hashes do not reconstruct those bytes or guarantee identical times, ids or dependency resolution.

## Decision gate

**The native study deferred under the [adoption rules](specs/assertion-adoption/spec.md).** The [later prototype](prototype-results.md) tested the reporting gap with additional comparison logic. The following were the native study's decision-changing questions, not a claim that the later experiment was never run:

1. Demonstrate supported native error, verdict and weight conventions for the disputed shapes, exact coverage and reconciliation, and protected collection on the same two profiles. A coincident block is not proof.
2. Show whether a protected review can resolve A01/A03 and W02/X01 without hidden comparison logic. Measure actual setup and T07 reapproval work for both options, including mapping, trust and ongoing review.
3. Consider implementation only for a repeatable protection gap or material cost the proposed rules remove on identical inputs, with verified costs on both readers. That evidence and separate owner approval are still missing. [Open tasks](tasks.md) remain open; no archive or release follows.
