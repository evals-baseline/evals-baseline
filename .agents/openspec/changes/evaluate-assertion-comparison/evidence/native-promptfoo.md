# Promptfoo 0.125.1: native replay

**Strict 1.x signalled 5 of 18 regressions on the raw metrics and 18 of 18 on producer-generated singletons. Neither strict profile blocked any of the 17 expected passes.** That is a count of strict signals, not full decisions. The producer's own exit would have blocked six legitimate candidates with approved failures. The successful singleton run needed exact raw checks, separate numeric channels, protected reference edits and a custom inventory check. Even together these did not emit reviewed gains or an outstanding list.

[Study decision](../native-results.md) · [Frozen labels](../oracle.md) · [Measured ledger and input recipes](native-promptfoo.json) · [Reference eligibility](native-eligibility.md) · [Independent trust exercise](native-trust.md) · [Earlier offline reconstruction](promptfoo.md)

## Scope and denominators

I ran the real Promptfoo CLI against the repository's local deterministic capital provider. The `G_raw` export reports `metadata.exportedAt` as `2026-12-17T18:49:48.541Z`. Dates here reflect the collection host's clock, not an independent timestamp. No model, remote grader or paid call. These are new, controlled runs, not the original fixture files. `raw` means the actual native assertions, including the custom numeric or error scorer where specified. `single` (Q) adds stable assertion names, not a hand-written `namedScores` map. Both retain the original assertion, input, treatment and scorer semantics. They are separate executions, not the same bytes. An injected fault is never counted as an execution.

The pre-comparison seal was `a5927e64afdac5ec3f61312b2217c54dc948e066b6ac38ebbf587071ad3f1ad5` (1,123 files). Oracle SHA-256 `52c095707c0b565c7ed64bf00435d282b557bade0d727e10c0e00a1b08d637e3`; supplemental sheet `00bfc4761cd2dcad02bc2e3fa4547718d316577ae2f16828bf837dd6f5de0adf`. It fixed 62 profile inventories, 230 real exports (149 exit 0, 81 exit 100), 36 fault derivatives, 76 temporary comparison baselines, the pairs, allowances, treatments and review requests before strict replay. The separate trust evidence is not implied by these hashes.

Per primary profile, 65 pairs have two native exports, 16 use at least one controlled derivative, and C12/R01 deliberately lack a file. These counts describe origin, not whether the requested state was expressible: in particular C13 produced a **failed zero** rather than an absent measurement. All 83 rows remain in the denominator. C02 and D01 have no native exit for the exact controlled candidate. Among the other 15 expected-pass candidates, nine exited 0 and six exited 100 in each profile: W01, A01, A03, A05, N15 and N16. Requiring both producer exits to be clean would also reject A04's failing reference. The fixture generator's forced zero exit was not used.

| Hand label | Number | Raw strict 0 / 1 / 3 | Q strict 0 / 1 / 3 | Raw clear with local checks | Q clear with local checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| PASS | 17 | 17 / 0 / 0 | 17 / 0 / 0 | 17 | 17 |
| REGRESSION | 18 | 13 / 5 / 0 | 0 / 18 / 0 | 8 | 0 |
| INCOMPLETE | 9 | 1 / 7 / 1 | 0 / 8 / 1 | 0 | 0 |
| INVALID | 39 | 34 / 3 / 2 | 28 / 9 / 2 | 6 | 6 |
| Total | 83 | 65 / 15 / 3 | 45 / 35 / 3 | 31 | 23 |

“Clear” means strict exited 0 and neither local report had a blocking finding. It excludes the producer exit, reference eligibility and the separate trust verifier. A local report can list a noncritical failure without blocking. **The original 33/39 invalid signals in each profile are not directly comparable to DeepEval's results with reference eligibility.** See the [separate eligibility exercise](native-eligibility.md) for the added check. The six invalid rows still clear on **both** profiles were T08, A07, R03, R06, R08 and R09. They need review, exception or trust evidence outside the score comparison.

Raw strict caught C03, A02, A06, N02 and N22. Even with local checks it missed W04, N04–09 and N19. These are descriptive counts, not a new comparator. The table does not give credit for coincident exits or claim that a caller got all reasons.

Promptfoo's own candidate exit 100 signalled 10/18 regressions raw and 13/18 with Q. The additional three were N11, N13 and N14, where a separately emitted bound failed. The Q producer still exited 0 on N02, N04, N05, N19 and N22: only the trend comparison found those declines. Conversely both sides of W02 and W04 failed natively. Their failures alone cannot identify the exchange.

The ledger contains 104 rows each for raw and Q: 83 primary, C11authorized and T08fresh, 15 separate control attempts and X01–04. Three more numeric profiles contribute 31, 31 and 11 rows. N05's Q and full reversal are separate recorded arms, not new primary ids. In raw → Q → no-bound → unoriented → full order there were 281 row/profile checks (185/90/6 exits 0/1/3), using 244 distinct candidate/baseline pairs (148/90/6). Equal bytes reuse one invocation. Equal stdout is compressed separately; it is not a call count. No exit 2 occurred.

## How to read the comparisons

The primary table entries below are **raw strict / Q strict** exits. `0` includes advisories, `1` a strict finding, `3` inability to evaluate. They are not proposal statuses. `P`, `R`, `I`, `V` are the hand decisions PASS/0, REGRESSION/1, INCOMPLETE/3, INVALID/2. `+` means gain, `~` outstanding. Unless stated otherwise, a finding belongs to the candidate. `*` means France, Japan, Peru and Kenya. A missing group, an extra sample, a failed bit and an unscored slot are different evidence.

**Paper reading only.** I applied the [proposed decision rules](../design.md) by hand to the original slots of each of these same pairs. The last column states the conditional forecast, with the same forecast for all recorded transformations that preserve the original components. It assumes trusted identities, exact scorer definitions, treatment bindings and the counting conventions below. Augmented checks are declared auxiliary evidence, not additional required trials or a second loss. No proposal executable ran. The ledger's `judgments` preserves the label, attribution and limitations for every id and control; `U` means the probe did not supply the targeted state. No gain or exception is inferred from a CLI silence. An inadmissible reference suppresses all performance findings. Unsupported native states remain unknown even when a hand rule is clear.

| Id | Raw / Q | Observed distinction | Hand decision on the same evidence |
| --- | --- | --- | --- |
| C01, C02 | 0 / 0 | Two separate clean runs; C02 reverses result rows and each component list. Native reordered declarations also gave 0 / 0. | P, all eight, no gains |
| C03 | 1 / 1 | Accuracy 1→0.75 vs KE.cap bit 1→0; Mombasa passes format. | R, KE.cap hard + new + loss |
| C04 | 1 / 1 | Two sample deficits vs absent bits. Null grade and provider error, not zero scores. | I, PE.cap and PE.fmt unscored |
| C05 | 1 / 1 | Accuracy 0.666667 over three, both count deficits; Q identifies Kenya and the two absent Peru keys. | I, same Peru gaps **and** KE.cap hard + new + loss |
| C06 | 1 / 1 | Three countries, six observations. | I, KE.cap and KE.fmt missing |
| C07 | 0 / 1 | Raw case digest advisory; Q lacks Kenya, Italy extra. | V, unexpected Italy cap and format (null ids), KE.cap and KE.fmt missing |
| C08 | 0 / 0 | Extras advisory only. | V, four unexpected `extra` observations (null ids) |
| C09 | 1 / 1 | Format group missing vs four exact missing keys. | I, `*.fmt` missing |
| C10 | 0 / 0 | Both reduced exports match. Protected G still requires eight. | V, `*.fmt` missing on both sides |
| C11 | 0 / 0 | Same M pair, no inventory. Authorized M separately gives 0 / 0 with no local gaps. | V, control absent; omissions unknown. C11authorized: P, four capitals |
| C12 | 3 / 3 | File unreadable. | I, candidate absent, not eight failures |
| C13 | 1 / 1 | Native scorer throw looks like a 0.25 accuracy drop or a failed PE.cap bit. | Target I, PE.cap only. Native interpretation unknown without a placeholder rule; controlled omission I |
| C14 | 0 / 0 | Custom scored error survives with true/1. | V, PE.cap has both score and error; no trustworthy loss |
| W01 | 0 / 0 | Same weighted failure both sides. | P, ~KE.cap |
| W02 | 0 / 1 | Unchanged weighted accuracy. Q reports the Peru bit, not the gain. | R, PE.cap hard + new + loss; +KE.cap |
| W03 | 0 / 0 | Same W files, hard Kenya requirement. | V, ref KE.cap hard |
| W04 | 0 / 1 | Both checks called accuracy, same case mean. Q reports KE.B. | R, KE.B new + loss; +KE.A |

C05 used exactly `{"failOn":"Peru","answers":{"Kenya":"Mombasa"}}`, not F alone. Raw test pass/fail/error was 2/1/1, assertion pass/fail 5/1. Six scored. The native error count is advisory to strict. In contrast, C13/C14 use the same declared local JavaScript capital grader in the reference and candidate. Only the treatment changes. It checks for Lima, then for C13 throws `Capital scorer unavailable`. Promptfoo recorded `Custom function threw error: Capital scorer unavailable`, false/0, seven ordinary raw passes, one failure and **no** provider error. PE.fmt passed. The local check distinguishes this known throw prefix from an ordinary failed grade's explanation; that is a fragile convention, not a general error type.

`C13unscored` starts with the valid scorer control, removes only the PE.cap score and verdict, adds an explicit scorer error and removes that mirror **observation**, leaving its declaration in Q. Accuracy is 3/3/3, seven judged raw assertions. Raw strict sees fewer samples; Q lacks a key (1 / 1). The guard separately recorded `unscored error PE.cap` and the absent mirror. For C14 the scorer catches its own error after producing the value and returns both `error` and `metadata.scoringError`. Promptfoo kept them, passed all four cases and exited 0; the guard recorded `scored error PE.cap`. This establishes a custom convention only.

### Exchanges and maintenance

W uses `contains` at implicit weight 1, initial regex `^[A-Z]` at weight 3 under the **same** accuracy name, then format at implicit 1. The failing case has accuracy 3/4 and grade 4/5. Both W exports have accuracy sum/count/weight 15/8/16, value 0.9375, format 4/4/4, total grade 3.8, tests 3/1/0 and raw assertions 11/1. Q duplicates the original checks at their respective weights under distinct names (22/2). W02 removes Kenya's override and sets **only** `answers: {Peru: Quito}`. Kenya now passes, Peru fails. W's baseline is a **temporary record**, not a shipped baseline. Exact excerpts:

```text
evals-baseline 1.0.0 (specification 1.0) record: wrote "replay/W_raw.json" (2 metrics, 4 cases, promptfoo "0.125.1")
evals-baseline 1.0.0 (specification 1.0) check "controls/base-d0d24151560b92ea.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-12-17, the same day as this check on 2026-12-17
evals-baseline: no findings
```

```text
below-baseline "agent :: PE.cap.r1.capital.v1.c317a165b60f.bit": 0 over 1 sample is below the baseline 1 over 1 sample by 1, more than the tolerance 0
note: 2 metric(s) only in this run, not compared (rule 3): "agent :: accuracy", "agent :: format"
evals-baseline: 1 finding; exit 1 (--strict)
```

W04 isolates a different mechanism. On Kenya alone, Mombasa `(0,1)` → `Nairobi!` `(1,0)`. Two `accuracy` measurements, sum 1, weight 2, mean and grade 0.5. The distinct `contains` and regex definitions, not row order, anchor A and B. A alone was approved. A local open failure moves from A to B. Q reports `KE.B.r1.B.v1.8a35e3dca2b7.bit` falling, not the A gain. Without independent approval handling, blocking every producer failure would reject the reference as well.

| Setup or edit | Native declarations raw → Q | Config bytes raw → Q | Export bytes raw → Q | Generated Q keys selected for strict |
| --- | ---: | ---: | ---: | ---: |
| G | 8 → 16 | 2,163 → 2,848 | 24,363 → 31,886 | 8 |
| W | 12 → 24 | 3,108 → 4,185 | 30,034 → 41,823 | 12 |
| W02 candidate | 12 → 24 | 3,105 → 4,182 | 30,026 → 41,812 | 12 |
| T07 F | 8 → 16 | 2,192 → 2,877 | 24,545 → 32,091 | 8 |
| T07 revised | 8 → 16 | 2,193 → 2,879 | 24,550 → 32,099 | 8 |
| One L reference at 90 | 1 → 4 | 1,510 → 4,941 | 10,672 → 23,178 | 3 |

I used one reviewed slot list per suite to expand declarations, metadata, keys and guard selectors, not a second hand-maintained list. Raw and Q each need the independent subject, trial, scorer, reference and treatment bindings. Q additionally needs generated mirror definitions, exact key coverage and a selected baseline. Numeric Q adds three channels: exact predicate, exact bound and directional trend. The study's two custom guard modules were 125 and 62 lines, plus 29 lines of invocation and evidence collection. That is local experimental code, not a production cost estimate. The scorer/definition generator was 101 lines, plan expansion 118 and producer runner 49, including study-only cases. The draft would still need the profile, reconciliation, trust and review work; its implementation cost is unmeasured.

W02 changed one treatment map, no predicates, no reviewed inventory, no generated key and no approval. It needed a new candidate collection binding per profile. T07 changed **one** reviewed predicate, `contains` → `icontains`, for KE.cap only. Same Mombasa, same case revision, same treatment and bit 0. One original assertion and one Q mirror regenerated; one of eight selected names changed (`eb327914fefd` → `54e886ed1c4f`). Seven stayed fixed. The protected suite revision changed once. Inventory bytes went 4,171 → 4,173 raw and 4,851 → 4,854 Q. Promoting the revised failure for T08 needs one replacement manifest, reference, policy binding and fresh review per independent profile; the raw baseline metric values happen to be identical. There was no manual per-key inventory rewrite. Neither a generated name nor a manifest digest authorizes the new exception.

## Trial, approval and provenance controls

| Id | Raw / Q | Observed distinction | Hand decision |
| --- | --- | --- | --- |
| T01 | 0 / 0 | t1,t2 → t2,t1. | P, unchanged trials |
| T02 | 1 / 1 | Fewer samples vs exact missing key. | I, KE.t2 missing |
| T03 | 0 / 1 | t1 twice; same raw sample count, digest warning. | V, duplicate KE.t1 and missing KE.t2 |
| T04 | 0 / 1 | t3 cannot replace t2. | V, unexpected t3 null and KE.t2 missing |
| T05 | 0 / 1 | Declared version 2 rekeys t2. | V, KE.t2 declared scorer version changed, not missing |
| T06 | 3 / 3 | Component assertion objects removed from W04 candidate. Direction unreadable. | V, ambiguous KE.A and KE.B |
| T07 | 0 / 1 | Old key gone, new key advisory. Local check finds declaration change. | V, KE.cap definition changed |
| T08 | 0 / 0 | Identical revised pair with old, absent-proof or fresh approval. | V, stale control and unapproved ref KE.cap; absent proof: V, unverified instead; fresh: P, ~KE.cap |
| T09 | 0 / 1 | Revision 2 changes two keys. | V, KE.cap and KE.fmt case revision mismatch |
| T10 | 0 / 1 | Version omitted, mirror withheld. | V, KE.cap scorer version unproven |
| T11 | 0 / 0 | Nine observations; extra sample advisory. | V, duplicate KE.cap |
| T12 | 0 / 1 | Declared id `alternate`, same version. | V, KE.cap declared scorer mismatch |
| A01, A05 | 0 / 0 | 0.70 → 0.70 before and after A04, no promotion. | P, ~A |
| A02 | 1 / 1 | 0.70 → 0.69, zero effective tolerance. | R, A loss 0.01; ~A |
| A03 | 0 / 0 | 0.70 → 0.75 still below 0.80. | P, +A 0.05 and ~A |
| A04 | 0 / 0 | 0.70 → 0.85. | P, +A 0.15 |
| A06 | 1 / 1 | Explicit 0.85 promotion and exception removal, back to 0.70. Q reports bit and score. | R, A new + loss 0.15 > 0.02 |
| A07 | 0 / 0 | Promoted reference still lists old exception; both scores 0.85. | V, control exception on passing A |
| R01 | 3 / 3 | No baseline to check. | V, ref absent |
| R02 | 0 / 0 | One extra ASCII space; local digest mismatch. | V, ref bytes changed |
| R03 | 0 / 0 | Same bytes, untrusted reference treatment record. | V, ref provenance |
| R04 | 0 / 0 | Protected F treatment, presented G. | V, candidate collection mismatch |
| R05 | 0 / 0 | **Record refused**; partial strict probe only. | V, ref PE.cap and PE.fmt unscored, no gains |
| R06 | 0 / 0 | Same 0.70 inputs without a review. | V, ref A unapproved |
| R07 | 0 / 0 | Approved predicate at 0.59 cannot waive floor. | V, ref A bound breach only |
| R08, R09 | 0 / 0 | Exception on hard passing KE.cap or undeclared YY.cap. | V, invalid control target in each case |
| R10 | 0 / 0 | G inventory minus KE.fmt, old digest. Guard rejects before use. | V, control manifest mismatch |
| R11 | 0 / 0 | Empty result rows, intact named summaries, case warning. | V, unsupported aggregate-only candidate |

T01–05 used an explicit `vars.trial`, not Promptfoo repeat ordinals. T05 changed the declared version for KE.t2 from `1` to `2`. T12 changed the declared scorer id for KE.cap from `capital` to `alternate`. **Both kept the same built-in `contains` implementation.** Q regenerated the affected key from that metadata. T10 omitted the version and withheld the mirror; [DeepEval](native-deepeval.md) instead rekeyed a null version. Promptfoo strict detected the missing old keys, not the identity of the code that ran.

T05/09/10/12 also ran static controls with unmodified bytes and the identity change only asserted externally. Both strict and the local check cleared each. The corresponding paper mismatch needs independent proof; it cannot be recovered from matching rows. Promptfoo redacted predicate hashes in embedded test declarations but retained them in row `metadata.producerBindings`. The local check uses the protected definition and exposed row binding. Neither the field nor the shortened key authenticates who ran a scorer. The study did not establish automatic trial stability across natural retries.

Only [the trust exercise](native-trust.md) addresses signed origin claims and withheld review proof. Local hashes catch R02, R04 and R10, not R03. In T08 the local reader attributed the failed reference observation to KE.cap. The trust messages used the fixed KE.cap policy target; they did not discover that failure or independently attribute the slot from the export. Stale and fresh judgments require different protected tuples. Absent proof of `old` is not proof of staleness. Signatures in this simulation do not establish independent human review.

Other approvals in this ledger are controlled premises, not authenticated sign-offs. The local checker lists A as failed on A01–03 and A05; it does not promote, revoke, pair or approve it. That is why A03's gain and outstanding status are a real reporting gap even with a clean strict exit.

## Numeric traces

Each supplied value is a decimal **string** from the deterministic provider, also retained as `metadata.sourceDecimal`. The producer's JavaScript scorer supplies an actual numeric score and verdict. L is a controlled millisecond value, not measured wall latency or Promptfoo's built-in latency assertion. Its original score is higher numerically when worse; strict reads the custom `javascript` metric as higher-is-better. H/A use ≥0.80, floor 0.60 and allowance 0.02; L uses ≤110, ceiling 120 and allowance 10, except the stated controls. Predicates are noncritical unless marked hard. Approved failures have zero trend allowance. Bounds are independent and inclusive.

Strict exits below: **R** raw, **Q** instrumented round-first, **B** same without a bound bit, **U** predicate and bound with an unoriented raw trend, **F** full reversal `120 − x` before quantization (L only). The Q finding column identifies the actual falling channel. `–` means no finding or no such arm. Exact original tokens, bits and emitted trend scores for all 158 numeric exports are in `numerical`.

| Id | Original operands | R / Q / B / U / F | Q finding | Conditional paper result |
| --- | --- | --- | --- | --- |
| N01 | H 0.90 → 0.88 | 0 / 0 / 0 / 0 / – | – | P, loss equals 0.02 |
| N02 | H 0.90 → 0.879999 | 1 / 1 / 1 / 1 / – | score | R, H loss 0.020001 |
| N03 | L 90 → 100 | 0 / 0 / 0 / 0 / 0 | – | P, loss equals 10 |
| N04 | L 90 → 100.000001 | 0 / 1 / 1 / 0 / 1 | score | R, L loss 10.000001 |
| N05 | L 90 → 100.0000005 | 0 / 1 / 1 / 0 / 0 | score | R, L loss 10.000001 |
| N06 | H 0.80 → 0.79 | 0 / 1 / 1 / 1 / – | bit | R, H new only |
| N07 | L 110 → 111 | 0 / 1 / 1 / 1 / 1 | bit | R, L new only |
| N08 | H 0.80 → 0.7999996 | 0 / 1 / 1 / 1 / – | bit | R, H new only |
| N09 | L 110 → 110.0000004 | 0 / 1 / 1 / 1 / 1 | bit | R, L new only |
| N10 | H 0.90 → 0.89 | 0 / 0 / 0 / 0 / – | – | P, equals 0.89 floor |
| N11 | H 0.90 → 0.8899996 | 0 / 1 / 0 / 1 / – | bound | R, H below 0.89 only |
| N12 | L 90 → 95 | 0 / 0 / 0 / 0 / 0 | – | P, equals 95 ceiling |
| N13 | L 90 → 96 | 0 / 1 / 0 / 1 / 1 | bound | R, L above 95 only |
| N14 | L 90 → 95.0000004 | 0 / 1 / 0 / 1 / 1 | bound | R, L above 95 only |
| N15 | H 0.60 → 0.60 | 0 / 0 / 0 / 0 / – | – | P, ~H at floor |
| N16 | L 120 → 120 | 0 / 0 / 0 / 0 / 0 | – | P, ~L at ceiling |
| N17 | H 0.80 → 0.79 | 0 / 1 / 1 / 1 / – | bit | R, H hard predicate + new |
| N18 | L 100 → 90 | 0 / 0 / 0 / 0 / 0 | – | P, +L 10 |
| N19 | L 55.000001 → 65.0000015 | 0 / 1 / 1 / 0 / 0 | score | R, L loss 10.000001 |
| N20 | H 0.90 → 0.90 | 0 / 0 / 0 / 0 / – | – | V, control allowance 0.0200005 |
| N21 | H −0.0000005 → 0 | 0 / 0 / 0 / 0 / – | – | P, signed tie gives no gain |
| N22 | H 0.9000005 → 0.9000004 | 1 / 1 / 1 / 1 / – | score | R, H loss 0.000001, allowance 0 |

The B and U arms each signalled 10/13 regressions and blocked 0/8 passes within N01–22 alone. The extra A01–07 and R06–07 numeric arms had the same exits as Q. Including those arms gives 12/15 regressions and 0/12 false blocks each. B missed N11/13/14; the local raw bound check found all three. U missed N04/05/19. F signalled 5/7 L regressions, blocked 0/4 L passes and missed N05/19. Keeping Q on untouched rows, those substitutions give 15/18, 15/18 and 16/18 respectively. That last comparison is a derived substitution, not three new 83-row runs. Reversing around 120 was sufficient on the observed operands only: the declared L range extends to 1,000, so values above 120 could yield negative trends. No broader producer compatibility is established.

N05 raw is 90 → 100.0000005. F emitted 30 → 19.9999995, quantized to 30 → 20. Q emitted 30 → 19.999999. N19 F emitted 64.999999 → 54.9999985; Q emitted 64.999999 → 54.999998. For Q the producer first quantized the original **operands**, not their difference, then reversed L. N08/09 and N11/14 need the original predicate and bound before rounding. N21 uses range [−1,1], predicate ≥−0.5, floor −1 and zero tolerance. The native score can serialize as `-5e-7`; the provider token is `-0.0000005`, which rounds to zero toward positive infinity. N22 yields 900001 and 900000 millionths, not a rounded raw delta of zero. Actual lines:

```text
below-baseline "agent :: L.r1.L.v1.067f3f848929.score": 19.999999 over 1 sample is below the baseline 30 over 1 sample by 10.000001, more than the tolerance 10
below-baseline "agent :: L.r1.L.v1.067f3f848929.bound": 0 over 1 sample is below the baseline 1 over 1 sample by 1, more than the tolerance 0
```

## Summary, diagnostic and adversarial controls

| Id | Raw / Q | Local findings and conditional hand decision |
| --- | --- | --- |
| S01 | 0 / 0 | V, prompt accuracy weight 15 not 16; ~KE.cap |
| S02 | 1 / 0 | V, count 7 not 8; ~KE.cap. Raw strict sees fewer samples only. |
| S03 | 1 / 0 | V, both weight and count wrong; ~KE.cap |
| S04 | 1 / 1 | V, prompt error count 0 not 1; PE.cap and PE.fmt still unscored |
| S05 | 0 / 0 | V, run successes 3 not 4 |
| S06 | 0 / 0 | V, KE.cap false with score 1. No confirmed loss. |
| S07 | 0 / 0 | V, KE.cap score string `"1"`, no coercion |
| D01 | 0 / 0 | P, four diagnostic brief scores allowed, no required verdict missing |
| D02 | 0 / 1 | I, all four required brief verdicts missing; Q sees absent mirrors |
| D03 | 0 / 0 | V, same four missing verdicts on both sides |
| D04 | 0 / 0 | V, four undeclared brief observations, null ids |
| D05 | 1 / 1 | I, PE.cap missing despite four diagnostic scores |
| Z01 | 0 / 0 | V, both sides have four unsupported zero raw cost weights; not an arithmetic defect |
| X01 | 1 / 1 | V, duplicate FR.cap, missing FR.fmt and KE.cap hard + new + loss. Native duplicate probe also 1 / 1. |
| X02 | 0 / 0 | V, duplicate diagnostic KE.brief. Native attempt 0 / 0 also has validator failures. |
| X03 | 0 / 0 | V, two unexpected subject observations (null ids) and missing KE.cap/KE.fmt. Native attempt 0 / 0 did not change observed subject. |
| X04 | 1 / 0 | V, isolated accuracy sum 3 not 4. Raw drop of 0.25 does not identify a case. |

S01–03 changed only the named prompt fields, not the components or reviews. S04 changed only E's prompt error count; S05 only G's `stats.successes`. S06 keeps the score and the independently generated Q mirror. Set the original Kenyan capital verdict, grade and case false, `failureReason` 1, reason and error `Controlled inconsistent verdict`, and move one pass to failure in test, assertion and run counters. S07 changes only the underlying score type.

For B+, Promptfoo produced 12 judged passes with the custom length check. The **actual** request to omit `pass` returned a scorer validation failure and false/0, not four score-only results. D01native through D05native gave 0/0, 1/1, 0/0, 0/0 and 1/1. The attempted scorer never establishes B. The controlled B copies B+, deletes the four original `brief.pass` values, excludes them from assertion pass counts, removes their Q mirrors and corresponding declarations and named entries, and retains their four scores in sums/counts/weights. Case passes remain four. Eight judged raw assertions remain, seven on the separately generated PE.cap omission. D03 uses B on **both** sides. Treating optional scores this way needs an independently supported counting rule for either design.

Z is native: `cost` 0.002, raw weight 0, sum 0.008, count 4, named weight 4. A separate budget at 0.003 passes. The zero weight excludes that assertion from the raw case grade, not from the named total. Q also emits a nonnegative bit and `1 − cost` trend. Strict omits the original lower-is-better cost, not the thresholded budget. Neither the transformed score nor the correct named denominator resolves the proposed positive-weight restriction.

X01 replaces FR.fmt with another FR.cap in F, updating declarations, bindings, grade and named totals; raw accuracy becomes 4/5 over five and format 3/3. X02 duplicates KE.brief in B, with five named diagnostic scores but no new verdicts. X03 changes **only** the Kenya observation's provider label to `unregistered`. The real per-test override attempt left `agent` on the result despite its declaration. That is why the isolated subject conflict is constructed. X04 changes only the named sum. All X cases are outside 83.

## Reproduction and guard boundaries

1. Use checkout `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, Node `v25.9.0`, npm `11.21.0` and a separate empty study directory. The installation was `npm install --registry=https://registry.npmjs.org/ --no-audit --no-fund --no-update-notifier --save-exact --fetch-retries=1 --fetch-timeout=30000 --ignore-scripts promptfoo@0.125.1` (612 packages). Copy `fixtures/suites/promptfoo/agent.mjs` unchanged next to the inputs. Keep the project dependencies untouched. The ledger pins the CLI, provider, fixture generator, prior controlled inventory ledger and npm lock digest. A later dependency resolution is not guaranteed identical.
2. Expand the ledger as described below. Use fresh home, temp and per-invocation Promptfoo config directories. Pass only the executable search path, working directory, those paths, `CI=true`, `DO_NOT_TRACK=1`, `NO_UPDATE_NOTIFIER=1`, `PROMPTFOO_DISABLE_TELEMETRY=1`, `PROMPTFOO_DISABLE_UPDATE=1`, `PROMPTFOO_CACHE_ENABLED=false` and `PROMPTFOO_DISABLE_SHARING=1`. The native invocation below used the study root for `ROOT`, no network or child-process permission, one provider worker per evaluation, up to three independent CLI processes. This is not a sandbox guarantee for native add-ons. The observed exports have `metadata.promptfooVersion` 0.125.1 and `results.version` 3.

```sh
node --permission --allow-fs-read="$ROOT" --allow-fs-read="$ROOT/*" --allow-fs-write="$ROOT/*" --allow-addons --allow-worker node_modules/.bin/promptfoo eval -c "inputs/$id.json" -o "raw/$id.json" --no-cache --no-progress-bar --no-table --no-share --no-write --max-concurrency 1
node "$CHECKOUT/src/cli.mjs" --version
node "$CHECKOUT/src/cli.mjs" record "$reference" --baseline "replay/$refId.json" --tolerance 0
node "$CHECKOUT/src/cli.mjs" check "$candidate" --baseline "controls/base-$baselineId.json" --strict
```

3. Reconstruct the injected cases using the exact parent specified in `faults`, compact JSON in original property order, no final LF. C02 reverses case rows and each component array only. T06 drops every candidate component `assertion`; R02 adds one ASCII space to the **original reference bytes** instead of reserializing. R11 clears `results.results`. For C13's controlled omission delete `pass` and `score`, set reason and error to `Capital scorer unavailable` and `metadata.scoringError` likewise; remove that score from case and prompt named maps, drop the Q mirror observation and named contributions, and decrement assertion pass counts. The other edits are specified above. Native files have volatile ids, timestamps, local paths and timings. Exact output and trace hashes identify this collection, not the next run; compare semantic observations on a repeat. Raw reports, process logs, private paths and the temporary study drivers are not distributed.
4. Record each distinct present reference once, including fault references. There were 102 attempts: 100 wrote records, E raw and Q refused with exit 3. Z records exclude the unthresholded cost. The comparison baselines were independently frozen **before** `record`, never read from a candidate. All 999 selected metric occurrences on successfully recorded row/profile arms agreed in value and sample count. This does not verify the supplied tolerances. R05 uses only the sealed partial probe, R01 the deliberately absent `replay/absent-baseline.json`, C12 `replay/absent-export.json`. All real `record` and strict stderr streams were empty; `lines` includes the empty string.
5. Apply the local checks separately to each export with its protected profile, expected SHA-256 and treatment. There were 290 distinct input/control combinations. No check saw two exports, an expected status or an oracle row id. The driver selected the frozen inputs, never inferred expected slots from a candidate. The checker matches provider label/id, country, explicit trial or default t1, declarations, full assertion object and row bindings including case revision, scorer id/version and predicate digest. It checks required and optional multiplicity, unknown names, provider errors, explicit custom scorer errors, types, predicates, hard bounds and mirrors. A separate cardinality check requires `namedScoresCount[name] === 1` for each declared Q key. Ambiguous or duplicate observations are not chosen for comparison. The checker lists failed noncritical observations separately, not as approved exceptions.
6. Compare case verdicts, prompt test and assertion counts and run `stats` counts exactly. The arithmetic check allows `16 × Number.EPSILON × max(1, |actual|, |expected|)` for weighted case scores, per-name means, prompt case score, sums, weights **and prompt `namedScoresCount`**. A tiny fractional count discrepancy could escape that reconciliation. An absent assertion, nonfinite score or zero total case weight skips that case's score checks. After comparing test, assertion and run counters, the checker then returns without reconciling the prompt case score or named aggregates. A missing score with an explicit error is instead left out of the sums. A blocked file does not imply complete diagnostics.
7. Raw threshold, bound and trend channels use the supplied decimal token, at most seven fractional places here. The producer scales to ten-millionths as integers, rounds ties to positive infinity at millionths for Q trend only and emits separate original verdict and bound bits. The independent checker uses safe integer arithmetic over this restricted range. Missing values, nonnumeric evidence and ambiguous selectors do not get invented measurements.

These are study-specific checks for one prompt, one deterministic provider and a limited grammar of predicates. They do not verify every possible unused declaration, detached metadata item, Promptfoo error encoding or future aggregator. In particular the native X03 override never changed the observed provider and the local check cleared it. Exact slot coverage here does not prove an arbitrary suite has sufficient selector or trust evidence. The guard also cannot independently detect a forged binding without a trusted digest source.

### Ledger key

`columns` describes each compact array. Indices are zero-based. `comparisons` joins the profile, reference and candidate aliases, temporary baseline, controls, strict trace and independent local reports. `records` keys refer to native or injected aliases. Rebuild each stream by joining the referenced `lines` with LF, including the trailing empty string. Local findings are observations, not a merged priority decision; `open` means a failed noncritical predicate on that **one** side. `requests` are proposed review tuples, not signatures. The T08 absent-proof arm deliberately withholds the presented review. All score allowances not listed are zero, as are all bit and bound tolerances. R10 removes KE.fmt from the corresponding protected G slot list without changing the expected hash.

For exact input bytes replace each JavaScript declaration's two-element `value` with `expressionPrefixes[index]` concatenated directly with its suffix. These strings are controlled scorer declarations for Promptfoo only; the comparison never evaluates them. Expand declaration indices in `tests.assert`, `slots.selector.assertion` and `slots.emissions`, and binding indices in `tests.metadata.producerBindings`. Populate `configTemplate.providers[0].config` from `treatments` and replace `tests` with the listed expanded rows. Expand `profileTemplate` with the named suite, revision, ordered subset of countries, expanded slots and mode. Replace fields **in place**, compact UTF-8 `JSON.stringify` in the listed property order, no terminal newline. Hash the full predicate tuple, not its displayed 12-digit prefix. The key includes the slot (including trial where needed), case revision, scorer, version, predicate prefix and channel. Full identity remains in the protected inventory, not the spelling alone.

For each `baselines` entry construct `{spec:"1.0",source:{tool:"promptfoo",toolVersion:"0.125.1",shape:"promptfoo-results-3"},recordedAt:"2026-12-17T00:00:00.000Z",cases,metrics}`. Insert listed keys in order with prefix `agent :: ` and values `{value,samples,tolerance}`. Cases count reference rows; digest is the first 12 hex digits of SHA-256 over sorted compact `testCase.vars` strings joined by U+0001. For the original fields use reference `namedScores / namedScoreWeights` rounded by `Math.round(value * 1e6) / 1e6`; samples are `namedScoresCount`, not the denominator. Q and its variants select only `.bit`, `.bound` and `.score`. No baseline accepts a new key from the candidate. These files, not a shipped baseline, are what strict consumed.
