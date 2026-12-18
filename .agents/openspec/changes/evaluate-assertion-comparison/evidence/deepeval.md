# DeepEval: the comparison can miss a swap, and a singleton can expose it

**Defer.** In W02, strict 1.x accepted a Kenya fix traded for a Peru failure. On the same observations, controlled singletons blocked Peru. They did not report the gain, enforce the hard rule or prove the inventory. No native enforcement run or implemented challenger establishes the rest. In particular, N11, N13 and N14 still pass the strongest score-and-bit comparisons despite hard bound breaches. A producer that reliably enforces those bounds could change the decision.

## Evidence boundary

- [Frozen labels](../oracle.md), SHA-256 `52c095707c0b565c7ed64bf00435d282b557bade0d727e10c0e00a1b08d637e3`. D means `fixtures/deepeval/`. D seal before replay: `550d9d2e8aedb4e95d3005401002d57d01d05132d7eaf9f768496115527ec47f`. The [input ledger](deepeval-inputs.json) identifies the actual bytes, roles and controls; reconstruction below. This is an experiment record, not a public format.
- Local root at `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, Node v25.9.0, `node src/cli.mjs --version` → `evals-baseline 1.0.0 (specification 1.0)`. The ledger pins the reader, CLI and suite sources. No installation, evaluation, model call, CI, package build or release. Dates below are the CLI's own dates.
- **Saved** means original bytes, not authenticated origin. `fixtures/suites/deepeval/requirements.txt` pins DeepEval 4.3.3; `generate.py` describes single-turn generation and permits scorer errors in E. The CLI says `version unknown`. The pin does not attest a run, a scorer version, the treatment, a hard gate or an exception. All bindings, mutations, added metrics and supplied baselines are **controlled**. All real producer-assisted decisions and native singleton feasibility are **unknown**. There was no external comparator deciding outcomes.
- Of 83 primary raw pairs, 24 use two saved files (14 distinct reference/candidate/baseline triples), 57 include a construction and two omit a file. Controls can differ on identical bytes. Every primary had both CLI attempts. There are also two separate companion pairs. All 11 L rows have two projections. The original study ran 85 raw + 74 `one` + 11 `full` + 11 `round` = **181 strict checks**, 155 distinct byte triples. A separately sealed post-review supplement added **one** check on existing bytes for T05. No new primary for a variant.

## Commands and observed setup

Run from the repository root with an isolated directory. Name each artifact `<full SHA-256>.json`; use a nonexistent `absent.json` for null. Replace the capitalized operands, not the flag order. `NEW` is a fresh separate output, **not** `BASE`.

```text
node src/cli.mjs record REF --baseline NEW --tolerance N
node src/cli.mjs check CAND --baseline BASE --strict
node src/cli.mjs show FILE
```

I ran raw C01, C03 and C04 first, then the other raw pairs, then the added-key profiles. I used the same protected inputs across comparisons. `record` ran once per distinct reference/tolerance (56 calls, 47 exit 0, nine exit 3). `show` ran once per distinct present export on either side (148 calls, 147 exit 0, only `Only` exit 3). It can succeed with **zero** readable metrics. The captured CLI streams had empty stderr. `N` is zero on projections. On raw it is the numeric allowance below, or zero on Boolean or reviewed rows. The `record` result tests setup; `check` uses separately frozen 1.0 baselines even when `record` refuses. It is not a successful pipeline in that case.

- Raw setup on 83 primaries: 71 exit 0; 12 exit 3. Projected setup: 80 exit 0 and three exit 3 with either reversal. Both controls record successfully in both profiles. A successful record need not be complete.
- R01: no reference, `cannot read ...: not found; nothing written`. R05 and D03: both profiles refuse `the run has errored samples` (Accuracy and Format one each, or Brevity four). For sensitivity only, guard what was scored in that exact reference, never fill from G. The corresponding strict zeroes below **do not supersede the refusals**.
- N03–05, N12–14, N16, N18–19 raw: `every metric in this run was refused by the reader; nothing written`. The L-only reference contradicts higher-is-better. N07/N09 raw references at exactly 110 pass either inequality; recording succeeds. Every raw L candidate is refused. Z01 raw record succeeds but **omits** `Failure rate`, retaining only Accuracy and Format. I explicitly guarded it in the supplied baseline; strict then refuses it. No refusal is a detected score loss.
- Raw supplied metrics agree with successful records on samples and values except the Z omission and the unrounded reference values for N21/N22. `record` wrote 0 and 0.900001 respectively; `BASE` uses -5e-7 and 0.9000005. Projected records also include readable original groups and default to zero tolerance. The supplied controls restrict them to protected singleton keys and apply the stated per-key tolerances. These changes are part of the cost, not CLI options for discovering slots.

Original raw stdout follows. Only the baseline path is replaced, by `G-BASE` = `448d99590fa4f01951ea3d726594dc460d0821c5e44684cb9b7344eab32daa49.json`. `record` on G reported `wrote` (2 metrics, 4 cases, deepeval version unknown), exit 0. Both metrics start at 1 over 4 samples with tolerance 0; case digest `c8663ee8bc8a`. The three blocks are C01 (0), C03 (1), C04 (1), in order.

```text
evals-baseline 1.0.0 (specification 1.0) check "G-BASE": deepeval version unknown, 2 metrics, 4 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
evals-baseline: no findings

evals-baseline 1.0.0 (specification 1.0) check "G-BASE": deepeval version unknown, 2 metrics, 4 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
below-baseline "Accuracy": 0.75 over 4 samples is below the baseline 1 over 4 samples by 0.25, more than the tolerance 0
evals-baseline: 1 finding; exit 1 (--strict)

evals-baseline 1.0.0 (specification 1.0) check "G-BASE": deepeval version unknown, 2 metrics, 4 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
sample-count "Accuracy": the baseline holds 4 samples and this run holds 3
sample-count "Format": the baseline holds 4 samples and this run holds 3
note: "Accuracy": 1 sample(s) DeepEval counted as errors, because the metric raised an error or returned no verdict (success is null)
note: "Format": 1 sample(s) DeepEval counted as errors, because the metric raised an error or returned no verdict (success is null)
evals-baseline: 2 findings; exit 1 (--strict)
```

## How to read the paired ledger

The first decision in each row is the **frozen hand label**. The same cell gives the **conditional paper forecast** on the raw pair, with reasons derived from the rows and checks below. I found no reason to change a label. The forecast assumes a supported, reconciled profile and independent evidence for the stated identities and controls, except the specific faults under test. It is not a measured result. `P` PASS/0, `R` REGRESSION/1, `I` INCOMPLETE/3, `X` INVALID/2 in increasing precedence. Only P allows. Findings are candidate-side unless `ref` or `control`; `+` gain, `~` still failing under review. Unlisted lists are empty. A bit 1→0 always loses 1 against 0; `HNL` = hard + new + loss, `NL` = new + loss. `*` covers every applicable case or both default properties. Unexpected observations have **no trusted id**; their descriptions below are lab locators.

**Same added-key files, two different paper questions:** if a protected profile explicitly ties replicas to their original rows as diagnostics, read the intact original evidence in each `one`, `full` and `round` pair. The forecast is the same cell, including the raw predicates, bounds, errors and missing evidence. This requires the original byte binding too (notably R02). It does not count a replica as another required trial. The frozen manifests themselves do **not** authorize the added rows: literally matching such an export to its raw inventory gives X for undeclared observations on each augmented side, not the favorable conditional result. Every projection adds rows on each present side except the T06 and R11 candidates. An inadmissible reference precludes trend findings. Missing trusted proof for a present file would itself block the composed proposal, not demonstrate identity. Neither the additional profile nor the verifier has been proven.

The last columns are **measured strict 1.x exits and diagnoses**. 0 allows, 1 and 3 block. `0` alone means no finding. `↓` = `below-baseline`; `n` = `sample-count`; `m` = `missing-metric`; `d` = `cases-changed` (warning only by itself); `u` = `unreadable-metric`, not a drop. `e` is the error-count note, `extra` and `more` are nonblocking notes. `Ac` Accuracy, `Fm` Format, `Br` Brevity. In the projected column a slot means its `.p` key (1→0 on ↓); `.s` means its numeric score. All guarded projections have one sample each, except the explicit extra samples below. They also note the readable original groups as not compared; refused originals become notes, not guarded findings. No strict result records a gain, an approval or an outstanding list. A CLI zero on a clean repeat is not proof it checked inventory.

| D id | Pair | Hand label / conditional paper forecast | Raw strict | Added keys strict |
|---|---|---|---|---|
| C01 | G→G2 | P eight present | 0 | 0 |
| C02 | G→Rev | P same eight reordered | 0 | 0 |
| C03 | G→F | R KE.cap HNL, format passes | 1 ↓Ac .25 | 1 ↓KE.cap |
| C04 | G→E | I PE.* unscored, six scored | 1 n Ac,Fm 4→3; e1 each | 1 m PE.*; e1 each |
| C05 | G→EF | I PE.* unscored AND KE.cap HNL | 1 ↓Ac 1→.666667; n Ac,Fm 4→3; e1 each | 1 m PE.*; ↓KE.cap; e1 each |
| C06 | G→K3 | I missing KE.* | 1 d 4→3; n Ac,Fm 4→3 | 1 d; m KE.* |
| C07 | G→I | X unexpected Italy/Rome both, missing KE.* | 0 d 4→4 | 1 d; m KE.*; extra Italy ×2 |
| C08 | G→X | X unexpected Exact Match and Pattern Match ×4 each | 0 extra two groups | 0 extra eight keys plus four groups |
| C09 | G→M | I missing *.fmt | 1 m Fm | 1 m *.fmt |
| C10 | M→M under G | X ref and candidate missing *.fmt | 0 Ac only | 0 four keys only |
| C11 | M→M no inventory | X control absent; intent unknown | 0 | 0 |
| C11a | M→M authorized cap | P four required | 0 | 0 |
| C12 | G→absent | I missing file | 3 bad-run not found | 3 bad-run not found |
| C13 | G→Single | I PE.cap unscored, PE.fmt scored | 1 n Ac 4→3; e1 | 1 m PE.cap; e1 |
| C14 | G→Mixed | X PE.cap score plus error | 0 | 1 m PE.cap, not a contradiction diagnosis |
| W01 | F→F, W | P ~KE.cap | 0 | 0 |
| W02 | F→Q, W | R PE.cap HNL, +KE.cap | 0 | 1 ↓PE.cap |
| W03 | F→F, G | X ref KE.cap hard | 0 | 0 |
| W04 | AB→BA | R KE.B NL, +KE.A | 0 Ac .5/2 both | 1 ↓KE.B |

W02 raw `show` on each side: `metric "Accuracy"  0.75  4 samples`, `metric "Format"  1  4 samples`, case digest `c8663ee8bc8a`. Zero tolerance. The projected baseline protects eight bits, including a single **0** for Kenya. The candidate reverses two bits. The only finding is:

```text
below-baseline "57b9efa5031b87ec928f5358567de3b8.p": 0 over 1 sample is below the baseline 1 over 1 sample by 1, more than the tolerance 0
```

| D id | Pair | Hand label / conditional paper forecast | Raw strict | Added keys strict |
|---|---|---|---|---|
| T01 | t12→t21 | P same t1,t2 | 0 | 0 |
| T02 | t12→t1 | I missing KE.t2 | 1 d 2→1; n Ac 2→1 | 1 d; m KE.t2 |
| T03 | t12→t11 | X duplicate KE.t1, missing KE.t2 | 0 d 2→2 | 1 d; m KE.t2; more t1 1→2 |
| T04 | t12→t13 | X unexpected t3 and missing KE.t2 | 0 d 2→2 | 1 d; m KE.t2; extra t3 |
| T05 | t12→t12, t2 v2 | X KE.t2 wrong scorer version | 0 | static 0; exposed 1 m KE.t2; extra v2 |
| T06 | AB→Unbound | X KE.A and KE.B ambiguous | 0 | 1 m KE.A,KE.B |
| T07 | F→F75 | X KE.cap definition changed | 0 | 1 m old KE.cap; extra revised |
| T08 | F75→F75 old | X control stale and ref KE.cap unapproved | 0 | 0 |
| T08a | F75→F75 fresh | P ~KE.cap only if independently approved for that profile | 0 | 0 |
| T09 | G→G KE revision 2 | X KE.cap, KE.fmt wrong revision | 0 | static 0; exposed 1 m KE.*; extra two revision 2 |
| T10 | G→G no KE.cap version | X KE.cap identity unproven | 0 | static 0; exposed 1 m KE.cap |
| T11 | G→Dup | X duplicate KE.cap | 0 more Ac 4→5 | 0 more KE.cap 1→2 |
| T12 | G→G KE.cap scorer other | X KE.cap wrong scorer id | 0 | static 0; exposed 1 m KE.cap; extra other |
| A01 | .70→.70 | P ~A | 0 | 0 |
| A02 | .70→.69 | R A loss .01>0, ~A | 1 ↓A .01 | 1 ↓A.s .01 |
| A03 | .70→.75 | P +A .05, ~A | 0 | 0 |
| A04 | .70→.85 | P +A .15, clears failure | 0 | 0 |
| A05 | .70→.70 after A04 | P ~A; no promotion | 0 | 0 |
| A06 | .85→.70 retire review | R A NL, .15>.02 | 1 ↓A .15 | 1 ↓A and ↓A.s .15 |
| A07 | .85→.85 keep review | X control exception on passing A | 0 | 0 |
| R01 | absent→G | X ref file missing | 3 no-baseline | 3 no-baseline |
| R02 | Space→G | X ref hash differs from protected G | 0 | 0 normalized away |
| R03 | G→G | X ref treatment untrusted | 0 | 0 |
| R04 | G→G | X candidate treatment mismatch | 0 | 0 |
| R05 | E→G | X ref PE.* unscored, no gains | 0 more Ac,Fm 3→4 | 0 extra PE.* |
| R06 | .70→.70 no review | X ref A unapproved | 0 | 0 |
| R07 | .59→.59 approved | X ref A below .60 | 0 | 0 |
| R08 | G→G | X control hard passing KE.cap excepted | 0 | 0 |
| R09 | G→G | X control undeclared KE.brief excepted | 0 | 0 |
| R10 | G→G cap list, G digest | X control binding before list use | 0 | 0 |
| R11 | G→Only | X unsupported summaries only | 3 bad-run top-level metricsScores | 3 same; no case rows to project |

T05 can diagnose a wrong version at the intended trial **only** with a separate trusted anchor. T04 has no such anchor for t3. Trial suffixes here deliberately change `input` (hence digest); the export does not prove they denote repeated trials of one logical case. T09, T10, T12 and T05 are overrides of external facts, not fields discovered by 1.x. T06 omits keys rather than inferring identities from order or success. T11 leaves the same key twice, not two generated trial ids.

**Static binding is the like-for-like control.** Keep both the raw and augmented exports identical across the pair; change only the external fact in `altered`. The CLI cannot inspect that fact. The paper forecast in the table needs that fact from a trusted record in either arm. In the original **exposed** arm the projector used the fact to rename a key (two for T09) or withhold one (T10). Those four blocks measure information supplied to the projector, not independent 1.x detection. They are not comparable to another reader's unchanged-export controls.

- T09/T10/T12 static reuse the measured `R03.one` byte triple, not its trust assumption: `[73c0394124,73c0394124,bfb738e9ea]` using ledger handles. Eight guarded bits, four cases, `note: 2 metric(s) only in this run, not compared (rule 3): "Accuracy", "Format"`, `evals-baseline: no findings`, exit 0. The raw pairs already use G→G. C01 uses G2, not the same candidate bytes.
- T05 raw already uses t12→t12. The projected identical pair was not among the 181 original checks. Before its additional strict check I froze `H(["D/T05-static-v1",D seal,reference,reference,baseline])` = `aaa65bef4942d6463dfdd7acf29320d588b3a0e7c2b90b12f61bf80fc27ec5b3`. Use full digests from `T05.one`: both roles `8a3eceb09b59ef07a30e60068a37e95282d4ce90a39bf5eb3027482f87825f32`, baseline `3b16d063392657ff3fa22c0898c3e428b3050fa675f96e48d02a616c7e8ead85`. Only `check` above ran again, with this triple. Original seals unchanged. Exit 0, empty stderr; stdout with only the baseline path replaced:

```text
evals-baseline 1.0.0 (specification 1.0) check "T05-BASE": deepeval version unknown, 2 metrics, 2 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
note: 1 metric(s) only in this run, not compared (rule 3): "Accuracy"
evals-baseline: no findings
```

A01–05 bind only reference A0.70. A04 does not rewrite it. A06 changes the reference, drops reviewA and restores .02 on the score, not the bit. A07 leaves an exception on a passing slot and also carries an old binding: the first defect alone suffices. No command promotes automatically. R02 appends an ASCII space; reserialization produces the same augmented reference as G. Checking only that derivative cannot expose the original mismatch. R03/R04 and R10 change only trust or inventory evidence absent from `check`.

### Numeric witnesses

A and H: higher [0,1], predicate ≥0.80, floor 0.60, allowance 0.02. L: lower [0,1000] ms, predicate ≤110, ceiling 120, allowance 10. Bounds inclusive and hard; predicates noncritical unless marked. Approved failing scores have allowance zero. Compare predicates and bounds on original decimals; for **trend only**, hand-round each operand to integer millionths, nearest tie toward positive infinity. Negative loss is a gain. The measurements are not an exact-decimal implementation.

For L the last column shows `full / round`, both real strict exits, with the separate raw verdict bit in each. `full` exports exact decimal 120−x; `round` exports 120−roundToMillionths(x). `u L` always means the higher-only detector saw a conflicting verdict. In particular L111, L110.0000004 and L120 **fail** with native Boolean false and a real score; they are not missing. In all single-case numeric rows cases and metric pass/fail totals are 1/0 for true or 0/1 for false, errors 0, one scored sample. The ledger preserves every decimal token and verdict.

| D id | Score pair or override | Hand label / conditional paper forecast | Raw strict | Added keys strict |
|---|---|---|---|---|
| N01 | H .90→.88 | P .02 equality | 0 | 0 |
| N02 | H .90→.879999 | R H loss .020001 | 1 ↓H .020001 | 1 ↓H.s .020001 |
| N03 | L 90→100 | P 10 equality | 3 u L | 0 / 0 |
| N04 | L 90→100.000001 | R L loss 10.000001 | 3 u L | 1 ↓L.s / 1 ↓L.s 10.000001 |
| N05 | L 90→100.0000005 | R L loss 10.000001 | 3 u L | 0 / 1 ↓L.s 10.000001 |
| N06 | H .80→.79 | R H new only; .01 allowed | 0 | 1 ↓H |
| N07 | L 110→111 | R L new only; 1 allowed | 3 u L | 1 ↓L / 1 ↓L |
| N08 | H .80→.7999996 | R H new only; trend 0 | 0 | 1 ↓H |
| N09 | L 110→110.0000004 | R L new only; trend 0 | 3 u L | 1 ↓L / 1 ↓L |
| N10 | H .90→.89 floor .89 | P inclusive | 0 | 0 |
| N11 | H .90→.8899996 floor .89 | R H hard only; rounded .89 | 0 | 0 |
| N12 | L 90→95 ceiling 95 | P inclusive | 3 u L | 0 / 0 |
| N13 | L 90→96 ceiling 95 | R L hard only; 6 allowed | 3 u L | 0 / 0 |
| N14 | L 90→95.0000004 ceiling 95 | R L hard only; rounded 95 | 3 u L | 0 / 0 |
| N15 | H .60→.60 approved | P ~H at floor | 0 | 0 |
| N16 | L 120→120 approved | P ~L at ceiling | 3 u L | 0 / 0 |
| N17 | H .80→.79 hard predicate | R H hard + new; .01 allowed | 0 | 1 ↓H, same as N06 |
| N18 | L 100→90 | P +L 10 | 3 u L | 0 / 0 |
| N19 | L 55.000001→65.0000015 | R L loss 10.000001 | 3 u L | 0 / 1 ↓L.s 10.000001 |
| N20 | H .90→.90 allowance .0200005 | X control fractional millionth | 0 | 0 |
| N21 | H -0.0000005→0 signed | P no gain or loss | 0 | 0 |
| N22 | H .9000005→.9000004 allowance 0 | R H loss .000001 | 1 ↓H .000001 | 1 ↓H.s .000001 |

- N05 raw: `unreadable-metric "L": DeepEval's own verdicts contradict higher-is-better in 1 sample(s) (success=true, score=100.0000005, threshold=110); this implementation reads higher-is-better metrics only`. Both projections still note the unreadable original. Measured `.s` via `show`: 30→20 (token 19.9999995), versus 30→19.999999. Raw .p stays 1. Only the latter reports `below-baseline "d4ff17390ccf9afd000f7e9859bb443a.s": 19.999999 over 1 sample is below the baseline 30 over 1 sample by 10.000001, more than the tolerance 10`.
- N09 rounds to transformed 10 on both sides; only `.p` falls. N14 rounds to transformed 25, `.p` stays 1. N11 likewise retains 1. Rounding first preserves the trend, not the boundary. No projected score enforces raw bounds. N16 shows 0→0 for both keys in both projections; the outstanding exception is still real.
- N19 exact: 55,000,001→65,000,002 millionths. Separately, Node `Number(token)*1e6` **without reversal** gave 55,000,001 and 65,000,001.49999999; `Math.round` gives 65,000,001, a loss of only 10. The actual reversed `show` values were 64.999999→54.999999 (token 54.9999985) versus 64.999999→54.999998. Neither the binary calculation nor raw refusal is evidence of exact native support.
- N20 record kept 0.0200005; 20,000.5 millionths is invalid on paper. N21 uses [-1,1], ≥−0.5, floor −1 and tolerance 0: scaled −0.5 yields JS negative zero, printed 0; both verdicts true. N22 scales to 900000.5 and 900000.4; the CLI shows .900001→.9 and adds the zero-tolerance small-fall warning. Rounding the difference instead would erase .0000001.

### Integrity and score-only witnesses

| D id | Pair | Hand label / conditional paper forecast | Raw strict | Added keys strict |
|---|---|---|---|---|
| S01 | G→S1 | X Ac score multiset, not a case failure | 1 ↓Ac .25 | 0 |
| S02 | G→S2 | X Ac passes total | 0 | 0 |
| S03 | G→S3 | X both Ac fields | 1 ↓Ac .25 | 0 |
| S04 | G→S4 | X Ac errors; PE.* independently unscored | 1 n Ac,Fm 4→3; e1 Fm | 1 m PE.*; e1 Fm |
| S05 | G→S5 | X testPassed | 0 | 0 |
| S06 | G→S6 | X KE.cap false at 1≥.5 | 3 u Ac | 1 ↓KE.cap; u Ac note, not a reliable regression |
| S07 | G→S7 | X KE.cap string score | 0 | 1 m KE.cap |
| D01 | G→B, diagnostics | P eight judged, four optional score-only | 0 e4 Br | 0 e4 Br |
| D02 | B+→B, required | I *.brief missing verdicts | 1 m Br; e4 Br | 1 m *.brief; e4 Br |
| D03 | B→B, required | X ref and candidate *.brief missing verdicts | 0 e4 Br | 0 e4 Br |
| D04 | G→B, no diagnostics | X four unexpected Br rows | 0 e4 Br | 0 e4 Br |
| D05 | G→B3, diagnostics | I missing PE.cap | 1 n Ac 4→3; e4 Br | 1 m PE.cap; e4 Br |
| Z01 | Z→Z | P four lower-is-better zeros plus G | 3 u Failure rate ×4 | 0 u original note |

`B+` has four judged Brevity passes; `B` has four case-level scores 1 with neither threshold nor verdict. Its summary is `scores: []`, passes/fails/errors 0/0/4, cases 4/0. This is a saved counting convention, **not** four judged passes, scored failures or necessarily a corrupt total. D02 protects 12 keys, not D03's eight available ones. Z's four true zero scores have threshold .5, passes/fails/errors 4/0/0 and cases 4/0. Use lower [0,1], hard predicate and ceiling .5, allowance 0. This is not a zero weight. DeepEval supplies neither a native weight total nor a separate sample-count field here.

## Reconciliation of counts

Triples are exit **0 / 1 / 3**, not matches. `one` below is the original **projector-exposed** arm on 72 primaries excluding L. Full and round columns cover just the 11 L primaries. The conditional paper calls use the same 83 hand calculations, not 83 independent confirmations.

| Hand label | Rows | Raw | one | full | round |
|---|---:|---|---|---|---|
| P | 18 | 13/0/5 | 14/0/0 | 4/0/0 | 4/0/0 |
| R | 18 | 6/5/7 | 1/10/0 | 4/3/0 | 2/5/0 |
| I | 9 | 0/8/1 | 0/8/1 | — | — |
| X | 38 | 32/3/3 | 23/13/2 | — | — |
| Total | 83 | 51/16/16 | 38/31/3 | 8/3/0 | 6/5/0 |

The static arm substitutes only T05/T09/T10/T12. All four are X: its `one` X split is 27/9/2 and its `one` total is 42/27/3. The other labels and both L columns are unchanged. Group by the underlying raw pair, not by whether the projection itself is native.

| Comparison on 83 primaries | Two saved (24) | Constructed (57) | Absent (2) | Total |
|---|---|---|---|---|
| Raw | 19/4/1 | 32/12/13 | 0/0/2 | 51/16/16 |
| Static `one` + `full` | 19/5/0 | 31/25/1 | 0/0/2 | 50/30/3 |
| Static `one` + `round` | 19/5/0 | 29/27/1 | 0/0/2 | 48/32/3 |
| Exposed `one` + `full` | 16/8/0 | 30/26/1 | 0/0/2 | 46/34/3 |
| Exposed `one` + `round` | 16/8/0 | 28/28/1 | 0/0/2 | 44/36/3 |

Both companion controls are 0 in both comparisons. R05 and D03 count as strict zeroes despite failed setup. The raw five blocked P rows all concern direction. Of 18 R rows, five raw comparisons report a drop; 15 do so with `one` + `round` in either arm. Even that misses three hard bounds. Eight of nine I rows become strict 1, not an incompleteness diagnosis. No 1.x exit 2 denotes invalid evidence. W02, S01 and S06 show why comparing exit totals alone would mislead.

## Reproducing the inputs without a driver

`J` means compact Node `JSON.stringify`, UTF-8, no newline or key sorting unless specified. `h` means lowercase SHA-256 of bytes, `H(x)=h(J(x))`. The ledger's `artifacts` holds 197 distinct hashes (148 exports and 49 supplied baselines). Replace a ten-hex handle in `raw` or `modes` by its unique matching hash. `roots` under D are the only saved originals. Retain their exact bytes. `pairs[id]` = reference alias, candidate alias, inventory (default G), review (default null). `modes[id][mode]` = actual reference, candidate, supplied baseline; null means absent. `altered` specifies the only exceptional bindings. All other rows use the named reference as the assumed protected origin, and both aliases' `treatments` as collection claims. These are not signatures.

### Raw recipes

For each controlled file parse and deep-copy the stated parent, keep all unspecified fields and insertion order (including durations and `order`), then write J. A new scored metric has keys in order `name,threshold,success,score,strictMode,flaky`, last two false. A new summary has `metric,scores,passes,fails,errors` in that order. `Ac`/`Fm` use the actual full names. Counts below are passes/fails/errors for a metric, `testPassed/testFailed` for cases. Do not infer a case from a position in `scores`.

- G, G2: France, Japan, Peru, Kenya, expected capitals in `cases`, one Ac and one Fm each. Both summaries four ones 4/0/0, cases 4/0. F: Kenya Mombasa, Ac `[1,1,1,0]` 3/1/0, cases 3/1. E: both Peru metrics `error`, `success:false`, **no score**; each summary three ones 3/0/1, cases 3/1. K3 omits Kenya (3/0 cases, both three ones). I substitutes Italy/Rome. M has only Ac. X adds Exact Match and Pattern Match, threshold 1, four ones each. Other totals as G. B and Z as above.
- Rev: reverse G2 `testCases` and each `metricsData`. EF: replace E's whole Kenya case by F's; Ac `[1,1,0]` 2/1/1, cases 2/2. Six scored, five pass. Single: G, replace PE.cap with E's metric and its Ac summary, mark Peru false and cases 3/1. Mixed: G, append just E's `error` field to PE.cap, leaving true score 1 and scored summary. No claimed native convention for counting a simultaneous error and score; the fault is the mixed row itself.
- Q: F with G's whole Kenya case; change Peru `actualOutput` to Quito, case false, copy F's KE.cap metric to PE.cap and set Ac scores `[1,1,0,1]`. Keep case totals 3/1. W uses F, not a weighted reconstruction. AB/BA: G with only Kenya, output Mombasa/`Nairobi!`, case false, cases 0/1. Replace metrics with two Ac rows, thresholds .5/.75, bits `(0,1)`/`(1,0)` respectively with corresponding verdicts. One Ac summary in that bit order, 1/1/0. Unbound: AB minus both thresholds and external scorer bindings.
- `t` + digits: G, replace cases by one Kenya copy per digit, only Ac, `input` = `Kenya#t` plus digit. Retain case names and order fields. Only Ac summary, one 1 per copy, all passing, no fails/errors; case passes = copies, failures 0. F75: F with KE.cap threshold .75 only. Dup: G append a copy of KE.cap in Kenya, append 1 to Ac scores and increase passes to 5. Space: original G bytes plus one ASCII space. Only: J of an object containing just G's `metricsScores` property.
- A/H/L followed by a decimal: G with only Kenya, replacing its metrics by one new scored row and all summaries by one for that metric. Use `numbers` tokens (final + or - is the manually specified true/false verdict, not part of the token). The metric name is the letter. Keep the exact numeric score token both places and threshold token `0.80` for A/H, `-0.5` for H-0.0000005 and H0, `110` for L. Set case success and both sets of counts from that Boolean as above. Do not round-trip these literals through a binary serializer.
- S1/S2/S3: G, change Ac `scores[0]` to 0, `passes` to 3, or both respectively. S4: E change Ac `errors` to 0. S5: G change `testPassed` to 3. S6: G change KE.cap and case success to false, Ac passes/fails to 3/1, cases 3/1. S7: G change only KE.cap score to string `"1"`. B+: G append a true Brevity 1 at .5 to each case and a four-ones 4/0/0 summary. B3: B remove only PE.cap, Ac three ones 3/0/0. No diagnostic row fills a hole.

### Binding, augmentation and baselines

1. `definitions` maps H of each predicate/threshold pair to that pair. `slots` maps the first 32 hex of H of `[suite,subject,case,caseRevision,trial,metric,assertion,predicateHash,scorer,version]` to that tuple. Match `input` and `expectedOutput` from `cases`, explicit trial suffix where used, declared metric/threshold and external definition; never rely on outputs, display name alone or array order. A/B under Ac are separate scorers. A missing Brevity threshold is not guessed from the score. `manifests` values are `[H(manifest),manifest,rules]`; manifest = lab schema, suite, revision, assumed profile, ordered required ids and diagnostics. Parallel rules give direction, range endpoints, hard bound, allowance and hard-predicate flag. W allows only KE.cap noncritical; AB both noncritical. `reviews` records lab groups `[H(group),group]` over manifest hash, raw reference hash, slot, predicate hash and corresponding projected reference hashes. These aliases are **not** immutable authorization ids. This external inventory is not grown from the candidate.
2. For `one`, `full`, `round`, serialize compactly from the original observations, retaining all original rows, summaries, totals, faults and numeric tokens. At the end of each case's `metricsData`, append in original metric order one scored `<slot>.p`, threshold .5, success the observed Boolean, score its 1/0. Require numeric score, Boolean verdict, no `error` and a bound selector. Emit none for missing/ambiguous rows or string scores. Keep S06's false bit even though its source is contradictory. Keep unexpected but identifiable rows as extras. Keep duplicate observations on the same key. The sealed exposed arm omits T10's unversioned observation and uses alternative tuples for T05/09/12. The static control instead keeps the unmodified reference projection as candidate in these four rows. T07 uses the .75 definition. R11 has nothing to project.
3. For each numeric row immediately after `.p` append `.s`: A/H copy original threshold, verdict and score; Failure rate uses 1−x, threshold .5, same verdict. L uses `reversed[x]` first token for `full`, second if present else first for `round`. Full threshold 10 with original verdict; round uses an independent **transport** threshold −880 (120−1000), true for these in-range controlled scores. It is **not** a producer success claim or the original rule. Preserve raw false verdicts and case failures even here. Append new summaries in first-seen key order across cases and metrics, grouping score tokens in encounter order with actual added-row passes/fails, zero errors. Original summaries never get repaired. Reproducing this would require a native additive export with a distinct trend channel or equivalent, not just renaming a mean.
4. `BASE` is J of `{spec:"1.0",source:{tool:"deepeval",toolVersion:null,shape:"deepeval-test-run"},recordedAt:"2026-12-17T00:00:00.000Z",cases:{count,digest},metrics:{...}}` in that order. Count reference cases. Digest is the first 12 hex of h of the sorted J strings for `{expectedOutput,input}` joined by U+0001. In reference summary order guard each nonempty score list on raw, only the available protected `.p`/`.s` lists on added profiles. Each key maps to `{value,samples,tolerance}` in order: JS arithmetic mean without pre-rounding, list length, 0 except numeric raw or `.s` with the rule allowance; a named review sets it to 0 even in invalid controls. No reference means no baseline. Reduced protection on C10/C11/R05/D03 is a limitation of available scores, not consent to shrink the manifest.
5. To recover the exact pre-run seal, remove `seal` and `artifacts`, expand handles, insert `policies` before `treatments`. Iterate `modes` in ledger order. For each triple `[r,c,b]`, use profile name `p` and review name `a` from `pairs` with the defaults above. Let `t,u` be the respective alias treatments or null, `q` the expected reference hash (`r` except raw R02 uses G), `m` the manifest hash, `s` the parallel rules, `j=p`. For C11 set `j,m` null, keeping G rules only for sensitivity. Set `k=H([m,q,t,s,a])` and `policies[k]=[j,q,t,a]`. Append to the triple `H([k,j,mode,b,q,c,t,u,altered[id] or null])`, using `cap` instead of `j` only in this last hash for R10. Hash J of the expanded object. The immutable byte ledger, not a caller's claim, distinguishes policy and review variants.

## Setup, change cost and minimum missing proof

These are **observed lab counts**, not production estimates. One shared set of controlled bindings produced 18 profile entries, 11 predicate entries, 39 slot tuples including deliberate alternatives, nine review examples and 79 distinct policy hashes. The lab hand-specified the case and scorer mappings against the suite; it did not generate them from the Python producer. Reusing them in both models avoids a second comparison engine here, not the maintenance risk of a separate list in deployment.

| Work | Producer + 1.x | Proposed comparison on paper |
|---|---|---|
| Setup for W | Bind four cases, two definitions, one subject/trial, eight exact keys and one reviewed failure. Generate eight bit rows plus eight summaries; protect eight values instead of two. F 1,994→3,464 bytes; supplied baseline 285→786 bytes. | Same case, scorer, review and collection bindings. Eight required ids and rules, one manifest (344 compact lab bytes), policy and native F reference. No added key rows on raw. No measured implementation size or operating cost. |
| Additional work | Numeric rows add a second key, separate tolerance, and a transform for lower scores. Enforce exact key/sample coverage, source consistency, raw hard rules, review validity and missing-verdict handling before trusting the CLI. Provide a review of gains and unresolved failures. | Must read originals losslessly, authenticate controls externally, reconcile rows and summaries, check each side against the list, implement exact arithmetic and retain every reason. It cannot infer an omitted property or scorer. |
| T07 revision | Change one KE.cap threshold .5→.75; bit remains 0. Regenerate one of eight names and its baseline entry, seven unchanged. F75 is 1,760 compact bytes, augmented 3,465; new baseline 786 bytes. Rebind reference and review. | Change the same definition, one predicate digest, one slot id, revision W-1→W-2, manifest hash, reference and policy bindings. Seven ids unchanged; same 344-byte lab manifest size. Review the revised failing predicate again. |

The raw W baseline bytes stayed identical at T07/T08 despite the definition change. The projection reports `missing-metric "e6b845a63da7ec0098326c86cfe7d988.p": the baseline names it (0 over 1 sample) and this run has no such metric` and notes new `8e04276fd5f18a294dfbf8119d36d604.p`. T08 first used `old`, then `fresh` with identical revised files, manifest and guarded baselines within each profile.

**Approval gap.** Each independent immutable review id must authorize exactly one tuple: manifest hash, exact reference hash, reviewed slot and predicate digest. Each distinct profile/reference needs a separate id, including raw versus `one` and raw versus `full` versus `round`. The sealed aliases group different hashes: `fresh` groups F75 and its projection; `reviewL` groups three references. No such independent ids, protected profile-specific review records or proof of enforcement were provided. The nine lab groups are not a count of real reviews. Neither `old` nor `fresh` transfers authorization across profiles.

Only if independently verified for the corresponding profile would the old id prove a stale approval on the revised tuple and the fresh id allow T08a with exactly KE.cap outstanding. Absent that proof, the cause is *unverified approval* and the reference failure is unapproved, not a proven stale id or an authorized pass. Both strict zeroes leave the producer alternative's authorization unproven.

No live producer was edited. A one-definition revision localized to one case, automatic key generation, source-of-truth ownership, reliable producer exits and actual reviewer labor remain unmeasured. A second hand-maintained inventory at T07 is material for either approach. A wrapper comparing both runs to recover gains, acceptance or approval state would be a second comparator; none was credited. Blanket rejection of every failed case would also block W01 and A01.

Smallest evidence that could resolve the remaining questions:

- **Collection and eligibility (all, especially C10–11, R01–11, A01–07, T07–08):** one independently authorized suite revision, protected raw reference and candidate collection records with exact bytes, subject, treatments and versions, verifier outcomes for the same bytes with a broken binding, and immutable old/fresh approval records. Repeat after the one-predicate change and the A promotion. Include a missing file and a repeat of an allowed failure; a hash alone cannot prove origin.
- **Identity (W04, T01–12):** a versioned one-case export retaining two same-name bound scorers and two explicit trials through reorder and a duplicate substitution. Pair it with a trusted selector map and changed/missing scorer and case revisions. This separates wrong id, wrong version, unknown identity and genuine extra trial from a renamed or merged metric.
- **Native enforcement (C03–14, W, S, D):** a protected producer run with one isolated scorer error, another scored failure and the complete per-slot outcomes, plus native gate decisions for dropped-both, extra, duplicate and contradictory summaries. Show how simultaneous error and score, and separately absent verdict and numeric score, count. A real judged Brevity reference paired to saved B under the same scorer would settle D02; the constructed B+ cannot. Record diagnostics on and off. Saved errors and counters alone do not prove a blocking gate.
- **Numeric export (A, N, Z):** a versioned raw and additive pair preserving an actual pass bit, independent trend score and original decimals at the two half ties, signed tie, N22 operands, sub-millionth predicate and bound crossings and lower false verdicts. Include producer raw-bound decisions even where trends pass. Demonstrate exact one-sample inventory and tolerances. A weight claim would require a real weight field and counting rule, not Z. Repeat the instrumentation and review after T07.

The swap disproves sufficiency of the means on these controls. It does not disprove a producer with those capabilities. The evidence needed to distinguish that smaller solution from a second comparator is still missing.
