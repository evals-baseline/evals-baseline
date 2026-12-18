# Prototype evidence ledger

The raw 1.x CLI reported a fall in the expected **group** for 5/18 regressions per reader. It identified the expected **assertion** in 0/18. The protected `single` CLI identified 18/18, but still let 28 Promptfoo and 25 DeepEval invalid cases pass. A CLI check, the strict comparator and the prototype are different measurements.

[Data-only ledger](prototype-ledger.json) · SHA-256 `6c9e49122015923a82054db7acc9aa6f1a4a4b40c663f9c42c546d625ef44b94`. Run `shasum -a 256 prototype-ledger.json` beside the file. It contains synthetic observations, not runnable code, export bodies or command transcripts.

[Prototype results](../prototype-results.md) describe the experiment and its limits. Only the evidence ships here. The adapters, comparators, input exports and replay records were scratch experiments, not new product features. In `pins`, `evidence/` refers to the [earlier Promptfoo](native-promptfoo.json) and [DeepEval](native-deepeval.json) records in this change. All other names, including `protocol/`, `audit/`, `p/` and `d/`, identify scratch artifacts by digest. They are not repository paths or commands.

## Reading a row

Zip `columns` with each array in `rows`. All indexes start at zero; null means unavailable or inapplicable. `P` = Promptfoo, `D` = DeepEval. Select a `cohort`, reader and mode **before** counting. `id` identifies the stimulus; `target` selects the frozen expectation. Use `(reader, mode, id, target)` for rows and `key` for distinct executions.

- 524 rows = 332 primary + 158 companions + 4 holdouts + 30 descriptive (ungraded). There are 522 execution keys. Each reader's `single/N05` has two targets, `N05` and `N05roundFirst`, on one execution. The four holdout rows repeat the same two constructed Jobs contrasts across readers; no CLI ran. Profiles, aliases and readers are not independent replications.
- `origin` lists reference then candidate. `shapeOnly` flags a structural stand-in, not proof that a native runner can produce the intended state. `review` is the proof state or null. `key` and all `*Hash` fields index `sha256`: input with reader, reference, candidate, controls, original facts (`sourceFactsHash`), blinded facts (`factsHash`), forward baseline, CLI evidence and reverse baseline. `pins` identifies source snapshots by logical artifact name.
- `expected`, `v2`, `strict` and `reverse` index `decisions`. Each preserves status, exact `side:reason:id` findings, gains and outstanding IDs. Sides are `ref`, `cand` and `control`; `-` means no ID. `strict` uses forward evidence; `reverse` adds the measured reverse probe. A non-PASS blocks. A false block blocks an expected PASS. Exact means equality of all four fields, not just the status.
- `cli`, `reverseCli` and `priorCli` index `checks`. The last is the earlier study's primary check by stimulus, **not** another trial. Read it only on primary rows. `probe` is `measured`, `refused`, `absent` or null outside `single`. A measured probe with no attributed rise is not a missing probe.
- `drops` entries are `[printed group, baseline score, baseline count, observed score, observed count, drop, tolerance, assertion ID, channel kind]`. Scores are decimal strings. Reverse checks swap the sides; a reverse drop indicates a forward rise. `issues` counts structural codes and the nonblocking `cases-changed` advisory. `classification` separates pass (0), mapped or unattributed block (1), refusal (3) and missing-baseline setup failure (3).
- `credit` lists matching candidate findings or, for reverse, matching gain IDs. Null means not graded here. Require the exact registered singleton key and one sample per side. Match `bit` to `new`, `trend` to `loss`, `bound` to `hard`, and `binary` to `new` or `loss` on that ID. Never infer `hard` from a bit. Count a regression hit once if credit is nonempty and the expected status is REGRESSION. C05 has a real loss but is INCOMPLETE; it is the 19th mapped `single` case, not a 19th regression.

## Primary results

Each reader has 83 targets per mode. Expected PASS / REGRESSION / INCOMPLETE / INVALID: P 17/18/9/39, D 18/18/9/38. In **each** mode P has 64 native pairs, 17 with edits and 2 with an absent side; D has 71/10/2. All 18 regressions per reader have native pairs. This describes the exports, not the provenance of every control.

| Reader and mode | CLI 0 | 1 with fall | 1 without fall | 3 refusal | 3 setup | Named hits / 18 | False blocks | Non-PASS given exit 0 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| P raw | 65 | 6 | 9 | 2 | 1 | 0 | 0 | 48 |
| D raw | 50 | 8 | 8 | 16 | 1 | 0 | 5 | 37 |
| P single | 45 | 19 | 16 | 2 | 1 | 18 | 0 | 28 |
| D single | 43 | 19 | 18 | 2 | 1 | 18 | 0 | 25 |

R01 is the setup failure in each row. It counts as neither blocked nor passed. The last column matches `cli.missedBlocks`; counting all unblocked non-PASS cases instead adds R01. Both modes refuse C12 and P T06 or D R11. D raw also refuses C14, S06, five expected passes (N03, N12, N16, N18, Z01) and seven regressions (N04, N05, N07, N09, N13, N14, N19). Those seven direction conflicts explain why D raw blocked 12/18 but reported a falling group in only 5/18. P raw blocked 5/18. Both passed W02, W04, N06, N08, N11 and N17; P also passed the seven D refused.

Both studies' raw hits are C03 (accuracy), A02 and A06 (A), N02 and N22 (H). None names a protected assertion. Other current raw falls are C05 and, on D, invalid S01 and S03. The earlier P C13 used a scored native throw. The new primary uses an edited unscored value: exit 1 stayed the same, but a fall became `sample-count` in raw and `missing-metric` in `single`. The native throw is now `C13native` (REGRESSION). The earlier P mix was 65/16/2. Across 332 primary checks the exit codes agree; 330 also agree on normalized falls and issue counts. Export hashes differ between studies. This is not byte-for-byte replay of the old inputs.

| Reader / arm | Rows | Status exact | Findings exact | Gain set exact | Outstanding set exact | All exact | Hits / 18 | Gains / 5 | Refusals | False blocks |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P v2, each mode | 83 | 83 | 81 | 83 | 83 | 81 | 18 | 5 | 0 | 0 |
| D v2, each mode | 83 | 83 | 82 | 83 | 83 | 82 | 18 | 5 | 0 | 0 |
| P raw strict | 83 | 71 | 65 | 78 | 83 | 62 | 6 | 0 | 4 | 0 |
| D raw strict | 83 | 66 | 61 | 78 | 83 | 59 | 6 | 0 | 14 | 5 |
| P single strict | 83 | 83 | 81 | 78 | 83 | 76 | 18 | 0 | 0 | 0 |
| D single strict | 83 | 83 | 82 | 78 | 83 | 77 | 18 | 0 | 0 | 0 |
| P single reverse | 77 | 77 | 75 | 77 | 77 | 75 | 18 | 5 | 0 | 0 |
| D single reverse | 70 | 70 | 69 | 70 | 70 | 69 | 18 | 5 | 0 | 0 |

The comparator hit test requires an expected `cand:new`, `cand:loss` or `cand:hard` finding with matching ID and reason. Raw strict caught C03, W02, N11, N13, N14 and N17 by hard failures. It refused A02, A06, N02 and N22 on both readers, plus N04, N05, N07, N09 and N19 on D among regressions. It passed N06, N08 and W04 on both, plus those five on P. D raw strict also falsely refused the same five expected passes as its raw CLI. An unexplained block is not a hit.

- Raw strict full-decision misses on both: A02–A04, A06–A07, C03, C05, N02, N04–N09, N17–N19, N22, W02, W04. Add P R08 or D N03, N12, N16 and Z01.
- V2 added `control:approval-stale:A` on A07 and P added `control:approval-unverified:KE.cap` on R08. Both remain INVALID. These are also the `single` strict and reverse finding mismatches. Forward strict additionally missed gains A03:A, A04:A, N18:L, W02:KE.cap and W04:KE.A. All comparator arms recovered the 10 P and 7 D outstanding entries on their measured subsets.
- Reverse was absent on C12 and R01; refused on C04, C05 and R11 plus P T06 or D C13, C14, D01–D05 and S04. Reverse exit 0/1 counts were P 49/28 and D 53/17. Only five checks per reader identified expected gains. Reverse decisions equaled v2 wherever measured; the missing cases are not successes.

## Other targets

Counts below are per profile, never pooled into primary totals. Origins are native pairs / pairs with edits. Exact counts include status, findings, gains and outstanding. Every graded companion matched v2 status. No companion arm falsely blocked a PASS.

| Profile | Origins | Rows | CLI hits / regressions | v2 exact | Strict exact | Reverse exact / measured |
|---|---:|---:|---:|---:|---:|---:|
| P raw | 5/4 | 9 | 0/1 | 9 | 6 | — |
| D raw | 7/4 | 11 | 0/0 | 11 | 9 | — |
| P single | 6/4 | 10 | 2/2 | 10 | 10 | 10/10 |
| D single | 8/4 | 12 | 1/1 | 12 | 12 | 9/9 |
| P noBound | 31/0 | 31 | 12/15 | 30 | 27 | — |
| D noBound | 32/0 | 32 | 12/15 | 31 | 28 | — |
| P unoriented | 31/0 | 31 | 12/15 | 30 | 24 | — |
| P full | 11/0 | 11 | 5/7 | 11 | 8 | — |
| D full | 11/0 | 11 | 5/7 | 11 | 8 | — |

Raw strict missed X01 and X01native plus P C13native. D had no reverse measurements for C14native, C14returnNative or X02. On `noBound`, the CLI missed N11, N13 and N14; strict caught all three. Strict missed A07 and gains A03, A04 and N18. `unoriented` added N04, N05 and N19 misses. On `full`, strict missed N05reverse, N19 and the N18 gain. V2 missed only A07 where present. The two holdouts per reader matched exactly, including both gains. All 12 P and 3 D descriptive pairs per raw or single profile were native and ungraded.

## Reconciliation recipe

To recount the published results, select rows by cohort, reader and mode, then compare the decision indexes for exact matches. For field-level matches, compare the indexed decision fields. Exclude null arms from that arm's denominator. For named CLI hits, filter to expected REGRESSION and count nonempty `checks[cli].credit`. For the historical group count, use `checks[priorCli].drops` and the group names above instead. The deeper checks below used the original scratch records.

1. Verify the source digests in `pins` against the frozen contract and audit report. Join each reader's indexed input to its immutable export and control hashes. Check command exits and bytes against P's CLI manifest and D's indexed audit records. Compare the historical Promptfoo comparison/check/line tables and DeepEval ID/check tables separately; expand DeepEval's short signal keys before comparing.
2. Parse each printed fall, verify baseline minus observed equals the reported drop and exceeds tolerance, then match the registered channels. Treat sample-count and missing-metric as structural blocks even without a fall. Distinguish an unreadable run or metric from missing setup. Compare the resulting down/up lists to the recorded signals. This checked 518 forward and 178 measured reverse CLI inputs, not 524 independent runs.
3. Bind the receipt by `key` and `factsHash` in `audit/execution.json`. Look up `protocol/expectations.json` by reader and target, not stimulus. Compare the four decision fields separately and together. Count matching gain and outstanding IDs by intersection. Keep comparator refusal (`control:strict-refusal:-`) separate from CLI refusal. All 1,640 arm grades and 54 reported aggregate blocks matched `audit/cases.jsonl` and `audit/summary.json`, including the setup convention above.
4. The independent decoder expanded the indexes, reconstructed signals and grades, and serialized the 524 cases in receipt order as compact UTF-8 JSON with LF after each case. It reproduced SHA-256 `f7004a27cc6c6605f3b2da287b973e4eb6104d856e9a0304fd1bfa5a0d1a6b21`. Separate in-memory changes to a decision, drop, reference hash, probe state and alias row each failed the relevant comparison. The ledger preserves graded decisions, not the raw logs. Its counts can be checked without the private working files; regenerating the original observations requires those files.
