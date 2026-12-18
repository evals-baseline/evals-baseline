# Assertion Inputs Specification Delta

## Purpose

Define the evidence a future major would need before it could compare individual checks. These are proposed requirements, not features of 1.x or claims about native support.

## ADDED Requirements

### Requirement: One pinned profile per comparison

The offline comparator SHALL use one suite, one saved native reference and one saved native candidate under the same reviewed profile. A profile MUST pin the reader, producer version, export shape, identity fields, scoring, error, weight, aggregation, denominator and rounding rules. Only Promptfoo and single-turn DeepEval are in scope. Normalized rows MUST remain private, not a third run format or a plug-in interface.

#### Scenario: Similar shapes do not prove compatibility

- **WHEN** two files share a results schema number but one producer version differs from the pinned version
- **THEN** the comparison is INVALID even if the metric labels agree

#### Scenario: Version absent from the export

- **WHEN** a DeepEval export lacks producer version evidence and no trusted collection record binds its bytes to the pinned version
- **THEN** the proposed comparator rejects the profile as unverifiable, even if a generator elsewhere pins a version

#### Scenario: Unsupported shape or aggregation

- **WHEN** an export is conversational, mixes suites, supplies only aggregates or uses an aggregation rule the profile cannot explain
- **THEN** the comparator returns INVALID without guessing a compatible profile or running an adapter

### Requirement: Closed public objects

The comparator SHALL accept exactly these control fields: `manifest/2.0` has `schema`, `suite`, `revision`, `profile`, `required`, `diagnostic`; `policy/2.0` has `schema`, `manifestSha256`, `referenceSha256`, `referenceTreatment`, `rules`, `exceptions`. Each `schema` MUST equal its literal tag. The only public result object is `result/2.0` as defined in assertion-reporting. Required fields, closed definitions and unambiguous JSON MUST hold throughout.

#### Scenario: No implicit defaults or extensions

- **WHEN** a control omits `diagnostic` or `exceptions`, adds an override, changes a schema tag, has the wrong type or contains conflicting definitions
- **THEN** the comparator returns INVALID rather than ignoring a field or substituting a default

#### Scenario: Duplicate JSON members

- **WHEN** a native file or control repeats an object key, including equal values or two spellings that decode to the same key
- **THEN** the comparator returns INVALID before any last-value selection can hide the conflict

### Requirement: Protected controls and byte bindings

The consumer MUST supply reviewed controls outside candidate control. The policy SHALL bind the exact manifest and reference file bytes by SHA-256 and name the reference treatment. Trusted collection records MUST bind each export's exact bytes to its own treatment version. The consumer MUST verify the candidate digest and treatment before comparing. Digests alone MUST NOT count as proof of origin.

#### Scenario: Equivalent content with different bytes

- **WHEN** whitespace changes in the approved manifest or native reference without a new policy binding
- **THEN** the comparison is INVALID even if parsing would produce identical values

#### Scenario: Treatment provenance differs from identity

- **WHEN** the protected records verify different model or prompt versions for the two exports and the subject slot is unchanged
- **THEN** the comparator keeps the treatment versions as provenance and pairs the same subject slot

#### Scenario: Substituted candidate or approval

- **WHEN** a present export lacks a trusted binding, its digest or treatment disagrees with the record, or the candidate supplies a replacement policy
- **THEN** the comparison is INVALID and the untrusted data cannot grant an exception

#### Scenario: No candidate collected

- **WHEN** the controls and reference are valid but the candidate export is absent
- **THEN** the comparison is INCOMPLETE, not a digest mismatch or an empty successful run

### Requirement: Protected verifier and surface together

A protected offline verifier MUST authenticate collection and approval evidence against the same immutable inputs consumed by the selected surface. The composed path SHALL reject missing or mismatched proof before authorizing comparison. An unverified invocation MUST NOT succeed. Candidate-controlled arguments, environment, file contents or a bare trust flag MUST NOT bypass verification. A missing candidate export remains an evidence gap, not a present artifact without proof.

#### Scenario: Equal exports with different provenance

- **WHEN** R03 and R04 present identical valid run bytes but the verifier finds an untrusted reference treatment in one and a candidate binding mismatch in the other
- **THEN** the composed results are INVALID with distinct reference and candidate diagnoses; the standalone export bytes do not establish either external fact

#### Scenario: Missing or bypassed proof

- **WHEN** required independent proof is absent, a caller asserts verification through arguments, or bytes change after verification
- **THEN** the path fails closed without reporting a trusted pass or comparing substituted bytes

### Requirement: Explicit slot inventory

The manifest MUST contain a nonempty `required` array and a disjoint `diagnostic` array. Each slot SHALL have a unique opaque `id` of 32 lowercase hexadecimal characters, a native selector and a unique tuple: case id and revision, subject slot, metric id, assertion id and predicate digest, trial id, scorer id and version. Ids, tuples and selectors MUST identify slots unambiguously across both arrays. Repeats MUST use distinct predeclared trial ids.

#### Scenario: Invalid inventory

- **WHEN** required slots are empty, an id has 31 characters, uppercase or a non-hex digit, or either array reuses an id or tuple
- **THEN** the manifest is INVALID even if every listed observation passes

#### Scenario: Diagnostics cannot take over a requirement

- **WHEN** a declared score-only diagnostic appears but a required observation is missing from the candidate
- **THEN** the diagnostic contributes to applicable native totals only and the required slot remains missing

#### Scenario: Optional does not mean unrestricted

- **WHEN** an optional diagnostic is absent on one side
- **THEN** its absence alone does not block, but duplicate occurrences on either side are INVALID

### Requirement: Stable native identity

Each selector MUST bind stable native evidence for the case and assertion definitions, directly or through a unique producer id bound to those definitions. The comparator MUST NOT identify a slot by display label alone, array position, output, run id or mutable treatment version. It MUST reject definition drift, ambiguity and unidentifiable repeats rather than fabricate identity.

#### Scenario: Shared metric and reordered rows

- **WHEN** the Nairobi containment check and the initial-capital check both use `accuracy` and their positions change
- **THEN** distinct stable definitions select the original slots regardless of row order or the new answer

#### Scenario: Indistinguishable repetitions

- **WHEN** two repetitions have identical exposed fields and only an array index or repeat count distinguishes them
- **THEN** the comparator returns INVALID rather than assigning trial ids by order

#### Scenario: Same label after a semantic change

- **WHEN** a case revision, subject slot, predicate definition, assertion id, trial id or scorer version changes without a matching reviewed inventory
- **THEN** the observation cannot satisfy the required slot or reuse its approval and the comparison is INVALID

### Requirement: Diagnostic attribution is not acceptance

The comparator SHALL attribute a definition or scorer mismatch to a reviewed id only when trusted stable evidence independently identifies the intended case, subject, property and declared trial uniquely. Such attribution MUST NOT grant coverage, permit a performance comparison or reuse an approval. An unknown trial MUST NOT be assigned to a missing slot by elimination. Ambiguous evidence MUST NOT produce a guessed identity.

#### Scenario: T04 substitutes an undeclared trial

- **WHEN** the manifest requires `t1` and `t2` and the candidate instead contains `t1` and `t3`
- **THEN** report unexpected `t3` with null public slot and missing `t2` at its reviewed id, not a scorer mismatch at `t2`

#### Scenario: T05 changes only the scorer version

- **WHEN** trusted evidence still uniquely identifies the declared `t2` observation but its scorer version changes from 1 to 2
- **THEN** report a scorer mismatch at the reviewed `t2` id, not an unexpected trial and a missing trial, and do not use the score

#### Scenario: Shared labels without a trusted anchor

- **WHEN** two candidate observations share a label but neither retains the trusted fields needed to distinguish the declared properties
- **THEN** report ambiguous mapping without assigning either observation by position, verdict or similarity


### Requirement: Independent exact coverage

The comparator SHALL match each export independently against the whole manifest. Each required slot MUST have exactly one observation on each side and each observation MUST map to exactly one declared slot. Unknown extras, duplicates and ambiguous matches are INVALID. Missing required candidate evidence is INCOMPLETE; missing reference evidence is INVALID. The comparator MUST NOT intersect exports, zip rows, select a duplicate or impute a zero.

#### Scenario: Equal counts hide a replacement

- **WHEN** the candidate contains trial A twice, even byte for byte, and omits trial B
- **THEN** the result is INVALID with both a duplicate at A and a missing observation at B, without a score comparison for A

#### Scenario: Both exports omit a required assertion

- **WHEN** both reports omit a slot that the independent manifest still requires
- **THEN** the result identifies both missing observations and rejects the reference, even if all native totals reconcile

#### Scenario: Unregistered extra

- **WHEN** a candidate adds a passing observation outside both arrays
- **THEN** the comparator reports an unexpected observation and returns INVALID without exposing its native label

### Requirement: Complete and exclusive rules

The policy MUST give each required id exactly one rule and no other id a rule. Each rule MUST state id, hard or noncritical class, native predicate, unit, inclusive score range, direction, hard bound and allowed absolute loss. The bound MUST be a minimum for higher-is-better or maximum for lower-is-better. The allowance MUST be a nonnegative whole number of millionths of that unit. Boolean rules MUST use higher-is-better bits 0 and 1, zero allowance and minimum 1 if hard, 0 otherwise.

#### Scenario: Rule coverage mismatch

- **WHEN** a rule is missing, repeated, applies to a diagnostic, references an unknown id or omits the bound for a noncritical predicate
- **THEN** the policy is INVALID

#### Scenario: Inconsistent scale

- **WHEN** a rule reverses the range endpoints, uses a minimum for latency declared lower-is-better, conflicts with its predicate definition or sets a negative or fractional-millionth allowance
- **THEN** the policy is INVALID before scoring

#### Scenario: Incorrect Boolean rule

- **WHEN** a hard Boolean rule permits zero as its minimum, a noncritical one requires minimum 1, or either allows a nonzero loss
- **THEN** the policy is INVALID rather than a way to soften a hard test or change the exception semantics

### Requirement: Explicit exception bindings

Each exception MUST contain exactly one required slot id and one review id. It SHALL apply only to the failed noncritical reference observation under the policy's pinned manifest and reference. The comparator MUST reject duplicate, conflicting, hard, passing, missing or unknown targets and MUST NOT accept patterns, quotas, inferred approvals or check-time overrides.

#### Scenario: Approval is not a failure budget

- **WHEN** a review permits one failure anywhere under a metric instead of naming one eligible slot
- **THEN** the policy is INVALID even if exactly one assertion failed

#### Scenario: Unsupported exception target

- **WHEN** two approvals target the same id or a review names a hard, passing, absent or diagnostic slot
- **THEN** the comparator rejects the policy rather than silently dropping or transferring an approval

### Requirement: Independent proof of each approval

Before applying an exception the consumer MUST verify its review id against a protected, immutable approval record independent of the policy under test. The record SHALL bind that id to exactly one manifest SHA-256, reference SHA-256, reviewed slot id and predicate digest. All four MUST match the actual approved inputs. An id cannot be rebound. Verification MUST work offline without mutable checker state or a lookup service. Policy hashes alone MUST NOT establish review.

#### Scenario: Stale approval after a predicate revision

- **WHEN** both exports now use a revised failed predicate and a correctly rehashed policy copies a review id bound to the original tuple
- **THEN** the result is INVALID with a stale approval on the control and an unapproved failure on the reference, even if the slot id, score and display label are unchanged

#### Scenario: No independent proof

- **WHEN** a review id has no trusted record, its record is unavailable or the policy is its only evidence
- **THEN** the proposed check fails closed as INVALID for unverified approval, not a proven stale binding, and the failed reference slot remains unapproved
- **AND** without evidence of this verification the experiment records actual enforcement as unknown for either approach

#### Scenario: Fresh review on the same revised bytes

- **WHEN** the same revised manifest, reference and candidate receive a new review id independently bound to the revised tuple, the noncritical failure is unchanged and all other requirements hold
- **THEN** the check passes with only that slot outstanding, without changing the exported scores or reassigning the old id

### Requirement: Score and verdict are distinct evidence

The comparator SHALL require both a valid score and a native Boolean verdict for each scored required observation. It MUST check documented predicate consistency, not execute producer predicates or infer a missing verdict. It MUST reject mixed error and genuine scored states, nonfinite or out-of-range scores and contradictory evidence. A profile-defined error placeholder MUST NOT count as a scored state. An accounted error still leaves required evidence incomplete.

#### Scenario: Required score without verdict

- **WHEN** the candidate has a score of 1 but no native verdict for a required metric, as in the Brevity shape
- **THEN** the result is INCOMPLETE for missing verdict, not an inferred pass; the same gap invalidates a reference

#### Scenario: Out-of-range and malformed scores

- **WHEN** a score is nonfinite, is not a number, or is just outside the declared range before rounding
- **THEN** the comparator returns INVALID rather than clamping it or reporting a performance loss

#### Scenario: Contradictory error row

- **WHEN** a row asserts both a genuine scored result and a scoring error outside the profile's placeholder rules
- **THEN** the comparator returns INVALID even if the summaries include the error

### Requirement: Promptfoo component reconciliation

The Promptfoo profile SHALL match `gradingResult.componentResults` to declared assertions and check `pass`, `score` and positive weights, with omitted weight equal to 1. It MUST recompute each named weighted sum, component count and weight total, case scores, pass and failure counts and test errors. It MUST check corresponding supplied case, prompt and run summaries under the pinned counting and rounding rules, including present diagnostics.

#### Scenario: Shared label with unequal weights

- **WHEN** `fixtures/promptfoo/run-weighted.json` contributes a failed unit-weight check and passing weight-3 check to Kenya's `accuracy`
- **THEN** the case accuracy is 3/4, distinct from the case score 4/5 with format, and the prompt accuracy is 15/16 from eight components, not 15/8

#### Scenario: Only one supplied total changes

- **WHEN** `namedScoreWeights` for that prompt changes from 16 to 15 while the eight components stay fixed
- **THEN** the comparator returns INVALID and identifies the weight total, distinct from a corrupt `namedScores` sum or `namedScoresCount` count

#### Scenario: Zero is not omission

- **WHEN** `fixtures/promptfoo/direction/run-cost.json` supplies raw `weight: 0` but the named weight is 1 per case and 4 in the prompt
- **THEN** the proposed positive-weight profile rejects the unsupported rule, not the weight as missing or the supplied total as proven corrupt
- **AND** admitting such a shape would require separate evidence for the raw weight, effective named weight and contribution to the case grade

#### Scenario: Failure explanation versus provider error

- **WHEN** a failed component has a grade and an explanation but Peru in `fixtures/promptfoo/run-error-one.json` has null `gradingResult` and a provider error
- **THEN** the former is scored and the latter leaves the affected required observations unscored, regardless of placeholder `score: 0` and `success: false`

### Requirement: DeepEval row reconciliation

The single-turn DeepEval profile SHALL match `testCases` entries and their `metricsData` by case and scorer definition. It MUST check present `success` against the declared raw threshold and direction. It MUST reconcile each `metricsScores` score multiset, passes, failures and errors, and supplied case totals under the pinned rules. Multiplicity matters; array order does not.

#### Scenario: Lower is better

- **WHEN** a metric declares at most 110 ms and the raw score is 90 ms
- **THEN** a native success is consistent and a native scored failure is contradictory, regardless of the metric label

#### Scenario: Summary corruption without a row change

- **WHEN** one `metricsScores` score changes without a change to `metricsData`, even if the number of entries stays fixed
- **THEN** the comparator returns INVALID and identifies a score-multiset discrepancy, distinct from a changed pass, failure, error or case count

#### Scenario: Error does not become a failure bit

- **WHEN** `fixtures/deepeval/run-error-one.json` has three scored observations and Peru has an error, `success: false` and no score for each affected metric
- **THEN** three scores and one error can reconcile for each metric but the required candidate observations remain unscored and INCOMPLETE

#### Scenario: Score-only diagnostic

- **WHEN** the profile accounts for four Brevity scores with no verdicts as zero summary scores and four errors, and the metric is diagnostic only
- **THEN** the comparator reconciles that convention without counting four passes or using those rows to satisfy requirements

### Requirement: Known summary semantics only

The comparator MUST reconcile every supplied summary covered by the supported shape, using the profile's published inclusion, counting and rounding rules rather than trend rounding. It SHALL reject missing mandatory structure, unsupported conventions and unexplained discrepancies. It MUST NOT invent an absent optional summary or treat a matching aggregate as proof of inventory coverage.

#### Scenario: Optional and required are different

- **WHEN** a supported shape omits an optional total but supplies consistent mandatory fields
- **THEN** the comparator does not manufacture a contradiction; omitting a mandatory summary field instead invalidates the structure

#### Scenario: Consistent counts do not prove identity

- **WHEN** a replacement row preserves every supplied count and mean but has no permitted selector
- **THEN** the comparator still rejects the unexpected row and reports any independently established missing slot
