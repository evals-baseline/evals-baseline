# Promptfoo: what changed behind the same mean?

The saved weighted reference and the constructed W02 candidate both scored **15/16**. Strict 1.x passed. With one simulated bit per check, the same CLI named Peru's loss. It did not report Kenya's recovery, distinguish the three causes of Peru's regression or prove the producer enforced anything. Conversely, N11 passed even with separate verdict and score keys. A producer checking the original floor could catch that case. **Neither native enforcement nor the paper replacement is established by this replay.**

## Evidence boundary

- [Frozen oracle](../oracle.md), SHA-256 `52c095707c0b565c7ed64bf00435d282b557bade0d727e10c0e00a1b08d637e3`. [Input ledger](promptfoo-inputs.json), **expanded** pre-outcome SHA-256 `5477ff9a0f06e4ce08d3c6fb9c249293d060e3e06fedf1500410a4c0ece6e1af`. This includes bindings, challenges and review tuples, not just exports. The two readers froze inputs before either replay. No label changes.
- Checkout `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, Node.js `v25.9.0`, source CLI `evals-baseline 1.0.0 (specification 1.0)`. Local files only. The ten saved exports identify Promptfoo `0.125.1`, results `3`. The fixture generator sets `PROMPTFOO_FAILED_TEST_EXIT_CODE` to `0`. Saved fields corroborate observations, not a blocking process, stable repeat identity, scorer provenance or a signed approval. No producer, model, third-party tool or proposed comparator ran.
- **Measured** from the checkout root, with fresh temporary destinations and supplied baselines. One `record` per distinct present reference. A `check` consumes the selected baseline, **not** a second run file or the external inventory. Raw checks precede the corresponding transforms. Identical candidate/baseline bytes reuse one strict result, including when the required controls differ.

```sh
node src/cli.mjs --version
node src/cli.mjs record "$reference" --baseline "$temporary" --tolerance 0
node src/cli.mjs check "$candidate" --baseline "$baseline" --strict
```

Of 55 record attempts, 53 wrote baselines. E and s_E refused with exit 3; Z and s_Z wrote partial baselines excluding raw cost. The 631 selected metric occurrences across 188 recordable row/mode comparisons agreed with the recorded values and samples. The four others are R01 (no reference) and R05 (refusal), two modes each. R05 uses only a separately frozen, deliberately partial comparison probe, not a successful record. No shipped baseline was used or changed. W's temporary `record` wrote two metrics, four cases. It is **not** a bundled weighted baseline.

## Counts, not a match rate

83 primary comparisons, plus C11authorized and T08fresh separately. Each has raw and singleton runs; 11 L rows also have two reversal runs. That gives 192 row/mode results (136 exit 0, 51 exit 1, 5 exit 3), from 150 distinct strict calls (97/48/5). The two companions both gave 0/0. No exit 2 in the observed sequence. Counts below exclude companions and use **exit 0 / 1 / 3**. Q profile uses the round-first column for L only, singleton otherwise.

| Frozen decision | Rows | Raw | Singleton, L unreversed | Q profile |
|---|---:|---:|---:|---:|
| PASS | 17 | 17/0/0 | 17/0/0 | 17/0/0 |
| REGRESSION | 18 | 13/5/0 | 6/12/0 | 3/15/0 |
| INCOMPLETE | 9 | 1/7/1 | 0/8/1 | 0/8/1 |
| INVALID | 39 | 34/3/2 | 30/8/1 | 30/8/1 |
| Total | 83 | 65/15/3 | 53/28/2 | 50/31/2 |

**Source split.** The 21 saved raw pairs exclude stand-ins: C01, C03–04, C06–11, W01, W03, T09–10, T12, R03–05, R08–10, Z01 (raw 17/4/0, singleton 16/5/0). External challenges are still constructed. C12 and R01 lack a file (0/0/2 both). C13–14 lack the native error state; C14 uses unchanged G→G bytes only as a stand-in. T06 and R11 lack a safe projection to bits (these four: 2/1/1 and 1/3/0). The other 56 use constructed raw bytes (46/10/0 and 36/20/0; Q 33/23/0). **All** added metrics are simulated. L alone: exact reversal 8/3/0, round-first 6/5/0. The 18 regression labels include no measured producer process. Even a right exit with a wrong cause, omitted gain, missing approved failure or unidentified observation does not count as a full match.

## Reading the replay

- **Truth** gives the frozen decision, side, identity and reasons. P = PASS/0, R = REGRESSION/1, U = INCOMPLETE/3, I = INVALID/2. Candidate unless `ref` or `ctl`. `h`, `n`, `l` = hard breach, new failure, excess loss. `+` gain, `~` outstanding. All unlisted sets empty; no candidate performance from an invalid reference. `*.x` means FR/JP/PE/KE, `CC.*` means cap and fmt. Unknown extras have no reviewed id.
- **Raw / Bit** are actual strict outputs, not the requested decisions. `0` = no findings except noted advisories. `1` = strict failure; `3` = could not compare. `↓` is `below-baseline` (bits 1→0, one sample, tolerance zero); `m` = `missing-metric`, `#` = `sample-count` (4→3 unless specified), `c` = `cases-changed` warning, `e` = one `testErrorCount` error note, `>` = more samples note, `x` = extra-key note. `a` = accuracy, `f` = format. Prefix all keys with `agent :: `; append `.bit` to Bit slot names unless `.score` specified. Non-numeric Bit runs also note original readable aggregate names as extra, not compared. The CLI never emitted the `+` or `~` lists.
- **Producer still needed** gives the manual attribution beyond strict on the strongest alternative. `K` = exact protected membership/multiplicity and coverage including absent trials; `V` = typed verdicts, raw hard rules and bounds; `S` = native error and summary reconciliation; `B` = authorized inputs, treatment, selectors, scorer and revision; `A` = eligibility, exception and review evidence; `G` = report gains/outstanding ids. Each row inherits protected collection and complete scoring evidence. These are requirements, not observed successes. **Producer-assisted outcome UNKNOWN for every row**, including clean controls. A producer failing every native failure would wrongly block W01, A01 and N15. A wrapper pairing the two runs to decide approvals, gains and loss reasons would be another comparator.
- **Paper** is a hand forecast, not execution. `=` means the proposed rules predict the entire Truth cell on the same evidence under the frozen profile and trusted prerequisites; `?` means conditional only on the missing state named below. The forecast applies to raw **and** the same augmented bytes only if a reviewed profile can also account for every added definition, bit, score, count and weight without double-counting the underlying slot. For L, use original latency and verdict on all four pairs, never a reversed score as the original. No such instrumented profile or authenticated collection was demonstrated. Without a supported profile or verified bindings the proposal must reject rather than inherit the forecast. The ledger is study notation, not valid public controls.

### Coverage and weighting

| Id | Pair / truth | Raw | Bit | Producer still needed | Paper |
|---|---|---|---|---|---|
| C01 | G→G2 P eight unchanged | 0 | 0 | K | = |
| C02 | G→flip P same eight reordered | 0 | 0 | K B | = |
| C03 | G→F R KE.cap h n l; fmt passes | 1 ↓a 1→0.75 | 1 ↓KE.cap | V | = |
| C04 | G→E U PE.* unscored; six scored | 1 #a,f e | 1 m PE.* e | K S | = |
| C05 | G→mixed U PE.* unscored **and** KE.cap h n l | 1 #a,f e ↓a 1→0.666667 | 1 m PE.* e ↓KE.cap | K S V | = |
| C06 | G→K3 U missing KE.* | 1 c #a,f | 1 c m KE.* | K | = |
| C07 | G→I I unexpected Italy/Rome cap,fmt; missing KE.* | 0 c | 1 c m KE.* x IT.* | K | = |
| C08 | G→X I unexpected extra ×4 | 0 x extra | 0 x *.extra | K | = |
| C09 | G→M U missing *.fmt | 1 m f | 1 m *.fmt | K | = |
| C10 | M→M I protected G; ref and candidate missing *.fmt | 0 | 0 | K B | = |
| C11 | M→M I ctl inventory missing; omissions unknowable | 0 | 0 | B | = |
| C11authorized | M→M P independently allow four cap only | 0 | 0 | B K | = |
| C12 | G→absent U candidate file missing | 3 bad-run | 3 bad-run | K | = |
| C13 | G→noCap U PE.cap unscored only; seven scored | 1 #a | 1 m PE.cap | S K | ? |
| C14 | G→G I PE.cap score and explicit scorer error | 0 | 0 | S V | ? |
| W01 | W→W P ~KE.cap | 0 | 0 | A G | = |
| W02 | W→swap R PE.cap h n l, +KE.cap | 0 | 1 ↓PE.cap | V A G | = |
| W03 | W→W I ref KE.cap hard, no approval | 0 | 0 | V A | = |
| W04 | left→right R KE.B n l, +KE.A | 0 | 1 ↓KE.B | A G B | ? |

**Captured raw controls.** Each strict check used b01 from G. The text below replaces only the temporary input directory with `<inputs>`. All three stderr streams were empty.

C01, G2, exit 0:

```text
evals-baseline 1.0.0 (specification 1.0) check "<inputs>/b01.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
evals-baseline: no findings
```

C03, F, exit 1:

```text
evals-baseline 1.0.0 (specification 1.0) check "<inputs>/b01.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
below-baseline "agent :: accuracy": 0.75 over 4 samples is below the baseline 1 over 4 samples by 0.25, more than the tolerance 0
evals-baseline: 1 finding; exit 1 (--strict)
```

C04, E, exit 1:

```text
evals-baseline 1.0.0 (specification 1.0) check "<inputs>/b01.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
sample-count "agent :: accuracy": the baseline holds 4 samples and this run holds 3
sample-count "agent :: format": the baseline holds 4 samples and this run holds 3
note: "agent": 1 errored test(s) in this run (promptfoo testErrorCount)
evals-baseline: 2 findings; exit 1 (--strict)
```

**Native observations.** G and G2 each have 4/0/0 tests (pass/fail/error), 8/0 assertions, sum of case scores 4. F has 3/1/0, 7/1, sum 3.5. Its failed Kenya grade has a normal assertion explanation and two scored components. E's Peru has null `gradingResult`, not two measured zeroes: 3/0/1, 6/0, sum 3. C05 retains `failOn: Peru` and adds `answers: {Kenya: Mombasa}` in `config.providers[0].config`; substitute F's whole Kenya row into E. Result 2/1/1, 5/1, sum 2.5, a = 2/3, f = 3/3, latency sum 8. C13 removes only the observed Peru capital component. C14 keeps G intact. Their error claims are external hypotheses, not native fields: the files alone show a missing component and a clean G respectively. Need one graded Peru case with a supported component error, surviving format, and a second with both error and score. An assertion's `error` explanation is not that state.

**W is not eight equal votes.** Each case has `contains` (implicit 1) and initial regex `^[A-Z]` (3) under accuracy, then format (implicit 1). The failed capital case has accuracy 3/4; overall case score 4/5. Three perfect cases give prompt accuracy sum/count/weight 15/8/16, value 0.9375, format 4/4/4, total case score 3.8, 3/1/0 tests, 11/1 assertions. W01 and W02 make only KE.cap noncritical and approved. W02 replaces the entire answers map with `{Peru: Quito}`. Kenya returns Nairobi, Peru Quito. Both initial and format checks stay true. The failed case moves, with the same totals and case digest `e6c6ecf167ab`. The mirror adds 12 distinct names, keeps the weight-3 checks, 22/2 assertions. W04 instead has one Kenya test with A contains Nairobi and B format, both named accuracy, weight 1, both noncritical, A approved. Mombasa (0,1) → Nairobi! (1,0); both totals 1/2/2, case 0.5. The definitions distinguish them in this construction; require a real two-property export with stable bindings, not occurrence indexes.

Measured W02, first raw `swap:b05`, then `s_swap:b06` (stable lines):

```text
evals-baseline: no findings
below-baseline "agent :: PE.cap.bit": 0 over 1 sample is below the baseline 1 over 1 sample by 1, more than the tolerance 0
note: 2 metric(s) only in this run, not compared (rule 3): "agent :: accuracy", "agent :: format"
evals-baseline: 1 finding; exit 1 (--strict)
```

### Identity and review

| Id | Pair / truth | Raw | Bit | Producer still needed | Paper |
|---|---|---|---|---|---|
| T01 | t12→t21 P two trials reorder | 0 | 0 | K B | ? |
| T02 | t12→t1 U missing KE.t2 | 1 c #a 2→1 | 1 c m KE.t2 | K B | ? |
| T03 | t12→t11 I duplicate KE.t1 and missing KE.t2 | 0 c | 1 c m KE.t2 > KE.t1 1→2 | K B | ? |
| T04 | t12→t13 I unknown t3 and missing KE.t2 | 0 c | 1 c m KE.t2 x KE.t3 | K B | ? |
| T05 | t12→t12 I KE.t2 capital version 2 not 1 | 0 | 0 | B | ? |
| T06 | left→blind I ambiguous KE.A and KE.B | 3 unreadable-metric a | 1 m KE.A,KE.B; a unreadable note | B K | ? |
| T07 | F→rev I KE.cap definition changed | 0 | 1 m KE.cap x KE.icap | B A | ? |
| T08 | rev→rev I ctl stale old review; ref KE.cap unapproved | 0 | 0 | B A | ? |
| T08fresh | rev→rev P fresh approval, ~KE.cap | 0 | 0 | B A G | ? |
| T09 | G→G I wrong Kenya revision 2, KE.* | 0 | 0 | B | ? |
| T10 | G→G I KE.cap scorer version absent | 0 | 0 | B | ? |
| T11 | G→twice I duplicate KE.cap; nine observations | 0 > a 4→5 | 0 > KE.cap 1→2 | K B | ? |
| T12 | G→G I KE.cap alternate@1 not capital@1 | 0 | 0 | B | ? |

T01–05 use **constructed** `vars.trial` on repeated Kenya capital tests, not a discovered selector for native repeats. The saved examples run once. Trial ids are independent of test order and transient row id. T05 and T09/10/12 change only external controls. Their singleton keys and bytes stay unchanged. This replay did not test a trusted producer that encodes changed revisions or scorers in new keys, or rejects a missing version before export. T06 removes both observed `assertion` objects, leaving declarations intact. No safe bit mapping: the Bit column uses the same blind candidate against the singleton baseline. Missing keys do not establish ambiguity. Need a paired real repeat export with stable trial and scorer records, a second reordered run, and the changed binding independently attested. T11 also needs proof that the duplicate is the same scorer and trial, not another approved check.

T07 holds Mombasa and bit 0 fixed; `contains` → `icontains` changes only the Kenya definition and consequent explanation. The aggregate baseline bytes remain b11. The new mirror key intentionally changes; missing old key is not a predicate comparison. T08 holds both revised files, inventories and reference bindings fixed; only the review selection changes. `review.old_raw` lists the original inventory, F, KE.cap and original predicate. `fresh_raw` lists the revised inventory, rev, same slot and revised predicate. Separate `_single` tuples list the corresponding instrumented bytes.

The sealed ledger reuses aliases such as `old`, `fresh` and `initial` across raw and augmented tuples. They are **study labels, not authorization IDs**. Each distinct manifest/reference/slot/predicate tuple requires its own unique, immutable authorization ID. Approval of raw bytes cannot authorize instrumented bytes. With an authenticated old tuple the paper decision is stale approval plus unapproved reference. With no such proof it is unverified approval plus unapproved reference, not proved stale. **T08fresh is conditional only**: each view needs a separately protected fresh authorization and verification trace for its revised tuple. Neither option supplied that proof.

### Approval, promotion and reference

| Id | Pair / truth | Raw | Bit | Producer still needed | Paper |
|---|---|---|---|---|---|
| A01 | A 0.70→0.70 P ~A | 0 | 0 | A G | ? |
| A02 | A 0.70→0.69 R l 0.01 > 0, ~A | 1 ↓A | 1 ↓A.score | A G | ? |
| A03 | A 0.70→0.75 P +A ~A | 0 | 0 | A G | ? |
| A04 | A 0.70→0.85 P +A fixed | 0 | 0 | A G | ? |
| A05 | A 0.70→0.70 after A04 P ~A | 0 | 0 | A G | ? |
| A06 | A 0.85→0.70 R n l 0.15 > 0.02 | 1 ↓A | 1 ↓A.bit,A.score | A V | ? |
| A07 | A 0.85→0.85 I ctl exception on passing A | 0 | 0 | A | ? |
| R01 | absent→G I ref file missing | 3 no-baseline | 3 no-baseline | B | = |
| R02 | space→G I ref hash mismatch | 0 | 0 | B | ? |
| R03 | G→G I ref treatment untrusted | 0 | 0 | B | ? |
| R04 | G→G I candidate binding expected F treatment | 0 | 0 | B | ? |
| R05 | E→G I ref PE.* unscored | record 3; probe 0 > a,f 3→4 | record 3; probe 0 x PE.* | S K A | = |
| R06 | A 0.70→0.70 I ref A unapproved | 0 | 0 | A | ? |
| R07 | A 0.59→0.59 I ref A below floor despite approval | 0 | 0 | A V | ? |
| R08 | G→G I ctl hard passing KE.cap exception | 0 | 0 | A | = |
| R09 | G→G I ctl undeclared YY.cap exception | 0 | 0 | A | = |
| R10 | G→G I ctl altered inventory, old digest | 0 | 0 | B | ? |
| R11 | G→summary I unsupported aggregate only | 0 c | 1 c m all eight | K S | = |

A01–05 use the same initial approval, baseline b14/b15, effective tolerance 0. A04 does not alter the reference. A05 reuses A01 by hash. A06 promotes 0.85 and removes the approval (b16/b17, score tolerance 0.02). A07 deliberately retains `initial` (b18/b19, zero); independently ineligible on a passing slot, and the old receipt is not authority for the new bytes. No noncritical failure or assessed gain transfers. R06 uses b22/b23, 0.02 without approval. R07 uses b24/b25, 0 despite the attempted waiver. Required proof: two authenticated scored exports with exact decimals, the initial receipt and a fresh reference/policy binding retiring it, plus an attempted carry-over.

R02 adds one space to each reference, not to its protected digest. R03–04 change only collection evidence. R10 substitutes G minus KE.fmt, retaining the old protected hash. Need an authenticated original and changed artifact or treatment with the verifier's side-specific rejection. R11 clears result rows; four cases become zero to the CLI, but named means survive. There is no way to recover eight verdicts; the same summary is the Bit probe. R05 record returned `record: refused: the run has errored samples ("agent": 1 errored test(s) in this run (promptfoo testErrorCount)); fix them and run the suite again; nothing written`. It did not identify the two absent observations. Partial probes b20/b21 contain the six scored slots' evidence only.

### Numeric controls

A and H are high, range [0,1], pass ≥0.80, hard floor 0.60, allowance 0.02. L is low, [0,1000] ms, pass ≤110, hard ceiling 120, allowance 10. All noncritical unless noted; approved failures use zero. Raw numeric inputs are **constructed** one-component Kenya tests, with explicit Boolean verdicts. Only use exact original numbers for predicate and bound. Trend rounds each operand to millionths, ties toward positive infinity. `Bit` below includes the raw score key; for L it is a deliberately unreversed direction control, **not** the preferred workaround. `X/Q` are additional measured Bit runs with full `120 − x` / `120 − round(x)` respectively. All L variants retain original latency and verdict. `b` = `below-baseline` on the slot's bit 1→0; `s` on its score by the loss shown.

| Id | Pair / truth | Raw | Bit | X/Q | Producer still needed | Paper |
|---|---|---|---|---|---|---|
| N01 | H 0.90→0.88 P loss 0.02 allowed | 0 | 0 | — | V | ? |
| N02 | H 0.90→0.879999 R l 0.020001 | 1 ↓H | 1 s | — | V | ? |
| N03 | L 90→100 P loss 10 allowed | 0 | 0 | 0/0 | V | ? |
| N04 | L 90→100.000001 R l 10.000001 | 0 | 0 | 1 s/1 s | V | ? |
| N05 | L 90→100.0000005 R l 10.000001 | 0 | 0 | 0/1 s | V | ? |
| N06 | H 0.80→0.79 R n only | 0 | 1 b | — | V | ? |
| N07 | L 110→111 R n only | 0 | 1 b | 1 b/1 b | V | ? |
| N08 | H 0.80→0.7999996 R n only; rounded loss 0 | 0 | 1 b | — | V | ? |
| N09 | L 110→110.0000004 R n only; rounded loss 0 | 0 | 1 b | 1 b/1 b | V | ? |
| N10 | H 0.90→0.89 P at floor 0.89 | 0 | 0 | — | V | ? |
| N11 | H 0.90→0.8899996 R h only, floor 0.89 | 0 | 0 | — | V | ? |
| N12 | L 90→95 P at ceiling 95 | 0 | 0 | 0/0 | V | ? |
| N13 | L 90→96 R h only, ceiling 95 | 0 | 0 | 0/0 | V | ? |
| N14 | L 90→95.0000004 R h only, ceiling 95 | 0 | 0 | 0/0 | V | ? |
| N15 | H 0.60→0.60 P ~H at floor | 0 | 0 | — | A V G | ? |
| N16 | L 120→120 P ~L at ceiling | 0 | 0 | 0/0 | A V G | ? |
| N17 | H 0.80→0.79 hard predicate R h n only | 0 | 1 b | — | V | ? |
| N18 | L 100→90 P +L | 0 | 0 | 0/0 | V G | ? |
| N19 | L 55.000001→65.0000015 R l 10.000001 | 0 | 0 | 0/1 s | V | ? |
| N20 | H 0.90→0.90 I ctl allowance 0.0200005 | 0 | 0 | — | B V | ? |
| N21 | H -0.0000005→0 P no gain, signed override | 0 | 0 | — | V | ? |
| N22 | H 0.9000005→0.9000004 R l 0.000001 | 1 ↓H | 1 s | — | V | ? |

1.x reads these thresholded L scores as high; an increase is not a confirmed gain. N05 exact reversal yields 30→19.9999995, which rounds to 20 and hides the excess. Q gives `below-baseline "agent :: L.score": 19.999999 over 1 sample is below the baseline 30 over 1 sample by 10.000001, more than the tolerance 10`. Q alone would erase N09's failed predicate and N14's breach. N09 blocked only through the separate bit. N11, N13 and N14 need direct raw checks. N19 exact decimals give 55000001→65000002 millionths. Separately, unreversed JS `65.0000015 * 1e6` gives `65000001.49999999`, rounding to 65000001, loss 10000000. Q reverses to 64.999999→54.999998; X ends in 54.9999985. This binary scaling issue is distinct from the direction error.

N21 uses [-1,1], ≥-0.5, floor -1, allowance 0: both operands round to zero. N22 uses allowance 0; 900001→900000 millionths, not a rounded difference of zero. The CLI also advises checking noise for this tiny drop. Need actual versioned exports preserving the signed half-tie, seventh decimal, raw latency and Boolean, with a producer trace proving inclusive bounds before rounding. A `javascript` label here does not provide executable scoring logic. A thresholded `latency` definition is not evidence that Promptfoo exports magnitude rather than a pass bit. Bit and score controls test what the CLI can consume, not a native scoring scale or a supported proposed profile.

### Reconciliation and optional observations

| Id | Pair / truth | Raw | Bit | Producer still needed | Paper |
|---|---|---|---|---|---|
| S01 | W→weight I prompt a weight 16→15; ~KE.cap | 0 | 0 | S A G | = |
| S02 | W→count I prompt a count 8→7; ~KE.cap | 1 #a 8→7 | 0 | S A G | = |
| S03 | W→both I both weight and count wrong; ~KE.cap | 1 #a 8→7 | 0 | S A G | = |
| S04 | G→hide I prompt errors 1→0; PE.* unscored | 1 #a,f | 1 m PE.* | S K | = |
| S05 | G→stats I stats.successes 4→3 | 0 | 0 | S | = |
| S06 | G→false I KE.cap score 1 vs false | 0 | 1 ↓KE.cap | S V | = |
| S07 | G→string I KE.cap score string not number | 0 | 0 | S V | = |
| D01 | G→brief P eight required, four allowed score-only | 0 x brief | 0 | S K | ? |
| D02 | judged→brief U *.brief lacks verdicts; eight judged | 0 | 1 m *.brief | S K | ? |
| D03 | brief→brief I ref and candidate *.brief lack verdicts | 0 | 0 | S K A | ? |
| D04 | G→brief I four undeclared brief | 0 x brief | 0 | K | ? |
| D05 | G→less U PE.cap missing despite diagnostics | 1 #a x brief | 1 m PE.cap | S K | ? |
| Z01 | Z→Z I ref and candidate *.cost raw weight 0 unsupported | 0 cost unreadable note | 0 cost unreadable note | S V | = |

S01–03 preserve W01's underlying slots and approval, not a new loss. S01 makes the apparent mean **1**; S03 also changes sample count. Only the count produces a strict finding. S04 suppresses the error note, not the count drops. S06 updates Kenya's case failure and totals (3/1/0 tests, 7/1 assertions, sum 4) but preserves numeric score 1. The simulated false bit gives 0, case score 0.75 and 14/2 assertions; this drop is **not** reliable regression evidence. S07 keeps the supplied numeric summaries, not a conversion of the string. A real producer gate needs W and each independently damaged summary, the E counterexample, the wrong stats and the typed contradictions, with exact rejections.

B (`brief`) adds four score-only regex results. Each contributes 1 to named sum/count/weight, none to assertion pass/fail (8/0); all four cases still pass. B+ (`judged`) is a separately constructed valid reference with 12/0. `less` leaves 7/0 and four score-only rows. No saved native proof of this counting convention: need one true and one absent verdict for the same protected definition, with all counters. Unsupported counting would invalidate the profile, not prove D01 or D02. Z instead is real: four raw costs 0.002 each with explicit **weight 0**. Case aggregation excludes them, yet the named sum is 0.008, count 4 and named weight **4**. Separate `within-budget` bits at 0.003 all pass, as do capitals. Neither 0.002 nor its weight is a failed bit. The proposed positive-weight profile excludes Z on both sides; the arithmetic is not thereby corrupt. Strict compares a and within-budget, not raw cost. Simulated cost trend 1−x = 0.998 cannot prove support. Require a pinned zero-weight rule for case and named denominators and real raw/bit evidence before admitting it.

## Reconstructing the bytes

The ledger is data, not a runner. All digests are SHA-256 over exact UTF-8. Expand each `inventory` row's sixth element by replacing each slot alias with its `slots` array, then drop the top-level `slots`. Preserve key order. Compact Node `JSON.stringify` without final newline yields the pre-outcome seal. `files` maps aliases to `[digest, first parent or repository path]`, keeping the first alias for identical bytes. The 268 distinct payloads comprise 10 originals, 139 derived exports, 44 inventories, one altered inventory, 18 hypothetical review receipts and 56 supplied baselines. Resolve **both** sides, never substitute a baseline parent for a reference.

1. `policy[id]` gives `[modes, challenge]`; each mode lists reference, candidate, comparison baseline, inventory and approval. Null means absent. `raw`, `single`, `exact`, `rounded` correspond to the table columns. For a missing file use a nonexistent path. Each alias binds to its file digest and `treatment` (`config.providers[0].config`, then optional numeric tuple). Apply the stated challenge only: R02 expects G/s_G, R04 F/s_F treatment, R10 uses `substitution` = G raw inventory without KE.fmt against the retained original hash. Missing inventory C11 is deliberate. The mappings specify expected evidence, not authority to trust it.
2. Expanded inventory = suite, revision, subject, profile, case dictionary, slot list and for projections the recorded mode and instruction. Only listed slots count. A slot gives id, case, case revision, trial, named metric, scorer, scorer version, role, predicate tuple, its compact-JSON digest, `[direction,bound,allowance]`, projected key stem. Predicate = type, value or threshold expression, weight, then for numeric rules hard flag and scale. Boolean high minimum 1 is hard, 0 noncritical. Truth comes from the oracle, **not** observed key sets. Review array = study alias, inventory hash, reference hash, slot, predicate digest. Serialize expanded inventories and individual review arrays compactly. WrongHard (`wrongHard`) and `ghost` are deliberate control challenges, not grants.
3. Originals use the exact paths in `files`. Derivatives parse the parent then compact-stringify in original property order; do not sort fields or add a newline. Preserve all unrelated metadata. `space` and `s_space` instead append one ASCII space to G and s_G as stored. A row is `results.results[i]`, grade `gradingResult`, components `componentResults`, prompt totals `results.prompts[0].metrics`. Preserve order FR JP PE KE. Component order is `{pass,score,reason,assertion}`; definition order `{type,value,metric}` then `weight` if present. New pass reason `Assertion passed`; failed capital reason `Expected output to contain "<capital>"`. New definitions update `testCase.assert` and `config.tests[testIdx]={vars,assert}` together. No change to declarations for missing observations or erased observed selectors.
4. Refresh structural edits in row/component order. Rebuild grade and prompt `namedScores` and `namedScoreWeights` in first-seen key order, plus prompt `namedScoresCount`. Grade named values are weighted means; copy to row `namedScores`. Prompt named scores are sums of component score × named weight, counts are occurrences. Default weight 1; reproduce Z's named convention separately. Row and grade `score` = weighted mean across all components using raw weights. Set row `success` and grade `pass` unless an explicit false exists. Set `failureReason` 0/1, grade `reason` = `All assertions passed` or first failure reason; delete passing row `error`, set failed `error` to that reason (append if new). Preserve null-grade error rows unchanged and count them only as test errors. Sum row scores and `latencyMs` into prompt `score` and `totalLatencyMs`. Count graded tests and explicit Boolean assertions in prompt `testPassCount`, `testFailCount`, `testErrorCount`, `assertPassCount`, `assertFailCount`. Reflect tests in `results.stats.successes/failures/errors`; prompt and stats `tokenUsage.numRequests` = row count. Use ordinary JS arithmetic except the exact tokens below.
5. `flip`: reverse G2 result rows and each component list only; keep original declarations, indices and summaries. `mixed` and `swap` as above; edit `response.output`, verdict, numeric bit and reason together. `noCap` and `less`: remove first observed Peru component only. `twice`: append a copy of Kenya's first component and declare it. `rev`: apply T07 and suffix ` (case insensitive)` to the failure reason. `summary`: G with `results.results=[]` only. For S01–05 change exactly the table fields (`namedScoreWeights.accuracy`, `namedScoresCount.accuracy`, `testErrorCount`, `results.stats.successes`) on W, E or G as specified. S06 sets `pass:false`, reason `Controlled false verdict` then refreshes. S07 replaces only that component score with `"1"`. Add B/B+ to G with regex `^.{0,10}$`, metric `brief`, score 1 and either omit `pass` with reason `Score only` or use true and the normal pass reason.
6. One-case derivatives start with G's Kenya row only, `testIdx:0`, rebuilding `config.tests` from that row. For left/right change the second metric to accuracy, set the sole Kenya answer and output as above. Failed B reason `Expected output to match ^[A-Z][a-z]+$`. `blind`: delete both component `assertion` fields from left only. For trial aliases append `trial` to top-level `vars`, clone this G row per digit in order, retain cap only, set `testIdx` to zero-based index i, `id` to `controlled-` plus i, row and testCase vars to `{country:"Kenya",trial:"t<digit>"}`. These ids are bookkeeping, never pairing evidence.
7. Numeric treatment tuple = `[metric,originalToken,pass,XToken,QToken]`. Replace Kenya's components by one `{type,metric,threshold}` assertion, type `javascript` (L `latency`), threshold 0.8 (signed −0.5; L 110). Use the recorded verdict, not a score conversion. False reason `Score below 0.80` or `Latency above 110 ms`. After refresh emit original token literally, including trailing zeros, at component, grade, row and prompt scores, all named scores and for L row latency and prompt total latency. Numeric projections instead replace the component by two `javascript` assertions `{type,metric}` for `<metric>.bit`, `<metric>.score`. Both retain original verdict and reason; use numeric verdict and the chosen literal token respectively. Emit that literal in every named trend score and its component. Refresh combined scores as the mean rounded to eight decimals (`Math.round(mean*1e8)/1e8`); preserve original latency. These are export illustrations, not runnable assertions.
8. Other `s_` projections append mirror declarations after existing declarations and mirrors after observed components in their respective orders. Copy each assertion, replacing only metric by `<stem>.bit`. Copy the Boolean verdict and reason, scoring 1 or 0 accordingly. Stem = case code plus `.cap`, `.initial`, `.fmt`, `.extra`, `.brief`, `.cost` or `.within-budget`; use IT for Italy, `.icap` for revised Kenya, `.A/.B` for W04, `.t<digit>` for trials. Skip unjudged brief and all unobserved results; retain declared mirrors for omitted observations and provider errors. Z replaces the raw-cost mirror definition with `{type:"javascript",metric:"CC.cost.bit"}` and appends `CC.cost.score` of that type, true, 0.998; both normal pass reasons. Refresh then restore the parent's original prompt named entries, test error count and stats, including the corruptions. `blind` and `summary` receive no manufactured keys.
9. Supply compact baselines in order `{spec:"1.0",source:{tool:"promptfoo",toolVersion:"0.125.1",shape:"promptfoo-results-3"},recordedAt:"2026-12-17T00:00:00.000Z",cases:{count,digest},metrics}`. For these references sort compact `testCase.vars` strings, join with U+0001, take first 12 hex characters of SHA-256; count rows. Sort reference prompt names by JS default order; omit raw `cost`, and for projections retain only `.bit`/`.score`. Each `agent :: <name>` holds `{value,samples,tolerance}`: named sum / named weight rounded to millionths, occurrence count, then tolerance. Use zero for all Boolean keys and approved failing trends (`initial`, `below`, `floor`, `ceiling`); otherwise numeric allowance as declared, including deliberately invalid N20. Timestamp and metric selection are fixed, not wall-clock `record` bytes. Partial or reduced inventories on disk do not authorize R05, C10 or D03.

## Setup and one changed predicate

These are counted study artifacts and necessary review actions, **not** measured engineering time or a claim that a second manual inventory is necessary. One protected suite could generate both views. No producer implementation or authentication cost was measured.

| Scope | Producer plus strict singletons | Paper comparison on originals |
|---|---|---|
| G setup | 8 protected decisions and 8 mirror definitions/key mappings (8 bits, no separate Boolean trend), 8 baseline entries, b02 674 bytes. s_G has 16 components, 11,930 compact bytes vs G 9,242 compact (17,640 as saved). | Same 8 identities/rules; 8 native component bindings, no mirror definitions. Raw inventory 1,490 bytes vs singleton 1,573. No comparison baseline required by proposal. |
| W setup | 12 extra definitions, 12 singleton entries b06 930 bytes, one reviewed zero KE.cap, one approval. s_W 14,687 compact bytes, W 10,413 compact. | 12 native bindings, one approval, 2,198-byte inventory vs 2,281. Aggregate control b05 313 bytes, not a proposed input. |
| Numeric setup per slot | Two generated keys, one verdict conversion, one score export, one of two tested reversal recipes for L; maintain exact raw checks separately. | One native slot plus its exact score and verdict, direction, bounds and decimal rules. Cannot recover a lost raw value. |
| T07 then T08 | 1 original and 1 mirror definition change. Regenerate 8 keys, 1 renamed; one baseline key replacement b12→b13 (674→675 bytes). Inventory 1,575→1,577 bytes. Reject old review and obtain 1 new one. | 1 original definition and 1 predicate digest change in 8 bindings, 1 suite revision bump; inventory 1,492→1,494 bytes. Reject old review and obtain 1 new one. |

T07 changes compact export sizes from 9,368 to 9,428 bytes (F→rev) and 12,079 to 12,170 (s_F→s_rev). T08 changes the review tuple, 217→219 bytes in either view. A generated mirror need not be a second manual edit. No native repeat id, raw bound gate or signature can be obtained by generating names. Keep revision, scorer and subject in the protected map: names such as `KE.cap.bit` alone would collide across revisions, agents or scorers.

Both need a protected source of expected membership, 2 collection records per pair, verification of both binding sides, one reference eligibility review and one independent receipt per exception. In T07/T08 both must rebind the new reference, inventory and predicate and review the changed definition. Each must account for exact multiplicity and coverage on both sides, typed score/verdict agreement, case aggregation, three named totals, five prompt test/assertion counters and three run counters. The smaller approach assigns these checks to the producer; the proposal moves reconciliation and comparison to the reader, **not** trust or scorer identity. The study used one manual expected mapping and constructed observations independently, not a second decision engine. Neither automated generation from a protected source nor the need for another hand-maintained list was proved. The smallest next evidence is one genuine weighted exchange and one revised-definition run with stable singleton exports, protected bindings, producer enforcement traces and stale/fresh approval controls on the identical files.
