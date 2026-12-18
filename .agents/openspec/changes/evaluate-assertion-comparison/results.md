# Assertion comparison: defer the proposed major

**[Current decision after the isolated prototype](prototype-results.md): defer the major. Keep 1.x unchanged.** This page preserves the saved-file calibration. Its simulated keys, evidence gaps, costs and denominators describe that phase only. The [native study](native-results.md) tested [additional bound bits and signed controls](native-results.md#what-changed-since-the-saved-file-study). Do not pool the studies.

The [proposal](proposal.md) does not authorize implementation, a contract change, adoption, archive or release. The [1.x contracts](../../specs/README.md) and [refusals](../../../../CONTRIBUTING.md#what-this-repository-refuses-permanently) still apply.

## What the replay measured

This first phase ran only the source CLI on saved exports and controlled copies. It did not run producers, npm, the copied program or the Action. A simulated **singleton** targets one observation per expected slot: case and revision, subject, metric, assertion and predicate, trial and scorer version. Bits and approved failing scores have zero tolerance. Other numeric scores use a separate trend key with the declared absolute allowance.

The [1.x comparison](../../specs/comparison/spec.md) reads the candidate against baseline keys, values, sample counts and tolerances, not against the reference rows. Promptfoo divides a named sum by its effective weight or count. DeepEval averages each nonempty summary score list. Strict mode blocks missing keys, fewer samples and excessive higher-is-better drops. A case digest change alone, extra keys or extra samples do not block.

**Observed strict exits**, in order **0 / 1 / 3** (allowed / strict finding / unable to compare). Columns count reader/id pairs, not independent executions or correct answers. The [oracle](oracle.md) instead ranks INVALID/2 above INCOMPLETE/3, REGRESSION/1 and PASS/0. A refusal is not a detected loss. Agreement requires the right side, reasons, identities, gains and outstanding failures.

**Pre-measurement challenges.** The oracle required T08 proof independent of the policy, N21's signed tie (−0.0000005 and 0 both round to zero), and N22's separate operand rounding (0.9000005→0.9000004 loses one millionth). A hard bit falling from 1 to 0 gives three distinct reasons: hard breach, new failure and excess loss. They share one observation.

The table uses **static bindings** for T05/T09/T10/T12 on both readers. Only the external identity claim changes; the reference and candidate exports stay identical within each mode.

| Reader and oracle class | Primary ids | Raw | Singleton without latency reversal | Singleton with round-first latency |
|---|---:|---:|---:|---:|
| Promptfoo PASS | 17 | 17/0/0 | 17/0/0 | 17/0/0 |
| REGRESSION | 18 | 13/5/0 | 6/12/0 | 3/15/0 |
| INCOMPLETE | 9 | 1/7/1 | 0/8/1 | 0/8/1 |
| INVALID | 39 | 34/3/2 | 30/8/1 | 30/8/1 |
| **Promptfoo total** | **83** | **65/15/3** | **53/28/2** | **50/31/2** |
| DeepEval PASS | 18 | 13/0/5 | 14/0/0 of 14 | 18/0/0 |
| REGRESSION | 18 | 6/5/7 | 1/10/0 of 11 | 3/15/0 |
| INCOMPLETE | 9 | 0/8/1 | 0/8/1 | 0/8/1 |
| INVALID | 38 | 32/3/3 | 27/9/2 | 27/9/2 |
| **DeepEval total** | **83** | **51/16/16** | **42/27/3 of 72** | **48/32/3** |

**Separate DeepEval intervention.** All four static identity controls exited 0. In the original projected runs the export generator used external facts to rename keys for T05 (version), T09 (revision) and T12 (scorer), or omit one for T10 (absent version). The four exit 1 results detect missing keys, not independent identity checks by 1.x. With that intervention, INVALID was 23/13/2, the 72 non-latency rows 38/31/3, and all 83 with full or round-first reversal 46/34/3 or 44/36/3 respectively. Static full reversal gave 50/30/3. No other labels changed.

DeepEval has **no unreversed singleton** for the 11 latency rows. Its raw reader refused all 11, including four expected passes. Its fifth blocked PASS was the Z01 clean repeat: the supplied baseline guarded the lower-is-better `Failure rate` that `record` omitted. For each reader, the final column uses the same 72 non-latency singleton results plus 11 round-first results. On those 11 alone, full-precision reversal gave 8/3/0 and round-first gave 6/5/0. All four expected passes stayed at 0 in both projections.

**Setup is separate.** The CLI used supplied study baselines. Promptfoo recorded 53 of 55 attempted references; DeepEval recorded 47 of 56 reference/tolerance combinations. Both refused the errored R05 reference; DeepEval also refused D03. Strict zeroes against partial controls do not repair those refusals. Neither a successful record nor a manufactured key proves complete protection.

## Which decisions changed, and why

- **Saved controls C01/C03/C04.** Against `run-good.json` (two metrics, four samples each at 1, tolerance 0), both repeats exited 0. Kenya's wrong capital reduced accuracy to 0.75, exit 1. Peru's error left three samples per metric, also exit 1. Promptfoo had one null grade; DeepEval had two error rows without scores. Neither is a measured zero. In constructed C05 the oracle retains both unscored Peru slots **and** Kenya's confirmed loss.
- **Exchange W02.** Only Kenya's capital failure was approved. Fixing Kenya and changing Peru to Quito kept Promptfoo accuracy at 15/16 (eight components, weight 16), DeepEval at 3/4 unweighted, and both case digests unchanged. Raw strict exited 0. Singletons exited 1 on `PE.cap` alone. The expected decision also names a hard breach, new failure and excess loss there, plus a `KE.cap` gain. W04 repeats the exchange inside one case at 0.5: `KE.B` fails as `KE.A` recovers. A case mean is still insufficient.
- **Coverage C10/C11, T03/T11.** Both modes allowed the same four missing format checks on both sides, whether eight checks were required, the inventory was absent, or four were independently authorized. Only the last should pass. Replacing trial 2 with another trial 1 exposed the missing key but made the duplicate only a note. Adding a second passing `KE.cap` alone still exited 0. No approach can discover intent omitted from both exports and the protected list.
- **Contradictions S01–03, S06.** Changing only Promptfoo's weight total from 16 to 15 passed raw; changing only a DeepEval summary score produced a spurious drop. The separate count edits produced a Promptfoo sample finding and a DeepEval zero. Singletons passed even the combined corruptions. Both singleton checks reported a Kenya drop for a false verdict at score 1, not the required contradiction.
- **Precision N05/N19.** For 90→100.0000005 ms with allowance 10, reversing first gives 30→19.9999995. Rounding that to 20 hides the loss. Rounding each original decimal to millionths first, ties toward positive infinity, then subtracting from 120 exposed 10.000001 loss on both readers. N19 also separates decimal ties from binary scaling. N09 blocked only because the original predicate bit survived rounding.
- **Hard limits N11/N13/N14.** On both readers the round-first profile still allowed 0.8899996 below 0.89 and 96 or 95.0000004 ms above 95. All three pass their predicates and stay within trend allowance. These are the three missed regression ids per reader, not evidence that a producer cannot enforce bounds.

## Strongest objection and review cost

**One protected suite could generate the inventory, keys and review view.** A producer could enforce the original, unrounded bounds directly or export an independent bound-pass bit per slot, guarded at 1 with zero tolerance. That bit was **not tested**. The producer would still need to enforce raw predicates, exact membership and multiplicity, reconcile supplied summaries and expose errors. Rejecting every native failure would wrongly block W01 and A01. A wrapper that pairs runs and decides approvals or gains is another comparator, not free producer support.

| Controlled work | Strict singleton alternative | Proposed comparison, on paper |
|---|---|---|
| Promptfoo W setup | 12 mirror definitions and baseline entries, 930-byte baseline | 12 native bindings, 2,198-byte study inventory |
| DeepEval W setup | 8 bit rows and summaries, 8 guarded entries instead of 2; baseline 285→786 bytes | 8 native bindings and rules, 344-byte study manifest plus policy |
| T07, eight-slot revision on each reader | Rename one key of eight and replace its baseline entry; Promptfoo 674→675 bytes, DeepEval 786→786 | Revise one predicate digest and binding, retain seven, rebind manifest, reference and policy |

These are artifact counts, not comparable total sizes or engineering estimates. Both approaches need reviewed definitions, protected collection records on each side and an eligible reference. Both must reconcile summaries, validate multiplicity and preserve original decimals. The study used manual mappings. It established neither automatic generation nor a second maintained list. A second independent list after T07 would be material; regeneration alone would not.

**T07/T08.** Kenya still scored 0 after `contains` became `icontains` or the DeepEval threshold changed from 0.5 to 0.75. Raw passed; singletons flagged a missing old key, not a definition mismatch. With revised files and updated policy hashes, both modes exited 0 for either review selection.

**No real authorization was established.** Each distinct manifest hash, exact reference hash, slot and predicate digest tuple needs its own fresh approval with a unique immutable id. The ledger aliases `old` and `fresh` group different tuples. Raw approval cannot authorize projected bytes. On paper, an independently verified old id gives INVALID for stale control **and** unapproved reference. Missing proof gives unverified control instead, still with the unapproved reference. A separately verified fresh id permits PASS with only `KE.cap` outstanding for that tuple.

**A01–07.** A reviewed 0.70→0.69 loses against zero allowance. At 0.75 the slot both improves and remains outstanding. A fix at 0.85 does not promote itself: 0.70 still passes against the original review. Promoting 0.85 and retiring the exception makes recurrence a new failure and 0.15 loss against 0.02. Keeping the exception on a passing reference is invalid. Strict output alone carries neither review state nor gain lists.

## What would reopen the decision

The first phase left native identities and errors, exact numeric channels, trusted controls and recurring edits unresolved. The native follow-up records [what worked](native-results.md#what-the-smaller-option-preserves), [scope and costs](native-results.md#controls-and-review-cost) and [its decision gate](native-results.md#decision-gate). See the [prototype decision](prototype-results.md) for the remaining gaps.

Any future shadow must keep the old pair authoritative and account for missing results. [Rollback](design.md#migration-plan) remains untested: restore the exact old invocation without proposed controls on npm, copy and Action. At the pinned clock, the [S1 and S2 vectors](../../../../fixtures/vectors.json) must reproduce both modes, streams, annotations and outputs. S1 passes either way; S2 warns at 0 by default but must exit 1 and fail the strict Action. A clean repeat cannot prove restored enforcement.

## Replay index

Pinned source `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, Node.js `v25.9.0`, `evals-baseline 1.0.0 (specification 1.0)`. The two input sets and hand labels were frozen before either replay. SHA-256 values below identify the oracle bytes and **expanded pre-replay inputs**, not the compact ledger files or trusted origin.

| Evidence and reconstruction instructions | SHA-256 |
|---|---|
| [Oracle, source hashes and expected slots](oracle.md) | `52c095707c0b565c7ed64bf00435d282b557bade0d727e10c0e00a1b08d637e3` |
| [Promptfoo findings](evidence/promptfoo.md) · [inputs](evidence/promptfoo-inputs.json) | `5477ff9a0f06e4ce08d3c6fb9c249293d060e3e06fedf1500410a4c0ece6e1af` |
| [DeepEval findings](evidence/deepeval.md) · [inputs](evidence/deepeval-inputs.json) | `550d9d2e8aedb4e95d3005401002d57d01d05132d7eaf9f768496115527ec47f` |

Use the reader recipes in isolated temporary storage. Resolve Promptfoo `policy` through `files` and DeepEval `pairs` and `modes` through `artifacts`. Preserve exact tokens and absent files. Check the hashes, then use each report's `record` and strict `check` instructions with its supplied baseline, raw before projections. Compare each output to the frozen id, not to the other reader.

- **166 primary reader/id pairs**, including unknowns. Each reader has two additional controls: authorized C11 and fresh T08, both exit 0 raw and projected. Reversals are variants, not more ids.
- **Promptfoo 0.125.1, results 3:** 21 saved-pair classifications, 56 constructed, four stand-ins or unsafe projections and two absent-file cases. The 192 row/mode results reuse 150 distinct strict calls by candidate and baseline bytes.
- **DeepEval single-turn, generator pin 4.3.3, reported version unknown:** 24 saved-pair classifications, 57 constructed and two absent-file cases. The original 181 strict checks cover 155 distinct reference/candidate/baseline triples. Static T09/T10/T12 reuse `R03.one` bytes, not its trust assumptions.

**DeepEval supplement.** After review, the identical T05 pair was sealed separately before one additional strict check. Use the `T05.one` reference in both roles (`8a3eceb09b59ef07a30e60068a37e95282d4ce90a39bf5eb3027482f87825f32`) with baseline `3b16d063392657ff3fa22c0898c3e428b3050fa675f96e48d02a616c7e8ead85`. The supplement seal is `aaa65bef4942d6463dfdd7acf29320d588b3a0e7c2b90b12f61bf80fc27ec5b3`. It adds no primary id, changes neither original seal and does not relabel any row.

[Planned work and open proof obligations](tasks.md) separate the study from the conditional [input](specs/assertion-inputs/spec.md), [decision](specs/assertion-decisions/spec.md) and [reporting](specs/assertion-reporting/spec.md) contracts.
