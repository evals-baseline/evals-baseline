## MODIFIED Requirements

### Requirement: Recognize one unambiguous JSON export

The reader SHALL accept only full `promptfoo@0.125.1` JSON exports with `metadata.promptfooVersion` equal to the string `0.125.1`, numeric `results.version` equal to 3, arrays `results.prompts` and `results.results`, and an object `results.stats`. It MUST verify the exact bytes, profile and treatment independently on each side and MUST NOT execute assertions, providers, expressions or file references.

#### Scenario: Recognized producer and schema

- **WHEN** `fixtures/promptfoo/run-good.json` has the reviewed profile and matching collection proof
- **THEN** the reader uses its eight components, not a baseline, run id or config-derived inventory

#### Scenario: Format version differs from producer version

- **WHEN** a version 3 export has missing or non-object `metadata`, an absent, null, non-string or different `promptfooVersion`, or a conflicting protected profile
- **THEN** the result is INVALID even if all metric names and scores match
- **AND** a filename, embedded claim, compatible-looking version or producer exit cannot supply the independent receipt

#### Scenario: Unsupported version or competing shape

- **WHEN** `results.version` is 4 or `"3"`, or the root also has DeepEval `testCases` and `metricsScores` arrays
- **THEN** the reader rejects unsupported versions and ambiguous formats without choosing a reader by filename

#### Scenario: Aggregate-only format

- **WHEN** only prompt totals remain without case evidence
- **THEN** the reader rejects the unsupported shape without inventing missing observations or reconstructing them from totals

#### Scenario: Duplicate property in an unused object

- **WHEN** one object contains both `score` and `\u0073core`, even in unused metadata
- **THEN** the check is INVALID before any last-value selection; separate objects may each have a `score`

#### Scenario: Hostile document

- **WHEN** either file is not one complete UTF-8 JSON object or contains trailing data
- **THEN** the check is INVALID without echoing untrusted text

#### Scenario: Native resource limits

- **WHEN** either local regular file exceeds 8,388,608 bytes, nesting depth 32, 100,000 JSON values, 64 bytes in a numeric token or absolute exponent 64 before expansion
- **THEN** the check is INVALID with `limit`; equality alone does not exceed any limit

### Requirement: Validate prompt containers and provider identities

Each prompt MUST be an object with a unique nonempty string `provider` and an object `metrics`. Each result row MUST have a provider object with a nonempty string `id`, optional string `label`, finite numeric `testIdx` and object `testCase` with object `vars` and assertion array `assert`. The reader SHALL associate the row with exactly one prompt by provider label when supplied, otherwise by provider id. An index MUST NOT supply case, assertion or trial identity.

#### Scenario: Two providers share a metric name

- **WHEN** rows in `fixtures/promptfoo/run-two-providers.json` share a provider implementation and prompt id but have labels `agent` and `agent-b`
- **THEN** the reader checks four accuracy observations per provider separately, with four passing for `agent` and three for `agent-b`
- **AND** each observed subject must be declared; the reader does not pool scores or use the prompt id as provider identity

#### Scenario: Two prompts share a provider

- **WHEN** `fixtures/promptfoo/run-two-prompts.json` repeats a provider across prompts
- **THEN** the reader rejects the ambiguous profile even for disjoint metric names rather than combining prompts or picking one by position

#### Scenario: Optional weights are present but malformed

- **WHEN** `results.prompts[0].metrics.namedScoreWeights` is null or an array
- **THEN** the reader rejects the whole file even if no component contributes a positive count
- **AND** omitting an assertion's weight means 1, not permission to ignore a malformed or contradictory summary map

#### Scenario: Broken row or prompt

- **WHEN** a prompt, its metrics, a row, its provider or its variables is null or an array instead of an object, an index is a string, or a row has no matching prompt
- **THEN** the check is INVALID without skipping the malformed entry or defaulting its identity

#### Scenario: Conflicting identity copies

- **WHEN** supplied variables differ from `testCase.vars`, such as Peru versus Kenya, or a supplied prompt reference contradicts the provider association
- **THEN** the check is INVALID and the row cannot supply a trusted score

## ADDED Requirements

### Requirement: Distinguish unscored assertions from measured failures

The reader SHALL distinguish provider errors, scorer errors and judged failures without matching reason text. A provider-only outage with `gradingResult: null` has no scorer placeholder. For each affected required or diagnostic slot listed in that side's protected `receipt.errors`, the check MUST report `invalid` instead of `unscored` at that id on that side, return INVALID/2 and retain independent sibling findings.

#### Scenario: Provider outage without a scorer claim

- **WHEN** a row has provider error evidence, `failureReason: 2`, `success: false`, a zero placeholder, `gradingResult: null` and no scored components
- **THEN** the reader produces an unscored observation per affected declared assertion and counts one test error, no failed test or assertion and no named score, count, weight or grade contribution
- **AND** with no corresponding scorer claim, each required gap yields `unscored` (candidate INCOMPLETE/3, reference INVALID/2); diagnostic gaps alone allow PASS/0 on either side

#### Scenario: Scorer claims on a diagnostic provider outage

- **WHEN** only the affected side's `receipt.errors` changes from empty to claiming Peru's diagnostic capital check or both diagnostic checks during that same provider outage
- **THEN** the result changes from PASS/0 to INVALID/2 with one `invalid` finding per claimed id on `candidate` or `reference` as applicable
- **AND** an unclaimed diagnostic sibling still produces no finding

#### Scenario: Scorer claim on a required provider outage

- **WHEN** both Peru checks are required and only the affected side's `receipt.errors` changes from empty to claiming the capital check during that same provider outage
- **THEN** the two `unscored` findings become `invalid` for capital and `unscored` for format on that side
- **AND** the candidate outcome changes from INCOMPLETE/3 to INVALID/2; the reference remains INVALID/2 with the changed diagnosis

#### Scenario: A provider error leaves perfect means on fewer samples

- **WHEN** `fixtures/promptfoo/run-error-one.json` has three passing cases and a provider error on Peru
- **THEN** the six judged checks pass but both Peru checks are unscored; perfect totals on fewer samples do not make the candidate complete

#### Scenario: Provider error and independent loss

- **WHEN** the Peru row from `fixtures/promptfoo/run-error-one.json` occurs alongside the Kenya failure from `run-worse.json`
- **THEN** both Peru checks are `unscored`, the other six are judged, and the test totals are two passes, one failure and one error
- **AND** the candidate is INCOMPLETE but the measured Kenya loss remains reportable; the same Peru gap invalidates a reference

#### Scenario: Normal failed assertion

- **WHEN** a graded Kenya row has `failureReason: 1`, a failure explanation and a `false` capital verdict with score 0
- **THEN** the reader counts a judged failure, not a missing measurement or provider error

#### Scenario: Throw disguised as a failed zero

- **WHEN** the protected receipt's `errors` identifies a scorer throw on a uniquely bound `false`/0 component
- **THEN** the reader accounts for that placeholder as emitted in the native failure totals but the check treats only that slot as `unscored`
- **AND** its scored sibling remains usable; without throw evidence an ordinary failed zero remains a measurement

#### Scenario: Explicit component error

- **WHEN** a component reports an explicit scoring error without a score or verdict
- **THEN** it is unscored, not a failed zero, and contributes neither a score nor a judged assertion

#### Scenario: Mixed evidence

- **WHEN** a genuine score accompanies a component scoring error such as `metadata.scoringError`, a receipt marks a genuine passing score as a throw, or a provider error also supplies grades
- **THEN** the check is INVALID and cannot infer a regression from the contradictory evidence

### Requirement: Check the raw score and verdict against each protected predicate

The check SHALL require a finite JSON number in the reviewed range and a native Boolean `pass` for each required observation except separately classified gaps. A Boolean predicate MUST have exactly 0/false or 1/true. A numeric predicate MUST agree with the raw score, its inclusive minimum or maximum and any native declaration of that raw predicate.

#### Scenario: A drop equals the tolerance

- **WHEN** a required numeric score drops by exactly its protected trend allowance but fails its raw predicate for the first time
- **THEN** the trend passes but the new failure remains; case thresholds, producer tolerances, aggregate grades, assertion type heuristics and rounded trends cannot override the predicate

#### Scenario: Only producer metadata changes

- **WHEN** the candidate reports a different producer version but identical labels, variables and scores
- **THEN** the version mismatch is INVALID, not a performance regression or an advisory note

#### Scenario: Thresholded bit is not the raw quantity

- **WHEN** a budget assertion reports a bit against a cost threshold of 0.003
- **THEN** the bit is checked as a bit, not interpreted as a raw cost or used to grade another assertion

#### Scenario: Contradictory verdict

- **WHEN** a required bit has score 1 and `pass: false` even with corresponding failure totals
- **THEN** the check reports `invalid-verdict` at that slot, not a measured loss

#### Scenario: Invalid values

- **WHEN** a scored component supplies `"1"`, null, a nonfinite or out-of-range score, a fractional bit, or a non-Boolean verdict such as `0`
- **THEN** the check is INVALID without coercion, clamping, rounding or imputing a verdict

### Requirement: Bind each native component to one reviewed assertion

For a graded row the reader SHALL check `gradingResult.componentResults` against `testCase.assert` as unordered declarations with multiplicity. Each component MUST carry its complete `assertion` object, including nonempty `type` and `metric` strings. The selector SHALL be `{provider:{id,label},vars,assertion}` using null for an omitted label and the complete `testCase.vars`. `assertion.metric` MUST equal the slot metric.

#### Scenario: Nested selector values

- **WHEN** nested variables or assertion values use different object member orders or equivalent decimal spellings
- **THEN** structural matching compares exact decimal values, decoded strings and own keys independently of member order, but preserves array order within values

#### Scenario: Unnamed assertions and partial refusals

- **WHEN** `fixtures/promptfoo/run-unnamed.json` omits assertion metrics, or a run mixes supported properties with unnamed, nested or custom aggregation the reader cannot reconcile
- **THEN** the check rejects the unsupported profile instead of silently retaining only the interpretable properties

#### Scenario: Same label, different properties

- **WHEN** two components named `accuracy` test `contains` and `regex`, and the case and component arrays are reordered
- **THEN** the reader matches the complete declarations independently, even if their pass bits trade places and the mean stays constant

#### Scenario: Declaration and results disagree

- **WHEN** a component does not match its test declaration, an assertion is silently dropped from its declared row, or an unsupported assertion set replaces flat components
- **THEN** the check is INVALID rather than treating the remaining grades as complete

#### Scenario: A duplicate has an independent score or verdict fault

- **WHEN** an otherwise valid candidate row declares one Boolean `accuracy` assertion and one required `format` assertion, but replaces the format result with a second accuracy result
- **AND** one accuracy result has score 1 and `pass: true`, while the other reports score 2 with `pass: true` or, in a separate case, score 0 with `pass: true`. The native summaries agree with the supplied numbers and verdicts.
- **THEN** either component order yields the same exact INVALID/2 result: `duplicate` and `invalid` on the accuracy id, plus `invalid-score` for score 2 or `invalid-verdict` for score 0 with `pass: true`, and `missing` on the format id
- **AND** neither duplicate supplies a comparison score.

#### Scenario: Removed discriminators

- **WHEN** both same-name components lose their `assertion` objects
- **THEN** the check reports `ambiguous` for both affected reviewed ids and assigns neither grade by order, value or elimination

#### Scenario: Hostile or similar names

- **WHEN** a metric or variable contains `__proto__`, `constructor`, whitespace, ` :: `, a newline or workflow-command text
- **THEN** matching uses literal data without inherited properties, concatenated keys, trimming, execution or raw diagnostic output

### Requirement: Check coverage and provenance independently on both sides

The check SHALL require one occurrence per required slot and at most one per declared diagnostic on each side. Repeated trials MUST carry an explicit `testCase.vars.trial` matching the protected trial; a singleton may be predeclared without it. Output, test index, treatment and row order MUST NOT distinguish trials. Each protected id MUST bind the case revision, predicate digest, scorer id and version in the independent receipt.

#### Scenario: Different trial or extra property

- **WHEN** `t3` replaces reviewed `t2`, or a provider adds undeclared components
- **THEN** the check reports `unexpected` with null slot and separately reports any missing required ids, without assigning unknown observations to gaps

#### Scenario: Repeated evidence

- **WHEN** two `t1` results replace `t1` and `t2` with consistent native totals
- **THEN** the check reports both `duplicate` at `t1` and `missing` at `t2` and never selects one duplicate

#### Scenario: Both exports omit format

- **WHEN** neither side declares or emits four required format checks
- **THEN** the check reports the missing ids on each side and rejects the reference; a candidate-only omission is INCOMPLETE

#### Scenario: Definition or proof drift

- **WHEN** a uniquely anchored `contains` changes to `icontains` or its predicate digest changes while the label and score stay fixed
- **THEN** the check reports `definition-mismatch` at the reviewed id
- **AND** it distinguishes a changed case revision (`revision-mismatch`), changed scorer id or version (`scorer-mismatch`) and absent slot proof (`provenance`)
- **AND** only independent evidence of the case, subject, property and trial may locate drift at a reviewed id; a mismatch cannot supply coverage, a performance comparison or a transferred approval

### Requirement: Reconcile weighted case and prompt grades from components

An omitted assertion weight SHALL mean 1. Each supplied weight MUST be a finite positive number. For scored components with score `s` and weight `w`, the reader MUST compute `sum(w*s)/sum(w)` per case and independently within each name. It MUST reconcile all applicable case and prompt summaries independently from observations, including diagnostics and observed multiplicity, never synthesizing zero samples or using summaries as comparison scores.

#### Scenario: Case grade and per-name summaries

- **WHEN** a row reports a grade and named summaries
- **THEN** the reader checks `gradingResult.score` and row `score` against the case mean and both case `namedScores` maps against the per-name means
- **AND** it checks case `namedScoreWeights` against the corresponding weight sums and any supplied case counts against component counts

#### Scenario: Prompt summaries include every contributing component

- **WHEN** a prompt contains multiple graded cases
- **THEN** `metrics.score` must equal the sum of case grades and each name's `namedScores` must equal the sum of weighted component scores
- **AND** `namedScoresCount` counts components and `namedScoreWeights` sums weights; all maps must match the supported key set exactly

#### Scenario: Native arithmetic boundary

- **WHEN** producer arithmetic differs from recomputation
- **THEN** only recomputed native grades, weighted totals and weight sums may differ by at most `16 × Number.EPSILON × max(1, |actual|, |expected|)`
- **AND** direct comparisons, original operands, predicates and nonnegative integer counts remain exact; malformed, nonfinite or unexplained values and undefined denominators are invalid

#### Scenario: Reordering rows preserves prompt grade and named score

- **WHEN** 41 otherwise valid rows each have one unit-weight numeric observation with the same metric: one scores `1` and forty score `1e-16`
- **THEN** with the row scoring `1` first or last, declaring `1.000000000000004` for the prompt grade and named score sum yields PASS/0. Declaring `1` for both yields INVALID/2 with only `prompt-grade` and `prompt-sum`.
- **AND** each set of declared summaries yields the same exact result in both orders, under the same `16 × Number.EPSILON` scaled slack.

#### Scenario: Reordering rows preserves named score and weight sums

- **WHEN** 41 otherwise valid rows each have one numeric observation scoring `1` with the same metric: one has weight `1` and forty have weight `1e-16`
- **THEN** with the unit-weight row first or last, declaring `1.000000000000004` for the prompt named score and weight sums yields PASS/0. Declaring `1` for both yields INVALID/2 with only `prompt-sum` and `prompt-weight`.
- **AND** each set of declared summaries yields the same exact result in both orders, with the prompt grade and observation count both fixed at `41` and the arithmetic slack unchanged.

#### Scenario: Unequal weights under a shared name

- **WHEN** `fixtures/promptfoo/run-weighted.json` gives Kenya a failed unit capital check, a passing weight-3 initial check and a passing unit format check
- **THEN** Kenya's accuracy is 3/4 and grade 4/5; prompt accuracy sum/count/weight is 15/8/16 and the sum of case grades is 3.8
- **AND** the named mean would be 15/16, not 15/8; neither can replace the failed capital observation

#### Scenario: Valid producer representation outside the profile

- **WHEN** `fixtures/promptfoo/direction/run-cost.json` gives raw cost weight 0 with sum 0.008, count 4 and named weight 4
- **THEN** the check rejects the unsupported zero-weight representation on either side, without calling it corrupt arithmetic, defaulting to 1 or discarding the property

#### Scenario: Invalid weight or counter

- **WHEN** a supplied weight is negative, null or a string, or a count is negative, fractional even within arithmetic slack, null or a string
- **THEN** the check is INVALID without applying the omitted-weight default or rounding the count

#### Scenario: Independent summary faults

- **WHEN** the weighted prompt changes accuracy count from 8 to 7 and weight from 16 to 15 with unchanged component results
- **THEN** the check reports both `prompt-count` and `prompt-weight`, not a score regression; an independently supported outstanding failure remains visible
- **AND** wrong named sums and grades have distinct `prompt-sum` and `prompt-grade` findings; case discrepancies use `case-sum`, `case-count`, `case-weight` and `case-grade`

### Requirement: Reconcile native verdicts and test totals

The reader SHALL check each graded row's `gradingResult.pass`, `success` and `failureReason` against judged components. A passing test has all judged assertions passing and reason 0; an assertion failure has reason 1. It MUST reconcile `assertPassCount`, `assertFailCount`, `testPassCount`, `testFailCount` and `testErrorCount` per prompt and independently check `results.stats.successes`, `failures` and `errors` across prompts. All counts MUST be exact nonnegative integers.

#### Scenario: Controlled score-only component

- **WHEN** four declared score-only diagnostics accompany the eight judged passing components and their totals reflect that convention
- **THEN** four tests and eight assertions pass; numeric components without `pass` contribute to applicable scores, counts and weights but neither assertion verdict counter and cannot satisfy required slots
- **AND** a required score-only component yields `missing-verdict` instead, INCOMPLETE on the candidate and INVALID on the reference; this controlled shape is not proof of native producer support

#### Scenario: Conflicting totals coexist with gaps

- **WHEN** the one-error prompt changes `testErrorCount` to 0 without changing Peru's error row
- **THEN** the result is INVALID with `prompt-tests-errors` and both Peru `unscored` findings, not two regressions

#### Scenario: Independent verdict and counter checks

- **WHEN** a supplied case verdict, prompt assertion pass or failure count, prompt test pass or failure count, or run success, failure or error count disagrees with the observations
- **THEN** the reader identifies each affected field as `case-verdict`, `prompt-assertions-passed`, `prompt-assertions-failed`, `prompt-tests-passed`, `prompt-tests-failed`, `run-passed`, `run-failed` or `run-errors` respectively, without attributing a summary discrepancy to a guessed slot

## REMOVED Requirements

### Requirement: Keep provider errors separate from scores and refusals

**Reason**: A provider note and per-key refusals cannot identify which required observations went unscored.
**Migration**: Account for native test errors and classify each affected assertion separately from scorer errors and measured failures.

### Requirement: Keep producer settings and comparison controls separate

**Reason**: The aggregate tolerance and strict exit switch no longer define the comparison.
**Migration**: Verify the producer profile and compare native evidence under explicit protected per-slot rules.

### Requirement: Select metric keys from sample counts

**Reason**: A summary cannot declare the required inventory.
**Migration**: Declare required and diagnostic assertion slots in the protected manifest.

### Requirement: Divide the reported sum by the applicable denominator

**Reason**: A per-name mean hides individual outcomes.
**Migration**: Reconcile sums, counts and weights against the components and compare each required trial.

### Requirement: Use named totals rather than other score summaries

**Reason**: Trusting one summary ignores contradictory evidence.
**Migration**: Check all applicable case, prompt and run summaries independently.

### Requirement: Collect assertion types by metric name across the run

**Reason**: A name can cover different properties and providers.
**Migration**: Match full native assertion definitions and protected scorer bindings per slot.

### Requirement: Refuse directions that cannot be treated as higher scores being better

**Reason**: Direction is not a property of the display name or assertion type alone.
**Migration**: Review the raw predicate, range, unit, direction and bound for each required property.

### Requirement: Round accepted means once and bound the result

**Reason**: The former aggregate ceiling and rounded means do not define valid raw observations.
**Migration**: Enforce raw per-slot ranges and bounds, rounding only operands for the trend test.

### Requirement: Count distinct test indices and digest their first variables

**Reason**: An index can repeat or move and a first row can hide a conflicting occurrence.
**Migration**: Match every occurrence using the reviewed provider, variables, assertion and trial.

### Requirement: Hash the canonical variable objects

**Reason**: A short digest of variables alone cannot establish identity or provenance.
**Migration**: Compare full selectors and verify the protected exact-byte and per-slot evidence.
