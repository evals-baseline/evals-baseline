# Comparison Specification Delta

## MODIFIED Requirements

### Requirement: Bind the run to the baseline tool before comparing

The comparator SHALL consume only the verified snapshots defined by the baseline contract: one protected suite revision, one native reference and one native candidate. Both exports MUST match the same pinned reader, version and shape. The comparator MUST NOT select another reader on failure, accept normalized rows as a third format or run a producer, scorer or adapter. The treatment identifies a collection, not the subject being compared.

#### Scenario: The other reader accepts the file

- **WHEN** a verified Promptfoo reference faces a DeepEval export or the reverse, or a candidate uses a different producer version or aggregate-only format
- **THEN** the result is INVALID even if all metric names agree, without invented row gaps or performance claims for that file.

#### Scenario: A different case set comes from the same tool

- **WHEN** a four-case Promptfoo reference with two required checks per country meets a three-case candidate missing Peru
- **THEN** the same reader reports both Peru ids `missing` and still evaluates the other six valid checks; with no other defects the result is INCOMPLETE.

#### Scenario: Separate treatments can evaluate the same subject

- **WHEN** protected receipts bind two different treatments to the same reviewed profile and subject and both exports satisfy every required check
- **THEN** the result is PASS; the treatment change neither breaks pairing nor creates a gain.

### Requirement: Quantize the operands separately

Only for trend, the comparator SHALL compute `q(x) = floor(x * 1000000 + 0.5)` exactly on each original decimal. This rounds to the nearest integer millionth, ties toward positive infinity, with one zero. It MUST NOT round the difference, use binary floating point, reverse a score before rounding or use the rounded values for range, predicate, verdict or bound checks. The policy already gives `allowedLoss` in integer millionths.

#### Scenario: Exact and apparent ties

- **WHEN** scores are `0.0000005`, `-0.0000005`, `-0.9140625`, `0.9140625`, `0.0001245` and `0.0001265`
- **THEN** their integer operands are `1`, `0`, `-914062`, `914063`, `125` and `127`, respectively.

#### Scenario: Two close scores straddle a tie

- **WHEN** a higher-is-better check moves from 0.9000005 to 0.9000004 with two passing verdicts, satisfied bounds and zero allowance
- **THEN** the operands are 900001 and 900000; `excess-loss` alone gives REGRESSION despite a raw difference of only 0.0000001.

#### Scenario: A signed tie does not create a gain

- **WHEN** a higher-is-better score moves from -0.0000005 to 0 on [-1,1] with predicate at least -0.5, floor -1 and zero allowance
- **THEN** both pass and round to zero; the result is PASS without a gain.

### Requirement: Keep a stable order and retain independent context

The comparator SHALL collect independently supported `(side, slot, code)` tuples without mutating inputs. Report each once in byte order by side, slot (null first), then code. Sort and deduplicate `gains` and `outstanding` separately by reviewed id. Slots MUST be reviewed ids; file defects and unknown extras use null. Reporting applies its cap and the first applicable status: INVALID/2, INCOMPLETE/3, REGRESSION/1, otherwise PASS/0. Only PASS succeeds.

#### Scenario: Keys contain numbers

- **WHEN** the manifest lists `00000000000000000000000000000002` before `00000000000000000000000000000001` and both are missing from the candidate
- **THEN** the `missing` finding for the id ending in `01` precedes the one ending in `02`, regardless of metric names or input order.

#### Scenario: One error and an independent loss

- **WHEN** the candidate has both required Peru checks unscored and Kenya's hard capital bit changes from 1 to 0
- **THEN** INCOMPLETE/3 retains `unscored` at both Peru ids and `hard-breach`, `new-failure` and `excess-loss` at Kenya's capital id.

#### Scenario: A duplicate, a gap and an independent loss

- **WHEN** the candidate duplicates trial A, omits B and newly fails hard bit C
- **THEN** INVALID/2 retains `duplicate` at A, `missing` at B and all three performance findings at C; reordering rows changes none of them.

#### Scenario: Independent summary contradictions

- **WHEN** a candidate corrupts both Promptfoo prompt weight and component count, or both DeepEval score multiset and pass count, without changing the uniquely matched observations
- **THEN** INVALID/2 retains both file findings (`prompt-weight` and `prompt-count`, or `metric-scores` and `metric-passed`) and any independently supported outstanding id.

#### Scenario: A malformed verdict cannot explain a counter below the proven minimum

- **WHEN** seven of eight Promptfoo candidate components have Boolean `pass: true`, Kenya capital has the string `"true"` instead, and the prompt reports `assertPassCount` 0
- **THEN** INVALID/2 retains candidate `invalid-verdict` at Kenya capital and `prompt-assertions-passed` with null slot. The seven proven passes alone contradict zero.
- **AND** changing only the counter to 8 leaves `invalid-verdict` but no proven counter contradiction. The comparator cannot count the string as either a pass or a failure.

## ADDED Requirements

### Requirement: Compute exact differences across the declared scale

The comparator SHALL support exact integer arithmetic for all operands, differences and allowances within the input token limits and declared scale. It MUST NOT impose the old mean limit, lose significant digits, clamp values or average an out-of-range observation back into range.

#### Scenario: Large scores still differ by one millionth

- **WHEN** a higher-is-better score falls from 10000000000.000001 to 10000000000 on [0,20000000000] with predicate and floor 0 and no allowance
- **THEN** the integer loss is 1 and the result is REGRESSION, not equality or an aggregate magnitude refusal.

### Requirement: Establish coverage independently on each side

The comparator MUST match each readable, bound export to the entire protected inventory, not the other export. Each required slot needs one observation per side; each diagnostic allows zero or one. Each observation MUST identify exactly one slot. Report `missing`, `duplicate`, `unexpected` and `ambiguous` separately. Never pick among duplicates, intersect runs, zip rows by index or fill gaps with zero.

#### Scenario: A repeated trial does not replace the absent trial

- **WHEN** the inventory requires `t1,t2` and the candidate contains `t2,t1`, just `t1`, or two identical copies of `t1` instead
- **THEN** the reordered passing pair passes, the singleton gives INCOMPLETE with `missing` at `t2`, and the duplicate gives INVALID with both `duplicate` at `t1` and `missing` at `t2` with no decision for either trial.

#### Scenario: Both exports silently lose the same property

- **WHEN** both exports have four capital checks but the manifest also requires four format checks
- **THEN** each of the four format ids has `missing` on both sides and the result is INVALID.
- **AND** the same exports can pass under a separately authorized four-capital inventory; an absent inventory instead gives a control gap, not an inferred inventory.

#### Scenario: A replacement preserves every total

- **WHEN** Italy replaces Kenya in an otherwise passing four-country candidate with two required properties per country
- **THEN** the comparator reports candidate `unexpected` with null slot and `missing` at both Kenya ids, even though eight observations remain.

#### Scenario: An unsupported metric in France cannot conceal an absent Kenya case

- **WHEN** a DeepEval candidate contains only France, Japan and Peru against four required countries, with `null` appended to France's otherwise complete `metricsData` after Accuracy and Format
- **THEN** INVALID/2 retains candidate `unsupported` with null slot and `missing` at both Kenya ids. The malformed entry belongs to France and cannot supply either Kenya observation.
- **AND** removing only that entry leaves INCOMPLETE/3 with the same two gaps. A wholly unsupported export without identifiable cases does not justify per-slot gaps.

#### Scenario: An unregistered subject reuses trusted metric names

- **WHEN** a Promptfoo provider label changes only on the Kenya row with two components and the new provider selector is undeclared
- **THEN** the two observations yield a deduplicated file-level `unexpected` and both Kenya ids are `missing`; their metric names do not prove the subject.

#### Scenario: Extra observations are not optional by default

- **WHEN** a candidate adds four passing checks outside both arrays but covers all eight required slots
- **THEN** it is INVALID with one deduplicated file-level `unexpected` finding; a producer-supplied id cannot enter the result.

### Requirement: Attribute drift only from independent identity evidence

The comparator SHALL match the complete structural selector and protected slot proof. It MUST NOT use a label alone, output, verdict, score, file order, run id, treatment or elimination to identify a slot. An independently unique case, subject, property and trial may identify a defect, not grant coverage. Drift or missing proof MUST NOT permit performance claims, approval reuse or a second inferred absence for that observation.

#### Scenario: An undeclared trial is not the last required trial

- **WHEN** `t1,t3` appear instead of declared `t1,t2`
- **THEN** report `unexpected` with null slot and `missing` at `t2`, not drift at `t2`.

#### Scenario: Same score but different trusted bindings

- **WHEN** the collector identifies `t2` but changes scorer `capital` version 1 to version 2, changes only the scorer id, or cannot prove its version
- **THEN** either change gives `scorer-mismatch` at `t2`; missing proof gives `provenance` there, not a default to version 1.

#### Scenario: Revised case and unchanged answers

- **WHEN** the candidate receipt binds both Kenya observations to a different case revision with unchanged input and output values
- **THEN** both reviewed Kenya ids have `revision-mismatch`, with no gain or loss for either.

#### Scenario: A distinct extra definition does not displace an exact match

- **WHEN** a passing eight-check Promptfoo reference meets a candidate with all eight exact selectors, a new hard Kenya capital failure and four undeclared weight-3 `^[A-Z]` assertions sharing `accuracy` with the capital checks
- **THEN** INVALID/2 retains one candidate `unexpected` with null slot and `hard-breach`, `new-failure` and `excess-loss` at Kenya capital, regardless of component order. No exact capital match has `definition-mismatch`.
- **AND** declaring only those four extras as diagnostics removes `unexpected`, leaving REGRESSION/1 with the three Kenya findings. Replacing rather than supplementing a uniquely anchored definition still gives `definition-mismatch`.

#### Scenario: The same property name masks a new predicate

- **WHEN** the uniquely anchored Kenya capital definition changes from `contains` to `icontains` or its DeepEval threshold changes from 0.5 to 0.75 while the bit remains 0
- **THEN** report candidate `definition-mismatch` at that id, not an outstanding approved failure under the old definition.

#### Scenario: Erased discriminators leave two possible properties

- **WHEN** two checks share the same case and metric and lose the distinct Promptfoo assertions or DeepEval threshold and scorer distinctions
- **THEN** the result is INVALID with `ambiguous` for both implicated reviewed slots without assigning either row or inferring which failed; use null if no reviewed group can be established.

### Requirement: Separate optional diagnostics from required decisions

Diagnostics SHALL participate in identity, multiplicity and native reconciliation, never in required coverage, performance decisions, gains or outstanding failures. A profile-accounted diagnostic without a verdict MUST NOT create a required pass or a missing-verdict finding. Invalid or contradictory evidence remains invalid even for diagnostics.

#### Scenario: Four score-only observations change role

- **WHEN** four score-only Brevity checks accompany eight complete required checks and their native totals reconcile
- **THEN** declaring them diagnostic allows PASS even if absent from the reference; undeclared they give `unexpected`, and required against a complete reference they give INCOMPLETE with four `missing-verdict` findings.
- **AND** if both sides lack those four required verdicts, report all eight side-specific gaps and INVALID.

#### Scenario: A protected throw names an absent diagnostic

- **WHEN** a Promptfoo reference contains eight passing required checks and no Brevity observations, but its protected `errors` list claims a throw for Kenya's diagnostic Brevity slot
- **THEN** INVALID/2 reports reference `invalid` at that diagnostic id. Optional absence is legal, but no corresponding component supports the claimed throw.
- **AND** with `errors: []` and an otherwise valid candidate containing the four reviewed score-only diagnostics, the same reference permits PASS/0.

#### Scenario: Optional coverage cannot absorb errors

- **WHEN** the four diagnostic checks are present but the candidate omits Peru's required capital check
- **THEN** it remains `missing`; repeating a diagnostic also gives `duplicate` there and raises the status to INVALID.

### Requirement: Require independent score and native verdict evidence

Each required observation MUST have an in-range JSON number and a native Boolean verdict. Check the raw decimal against the inclusive numeric predicate in its direction, or require exactly 1 for a true bit and 0 for a false bit. Reject incompatible native thresholds, invalid scores (`invalid-score`) and malformed or contradictory verdicts (`invalid-verdict`). Never infer verdicts, rerun a scorer or decide performance on defective observations.

#### Scenario: A score alone cannot establish success

- **WHEN** a required numeric observation has a score and threshold but no verdict
- **THEN** report `missing-verdict` even when the score satisfies the predicate.

#### Scenario: A score-only row omits its threshold too

- **WHEN** a DeepEval candidate omits both threshold and verdict for a scored property with one possible case, metric name, strict mode and protected scorer binding
- **THEN** report `missing-verdict` there without also reporting `missing`, inferring a verdict or scoring a gain; multiple possible properties instead give `ambiguous`.

#### Scenario: Placeholders are not measured failures

- **WHEN** a Promptfoo provider error leaves a false case with a zero placeholder and no grading result, or DeepEval reports two Peru metric errors with false success and no score
- **THEN** the two affected candidate slots are `unscored` even when native error counts reconcile; a wrong error count adds `prompt-tests-errors` or `metric-errors` without removing either gap.

#### Scenario: One throw is not a whole provider failure

- **WHEN** only the Peru capital scorer has a confirmed throw under the reader's error convention and Peru format is scored
- **THEN** only the capital id is `unscored`, leaving seven scored checks; a genuine score and explicit scoring error on that same observation instead give INVALID, not a loss.

#### Scenario: A failed assertion can explain its grade

- **WHEN** a genuine failing Promptfoo assertion supplies its failure explanation, bit 0 and false verdict without a scoring error
- **THEN** the comparator uses that failure rather than calling it unscored.

#### Scenario: Exact scale and type checks precede trend

- **WHEN** the valid scale is [0,1] and a candidate supplies the string `"1"`, 1.00000001 or -0.00000001
- **THEN** each gives `invalid-score`, not a clamped or rounded result; 0 and 1 themselves are in range.

#### Scenario: A verdict contradicts the raw evidence

- **WHEN** a bit of 1 has verdict false, a score of 0.7999999 claims success against minimum 0.80, or latency 90 claims failure against maximum 110
- **THEN** each gives `invalid-verdict` and no performance finding for the affected slot, even with reconciled counts.

#### Scenario: A numeric score does not become a bit

- **WHEN** a supported numeric check reports a cost of 0.002 and a true verdict against a ceiling of 0.003
- **THEN** trend uses 0.002, not 1.

### Requirement: Admit the entire reference before judging performance

Every control or reference defect, including file, proof, summary and coverage failures, MUST block all candidate performance findings, gains and outstanding ids, not independent input defects. On each assessable reference slot, a failed hard predicate or breached hard bound gives `hard-breach`; a failed noncritical predicate without verified exception gives `unapproved`. Approval MUST NOT waive a bound.

#### Scenario: The exception target is ineligible

- **WHEN** the verifier establishes that an exception targets a passing or unavailable reference observation
- **THEN** control `exception` blocks admission even if every other slot passed and had valid proof.

#### Scenario: A defective reference is not a lower bar

- **WHEN** a reference has a hard capital failure or required unscored Peru checks and the candidate fixes them
- **THEN** the result is INVALID with reference `hard-breach` or the corresponding `unscored` findings and no gains.

#### Scenario: Unapproved failure above the floor

- **WHEN** a noncritical reference scores 0.70 below its predicate minimum of 0.80 but above its hard floor of 0.60 without verified review
- **THEN** `unapproved` invalidates the reference even if the candidate would pass.

#### Scenario: An approval cannot authorize 0.59

- **WHEN** an approved noncritical reference scores 0.59 against floor 0.60 and predicate minimum 0.80 and the candidate repeats 0.59 or improves to 0.60
- **THEN** with no other defects, only reference `hard-breach` remains; there is no candidate breach, gain or outstanding id.

#### Scenario: Independent candidate defects remain visible

- **WHEN** a reference summary is inconsistent and the candidate duplicates one slot, loses another hard bit and fixes an approved failure
- **THEN** the reference summary defect and candidate duplicate remain, but no candidate performance finding or list entry appears.

### Requirement: Apply three independent blocking conditions per trial

With admissible controls and reference, judge each uniquely supported required candidate observation independently. A failed `hard` predicate or raw score beyond the hard bound gives `hard-breach` once. A passing reference verdict followed by a failed verdict gives `new-failure` in either class. Directional loss strictly above effective allowance gives `excess-loss`. All applicable findings MUST survive.

#### Scenario: A better attempt cannot substitute for a loss

- **WHEN** a trial fails but another trial, subject or diagnostic lifts a weighted average or increases sample size
- **THEN** neither the gain nor the larger sample cancels a finding. The comparator MUST NOT retry, choose a best attempt or infer significance.

#### Scenario: One bit supports three findings

- **WHEN** a hard Boolean changes from 1 to 0 with minimum 1 and zero loss allowance
- **THEN** report `hard-breach`, `new-failure` and `excess-loss` on that id from the one grade; the noncritical counterpart with minimum 0 gives only the last two.

#### Scenario: Equal means hide an exchange across countries

- **WHEN** Kenya's approved capital failure is fixed and Peru newly fails its hard capital bit while Promptfoo accuracy stays 15/16 or DeepEval accuracy stays 3/4
- **THEN** REGRESSION retains the three Peru findings and one Kenya gain, with no outstanding Kenya failure.

#### Scenario: One shared metric hides a within-case exchange

- **WHEN** two distinct noncritical Boolean properties under one metric move from (0,1) to (1,0) with approval only for the first failure
- **THEN** despite a mean of 0.5 on both sides, the first gains and the second gives `new-failure` and `excess-loss`.

#### Scenario: Two repeats move in opposite directions

- **WHEN** two passing higher-is-better trials at 0.90 move to 0.87 and 0.95 with allowance 20000 and floor 0.60
- **THEN** the first gives `excess-loss` and the second a gain; the result is REGRESSION.

### Requirement: Check raw predicates and hard bounds independently

The comparator SHALL use inclusive `higher` minimums and `lower` maximums on raw scores regardless of allowance, review or verdict. Unless stated otherwise the numeric scenarios use noncritical rules and consistent native verdicts: H uses [0,1], minimum predicate 0.80, floor 0.60 and `allowedLoss` 20000. L uses [0,1000] ms, maximum predicate 110, ceiling 120 and `allowedLoss` 10000000.

#### Scenario: New failure without excess loss

- **WHEN** H moves from 0.80 to 0.79 or 0.7999996, or L moves from 110 to 111 or 110.0000004
- **THEN** each gives only `new-failure`, even where the rounded trend is zero.
- **AND** making H hard for 0.80 to 0.79 adds `hard-breach` even though the floor and trend pass.

#### Scenario: Floor stricter than the predicate

- **WHEN** H starts at 0.90 with floor 0.89 and ends at 0.89 or 0.8899996
- **THEN** equality passes; the second candidate gives only `hard-breach` despite rounding to 0.89.

#### Scenario: Ceiling stricter than the predicate

- **WHEN** L starts at 90 with ceiling 95 and ends at 95, 96 or 95.0000004
- **THEN** equality passes; the latter two give only `hard-breach` despite passing verdicts and allowed losses.

#### Scenario: Approved failures exactly on a bound

- **WHEN** an approved H stays at 0.60 or an approved L stays at 120
- **THEN** each passes with that id outstanding; a candidate of 0.5999999 or 120.0000001 respectively instead breaches the bound even though trend rounds to zero.

### Requirement: Calculate absolute directional loss in millionths

Loss SHALL be `q(reference) - q(candidate)` for `higher`, and `q(candidate) - q(reference)` for `lower`, in the slot's unit. Equal loss and allowance MUST pass trend. A negative loss gives a gain, not credit against other slots. The comparator MUST NOT apply a percentage, a global threshold or a check-time override.

#### Scenario: Higher equality and one unit beyond

- **WHEN** H moves from 0.90 to 0.88 or 0.879999
- **THEN** loss 20000 passes; 20001 gives only `excess-loss`.

#### Scenario: Lower equality and one unit beyond

- **WHEN** L moves from 90 to 100, 100.000001 or 100.0000005 ms
- **THEN** loss 10000000 passes and both larger scores give only `excess-loss` at 10000001; reversing the last score to 19.9999995 before rounding would wrongly hide the loss.

#### Scenario: Positive tie that binary scaling can miss

- **WHEN** L moves from 55.000001 to 65.0000015 ms
- **THEN** the candidate rounds to 65000002 millionths and loss 10000001 gives only `excess-loss`.

#### Scenario: Better latency

- **WHEN** L moves from 100 to 90 ms
- **THEN** loss is -10000000; the result is PASS with one gain.

### Requirement: Restrict exceptions to the exact ongoing failure

Only a verified, failed noncritical reference predicate MAY persist in the same slot. While the candidate still fails it, the comparator MUST use zero effective allowed loss and include that id in `outstanding`. Otherwise it SHALL use the configured allowance. A fixed verdict or a negative loss independently adds the id to `gains` once. Both lists may contain the same id. Every comparison MUST be stateless; observing a fix neither promotes it nor retires the approval.

#### Scenario: Same failure, smaller score

- **WHEN** approved H at 0.70 moves to 0.69
- **THEN** the same id is outstanding and `excess-loss` alone gives REGRESSION because 10000 exceeds zero, not because of a new failure.

#### Scenario: No change, partial improvement and full fix

- **WHEN** approved H at 0.70 stays at 0.70, improves to 0.75 or reaches 0.80 or 0.85
- **THEN** each passes; the unchanged id is outstanding only, the partial improvement is both a gain and outstanding, and a fix is a gain only.

#### Scenario: A fix without a rounded gain

- **WHEN** approved H at 0.7999999 reaches 0.80 and the native verdict changes to true
- **THEN** the id is a gain even at zero rounded loss and is no longer outstanding.

#### Scenario: Recurrence before and after reviewed promotion

- **WHEN** a candidate fixes approved H at 0.70 to 0.85, then another candidate scores 0.70 against the original reference
- **THEN** the second comparison still passes with H outstanding.
- **AND** after review promotes 0.85 and removes the exception, 0.70 gives `new-failure` and `excess-loss` at 150000; retaining an exception on the passing reference instead makes the control INVALID.

## REMOVED Requirements

### Requirement: Keep comparison operands within the exact integer range

**Reason**: The fixed 4,000,000,000 mean ceiling existed to fit scaled differences into binary64 integers.
**Migration**: The comparator MUST use exact integers over the declared per-observation scale and bounded decimal tokens.

#### Scenario: Two scores average to the former limit

- **WHEN** one trial scores 5000000000 and another 3000000000 on a scale limited to [0,4000000000]
- **THEN** the first gives `invalid-score` even though their mean would previously have fit.

### Requirement: Select case identities before hashing

**Reason**: A selection by first test index can erase distinct observed trials.
**Migration**: Each observation MUST match a reviewed selector.

#### Scenario: Same index, different cases

- **WHEN** two rows share an index but have distinct reviewed selectors
- **THEN** both participate in coverage.

### Requirement: Compute a deterministic short digest

**Reason**: A truncated digest does not identify the missing property.
**Migration**: Consumers MUST use the manifest and full byte bindings.

#### Scenario: No digest substitute

- **WHEN** only a matching 12-digit digest is supplied
- **THEN** it cannot authorize comparison.

### Requirement: Report case drift without gating metrics

**Reason**: Drift can make the paired observations meaningless.
**Migration**: Unreviewed substitutions MUST invalidate the comparison.

#### Scenario: Same count, changed case

- **WHEN** one required case is replaced by an undeclared case
- **THEN** the change blocks rather than yielding an advisory note.

### Requirement: Match exact keys and distinguish missing from refused (rule 1)

**Reason**: A metric name can represent several properties.
**Migration**: Consumers MUST declare distinct slot identities.

#### Scenario: Same display name

- **WHEN** two assertions share `accuracy`
- **THEN** one grade cannot satisfy both.

### Requirement: Classify each unreadable or absent guarded key

**Reason**: One aggregate refusal cannot describe individual evidence gaps.
**Migration**: The comparator SHALL distinguish gaps from invalid data per slot.

#### Scenario: Different missing evidence

- **WHEN** A is absent and B has only a score
- **THEN** the result distinguishes `missing` at A from `missing-verdict` at B.

### Requirement: Round means after aggregation

**Reason**: Means hide exchanges.
**Migration**: Each trial MUST retain its own raw score.

#### Scenario: Weighted evidence

- **WHEN** a weight-3 success shares a metric with a weight-1 hard failure
- **THEN** the weighting does not reduce the failure's impact.

### Requirement: Flag only drops beyond the held tolerance (rule 2)

**Reason**: A tolerated trend can cross a predicate.
**Migration**: The comparator MUST check verdicts and bounds as well as loss.

#### Scenario: Allowed drop, newly failed verdict

- **WHEN** H falls from 0.80 to 0.79
- **THEN** the new failure blocks independently of the 20000 allowance.

### Requirement: Group readable run-only metrics (rule 3)

**Reason**: A new observation may signal a suite change.
**Migration**: Optional properties MUST be reviewed as diagnostics before use.

#### Scenario: Added passing metric

- **WHEN** an unlisted metric appears only in the candidate
- **THEN** it is unexpected, not an advisory addition.

### Requirement: Compare sample counts independently (rule 4)

**Reason**: Counts cannot establish trial identity.
**Migration**: Every required trial MUST occur exactly once per side.

#### Scenario: Increased count

- **WHEN** an extra copy of a passing check raises the sample count
- **THEN** it gives `duplicate`, not a note about more samples.

### Requirement: Order the five kinds of notes

**Reason**: Aggregate notes can expose raw producer strings and conceal blocking errors.
**Migration**: Consumers SHALL use the closed findings and two id lists.

#### Scenario: Native error text

- **WHEN** a provider error contains an arbitrary message
- **THEN** the result identifies affected reviewed ids without copying the message.

### Requirement: Use the same aggregate rules for checks and replacements

**Reason**: Recording no longer replaces or judges a reference.
**Migration**: Operators MUST review a proposal separately and check against approved controls.

#### Scenario: Proposed policy is not a check

- **WHEN** recording prepares a new policy
- **THEN** the proposal cannot authorize a PASS or a replacement.
