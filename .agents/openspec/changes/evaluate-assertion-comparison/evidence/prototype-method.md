# How the isolated prototype was measured

The study compared two decision rules on the same evidence **within each producer and mode**. It did not compare a new reader with an unguarded CLI and call the difference a v2 benefit. The [decision](../prototype-results.md) defers v2. The 1.x contract remains authoritative.

## Captures and denominators

The control was the unchanged `evals-baseline` 1.0.0 CLI, spec 1.0, at `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`. The study used macOS arm64, Node 25.9.0 and separate producer environments. Package setup needed network access. The runs used local deterministic providers and scorers, reduced environments, private state and disabled telemetry, not model calls or hosted evaluation. These precautions do not prove isolation from a hostile process.

| Producer | Dependency receipt (SHA-256) | New native exports | Edited derivatives | Forward input rows |
| --- | --- | ---: | ---: | ---: |
| P: Promptfoo 0.125.1, npm 11.21.0 | lock `4b0b4e34c6b555e78b6e718c3198acc4ffca65a53ab1011cd6388ea4b223f077` | 241, including 11 probe-only | 36 | 281 |
| D: single-turn DeepEval 4.3.3, CPython 3.15.2, private environment, 66 install artifacts | wheel `d81e2da8388046cce112ba55e5d218f8997f6b80e4574b3209b9e41ec8e7d089` | 195 | 28 | 237 |

Raw and singleton modes used separate captures. Per mode, P had 104 rows and D had 97. Each included the same 83 primary targets. P had 64 native pairs, 17 with edits and two missing a file; D had 71, ten and two. R01 lacked the reference and C12 the candidate. All 18 regression pairs per reader and mode were native. An edit retained parent lineage, not a new producer attestation. A native export says nothing about who enforced its checks.

The other P rows were 31 without the bound channel, 31 without direction correction and 11 with full-precision reversal. D added 32 without the bound channel and 11 with full-precision reversal. The [ledger](prototype-ledger.md) counts 518 forward rows, not unique commands. Two constructed Jobs holdouts repeated under both readers added four normalized inputs for v2 only. Reusing each reader's singleton N05 for `N05roundFirst` brought 522 input keys to 524 targets: 332 primary, 158 companions, four holdouts and 30 descriptive. Reuse is not independent replication.

## Who saw what

1. The label author used the [oracle](../oracle.md), change specs and frozen controls from the [earlier study](../native-results.md), not the new decisions. A separate pre-comparison challenge left the expectations, vocabulary and contract unchanged. This was not an independent regrade of every label.
2. Producer drivers knew the scenario, controls, paths and edits. Each custom adapter audited one side at a time against a protected inventory, selectors, predicate and policy, treatment claims and review evidence or its absence. It matched subject, case and revision, assertion, trial, scorer and multiplicity, not array position. P reconciled weights, named sums, counts, case grades and totals. D reconciled score multisets, passes, failures, errors and case counts. Missing, ambiguous, unscored or mixed evidence did not become a guessed score.
3. The scheduler joined reviewed slots, hid their names, ordered work by digest and restored aliases after execution. Both consumers received the same immutable facts: closed issue codes, slot IDs, decimal scores and verdicts or absence, direction, predicate, threshold, hardness, bound, allowance, required status and review state. Neither received filenames, case labels, ancestry, challenge flags or expected answers. Guarded strict also received mapped CLI signals and the CLI pass flag. This was **argument-level blinding**, not process isolation. Distinctive inputs could identify cases. Both consumers could share an adapter or audit bug.
4. A separate grader read the locked decisions and expectations. Exact agreement required status, distinct UTF-8-sorted side/reason/slot findings, gains and outstanding slot IDs. A setup refusal was not a detected regression. An independent decoder reproduced the cases digest, 1,640 arm grades and 54 aggregate blocks; checks challenged changed decisions, omissions, hashes, probes and aliases.

## Shared audit and competing rules

Both arms checked verdict contradictions, exact unrounded hard bounds, review legality, reference admissibility, outstanding exceptions, independent defects and final disposition. An invalid reference suppressed performance comparisons, gains and outstanding IDs. A persisting approved failure had zero effective allowance. The private solver supported one optional review, decimal spellings up to 64 bytes and absolute exponents up to 64. It was not a public schema or verifier.

- **Paired v2** compared eligible raw observations. It rounded each operand once to integer millionths, ties toward positive infinity. A pass becoming a failure was `new`; directional loss strictly above allowance was `loss`. A fix or negative loss counted as a gain.
- **Guarded strict** did not subtract the pair again. Raw used aggregate metrics. Singleton producers added stable higher-is-better trial keys: verdict bits, separate hard-bound bits where needed and numeric trends. Bits had zero tolerance. Trends used the policy allowance except for the approved failure. H used the rounded score; L used `120 − rounded latency`. The full-precision variant reversed before rounding. Only printed falls on protected keys with one sample on each side counted as slot signals: verdict → `new`, trend → `loss`, binary → both. The shared audit enforced bounds independently. An otherwise unexplained non-pass yielded `INVALID` with `control:strict-refusal:-`.

The forward command was `node src/cli.mjs check "$candidate" --baseline "$baseline" --strict`. The temporary protected spec 1.0 baseline projected reference case identity, selected metric means, samples and tolerances. It was not a stock `record` of all fields, a raw reference or an approval. The CLI alone did not supply the shared audit.

Forward output did not enumerate gains. For singleton diagnostics only, the driver ran `node src/cli.mjs record "$candidate" --baseline "$scratch" --tolerance 0`, then, **only on success**, `node src/cli.mjs check "$reference" --baseline "$scratch" --strict`. Reverse falls supplied gain IDs without replacing the protected forward verdict. P measured 77/83 primary rows, with four record refusals and two missing files; D measured 70/83, with 11 refusals and two missing files. Each recovered five primary gain IDs. Unavailable is not an empty gain set. Across singleton rows including companions, P used 58 extra distinct records and 82 reverse checks after reuse; D used 73 record calls including 12 refusals and 80 reverse checks. Calls and logical rows are different units.

## Review simulation and native behavior

A separate reviewer role outside the adapters inspected the sealed T07 and revised T08 Kenya references in both modes for both producers. `KE.cap` failed on Mombasa with score zero. Four temporary in-memory Ed25519 key pairs signed eight approvals. A separate process checked pinned roots and a tuple binding the manifest digest, exact reference digest, slot ID and predicate digest. The 52 checks covered valid old and renewed grants, stale coordinates, withheld or changed evidence, outsiders and cross-profile reuse. A wrong root stopped verification. Byte probes included four bit flips and 12 whitespace appends.

T07 had a valid old review but candidate drift. On the **same revised T08 bytes**, the old grant was stale and absence was unverified; both left an unapproved reference and `INVALID`. A fresh grant allowed `PASS` with `KE.cap` outstanding. D could reuse an identical old tuple for W; P's weighted W used a separate simulation. Other fixture grants were local controls, not additional independent reviews. File pins could be replaced together. The exercise proved neither human authority, organizational separation, key custody, revocation or replay protection, nor honest scoring or treatment. Eligibility is not authorization.

| Default path | Observed limits |
| --- | --- |
| P | Missing or duplicate assertions and repeated trials could exit 0. An ordinary Peru failure and a thrown C13 assertion both produced false/zero and raw exit 100. Reason text could be imitated; provider errors were separate. Native C13 was scored; the explicitly unscored primary was edited. A score-only object yielded failed zeros. C14 could retain a custom error alongside true/one and exit 0. Latency 96 passed the 110 predicate; only the added 95-ceiling bit forced exit 100. |
| D | All 195 `evaluate` calls returned. Of 368 separate default per-case `assert_test` calls, 279 returned, 59 raised `AssertionError`, 22 `MissingTestCaseParamsError` and eight `RuntimeError`. C13's isolated throw had no score and raised `RuntimeError`; scored zero raised `AssertionError`. For C14, setting one then throwing or returning an explicit error removed the score; the mixed primary required an edit. Score-only B returned on four cases, empty Brevity errored on four, and duplicate t1 returned. All 223 loads/recounts returned even with corrupted totals. Loading was not validation. |

After review, a stale edited H trend in N02 exposed a gap. P's custom adapter rejected it for both arms. D's strict path missed it even in reverse; a raw paired loss did not prove mirror integrity. The separate [P](prototype-mirror-p.md) and [D](prototype-mirror-d.md) equality screens caught that edit. They were not blind, did not feed decisions and do not establish general parity.

## Operating cost observed in the study

Each edit started independently from the same eight-slot failed-Kenya base, not from the other edit or P's 12-slot weighted W. Cells show **observations / metric groups / native export bytes**.

| Producer and mode | Base | Add France only | Change Kenya predicate |
| --- | ---: | ---: | ---: |
| P raw | 8 / 2 / 24,565 | 9 / 3 / 25,997 | 8 / 2 / 24,570 |
| P singleton | 16 / 10 / 32,111 | 18 / 12 / 34,511 | 16 / 10 / 32,119 |
| D raw | 8 / 2 / 4,042 | 9 / 3 / 4,484 | 8 / 2 / 4,049 |
| D singleton | 16 / 10 / 6,629 | 18 / 12 / 7,396 | 16 / 10 / 6,633 |

P added `FR.initial` (`^P`, 223 bytes) or changed `KE.cap` from `contains` to `icontains` with a revision (53 bytes). D added `FR.exact` (44 framed bytes) or changed 0.5 to 0.75 at revision 2 (78 bytes). Each add needed one new mapping and generated one extra singleton pass key. Each change replaced one of eight keys and retained seven. Generation avoided a second hand-maintained list, not review of the scorer, selector, manifest, predicate, reference and policy. Strict also needed emission identity, polarity, tolerance, mapping and baseline review.

- **P:** all six captures exited 100, preserving the failed slot. Adding France moved raw passes/failures from 7/1 to 8/1 and singleton from 14/2 to 16/2. Even regenerated base bytes changed. All six old bindings were stale; each renewal used a 253-byte tuple and 317-byte acknowledgment.
- **D:** each evaluation had three passing cases and one failing case. Across 24 separate default case calls, base and revision raised once per mode on Kenya. The France-only addition passed France but produced three missing-parameter errors per mode where evaluation skipped the metric. Routing or skipping needs a separate coverage check. Base grants still matched; edits made old grants stale. All six simulated renewals matched. Neither exercise measured human approval time.

Physical **lines / bytes** below describe the implementation measured, not a proposed product size. Included slices are not extra charges. Raw extraction and review are not free native features; the trial reused the same adapters rather than implementing an optimized adapter for each arm.

| Work | P | D |
| --- | --- | --- |
| Producer | provider 21 / 657; generator 75 / 3,948 including keys and mirrors 11 / 558 | producer and definitions 279 / 11,437 including at least 21 / 847 singleton transformations |
| One-sided evidence | audit 135 / 7,552 including mirror math 22 / 875; sums 62 / 3,184; facts 26 / 1,249 | audit and adapter 192 / 8,193 |
| Strict projection and execution | channel 24 / 946; driver 58 / 2,963 | projection 42 / 1,825; mapping 29 / 960; driver 112 / 4,514 including reverse 16 / 821 |
| Study-only support | stimuli 68 / 3,842; run 71 / 3,648; maintenance 81 / 5,097; edge probes 55 / 3,534 | preparation 99 / 3,697 including local review 14 / 757; capture checks 113 / 4,329; maintenance 68 / 3,223; probes 81 / 3,620; receipts 59 / 3,454 |

The decision core had 201 lines: **160 shared**, 24 paired-only and 17 guarded-strict-only. Another 330 test lines and 91 mutation-runner lines supported the experiment. The later screens added 14 / 667 for P and 15 / 847 for D outside the comparison. These slices exclude a production trust service and do not price the independent reviewer, orchestration, deployment or maintenance. Neither line counts nor one pair of edits measures labor, runtime overhead, adoption or portability.

## Receipts and replay boundary

From this evidence directory, `shasum -a 256 prototype-ledger.json` should give `6c9e49122015923a82054db7acc9aa6f1a4a4b40c663f9c42c546d625ef44b94`. A checkout can inspect the [compact data](prototype-ledger.json), pair `columns` with each row, group targets by cohort, reader and mode, and reconcile decisions and checks with the [tables](prototype-ledger.md). It cannot reconstruct the native bytes, verify signatures or rerun the prototype. The local scripts, environments, logs and raw reports are not repository deliverables.

The JSON `pins` map records SHA-256 by study-relative name. With the private study tree, verify each byte digest before use:

1. Start at `p/freeze.json` (1,179 files), `d/seal.json` (742) and `d/index.json`. Follow their file hashes to captures, parents, profiles, code and temporary controls. Check both `trial/index.json` files and their source and command receipts: `p/trial/evidence/cli.json`, `d/trial/commands.json` and `d/trial/audit.jsonl`. Use their recorded argv, exits and output hashes, not command counts as row counts. Fresh producer captures require new seals and reviews; timestamps and IDs can change.
2. Check `protocol/contract.md`, `vocabulary.md` and `expectations.json` under `protocol`, then both `trial/inputs.jsonl` files. The SHA-256 of `core/audit.mjs`, `core/decide.mjs`, `core/decimal.mjs` concatenated in that order without separators was `12035b8b56c13697fff79469ea95ca7b292c74addc1077a6922a710a8f4d4966`.
3. For review replay, use the original signed records and sealed siblings, not newly issued grants. In a fresh private `trust` output area with the original scripts and inputs, run `node trial.mjs "$ROOT_SHA256"` using the separately supplied root digest `ad7ff2d7653638c32659b3bd534bb83f185509adc266a836fb4aa1137268641a`. The `proof.json` digest was `4cdd8ecf294e3e8fc02b75760f553c2e5f6e6dba01271f714710fba4b956bb56`.
4. For decision replay, use a disposable copy with the original layout, Node 22 or later and empty output paths. The writer refuses replacement. From its root, set `P_INPUT_SHA256` and `D_INPUT_SHA256` from the respective input pins. Run `node audit/execute.mjs "$P_INPUT_SHA256" "$D_INPUT_SHA256"` without expected answers. Compare `executionHash` and the actual `audit/execution.json` digest with its pin. Only then pass that matched digest to `node audit/grade.mjs "$EXECUTION_SHA256"`. Compare `casesHash` and `summaryHash` and the bytes of `audit/cases.jsonl` and `audit/summary.json` against their pins. The grader does not rerun either solver.

A fresh offline replay on Node 25.9.0 passed all 46 decision and grading tests. It used the frozen adapter inputs, not previous outputs. It reproduced the execution, cases and summary byte for byte, including the three excess diagnoses in the singleton comparison. It did not rerun the native frameworks or verify producer identity. The local input-only archive has SHA-256 `29615035d0f629252f49afcfedd389d4a05036a2bcdca1de764a49b07c2a3aa1`.

These receipts identify the measured files. They are not an independently authenticated archive of the runner, dependencies or review authority.
