## MODIFIED Requirements

### Requirement: Select the full run by content

The reader SHALL accept only the unwrapped single-turn full run under the protected `deepeval@4.3.3` profile. The root MUST be an object with `testCases` and `metricsScores` arrays and case counters `testPassed` and `testFailed`. The check MUST verify the exact bytes, profile and treatment independently on each side. It MUST NOT execute a metric or load another artifact named by the export.

#### Scenario: Real full run

- **WHEN** the protected collection record binds `fixtures/deepeval/run-good.json` to DeepEval 4.3.3
- **THEN** the reader uses its root case rows and eight metric observations, not any nested `testRunData` or a stored average

#### Scenario: Version not established

- **WHEN** the collection proof is absent, names another version such as 4.1.10 or 4.2.0, or disagrees with the reviewed profile
- **THEN** the result is INVALID even if the same metrics appear and all verdicts pass
- **AND** the export need not contain a producer version; a filename, generator pin, metric name, embedded claim or producer exit cannot prove one

#### Scenario: A wrapper contains an otherwise valid run

- **WHEN** a wrapped `.latest_test_run.json` has only `testRunData` rather than the full run at the root
- **THEN** the reader rejects the wrapper rather than unwrapping a cache
- **AND** an extra `testRunData` property does not displace a valid top-level run

#### Scenario: Wrong storage format or missing array

- **WHEN** the input contains SQLite bytes or another non-JSON payload, or the root lacks `testCases` or `metricsScores`
- **THEN** the reader rejects the file without opening a database or defaulting the missing array to empty

#### Scenario: Conflicting signatures or repeated keys

- **WHEN** the full run also has a Promptfoo `results` object with numeric `version`, or one object repeats decoded keys such as `name` and `\u006eame` even in unused metadata
- **THEN** the reader rejects the file rather than choosing a reader by filename or keeping a last value

#### Scenario: Aggregate-only format

- **WHEN** only aggregate evidence remains
- **THEN** the reader rejects the unsupported shape without inferring missing ids from unreadable evidence

#### Scenario: Malformed or hostile document

- **WHEN** a file contains malformed UTF-8 or trailing JSON
- **THEN** the result is INVALID and no untrusted text is echoed

#### Scenario: Native resource limits

- **WHEN** either local regular file exceeds 8,388,608 bytes, nesting depth 32, 100,000 JSON values, 64 bytes in a numeric token or absolute exponent 64 before expansion
- **THEN** the result is INVALID with `limit`; equality alone does not exceed any limit

### Requirement: Validate the single-turn case list

`conversationalTestCases` MUST be absent or an empty array. Each `testCases` entry MUST be an object with string `input`, absent, null or string `expectedOutput`, Boolean `success` and an array `metricsData`. Each metric entry MUST be an object with a nonempty string `name`, Boolean `strictMode` and the score, verdict, threshold or error fields for its supported state. The reader SHALL check every entry without substituting summaries.

#### Scenario: Optional expectation

- **WHEN** one run omits `expectedOutput` and the other supplies null
- **THEN** both selectors use null; an explicitly empty string is a different expectation

#### Scenario: Mixed or malformed conversational data

- **WHEN** `conversationalTestCases` is null, an object or a nonempty array, even alongside valid single-turn cases
- **THEN** the reader rejects the run rather than keeping only the single-turn subset

#### Scenario: Missing verdicts versus a malformed container

- **WHEN** a case has an identifiable numeric score without a verdict in its `metricsData` array
- **THEN** the reader retains the score-only observation for separate accounting
- **AND** missing or null `metricsData`, a non-string `input` or object-valued `expectedOutput` invalidates the run

#### Scenario: Malformed case or metric

- **WHEN** a case or metric is null or an array, an input or non-null expectation is not a string, `metricsData` is not an array, or a required Boolean is a string or number
- **THEN** the result is INVALID even if the aggregate rows look valid

### Requirement: Validate aggregate rows independently of verdicts

Each `metricsScores` entry MUST be an object with a unique nonempty string `metric`, an array `scores` of finite JSON numbers and exact nonnegative integer `passes`, `fails` and `errors`. The reader SHALL require one summary for every observed metric name and no unexplained groups. It MUST validate even groups with empty score arrays, retaining literal spelling, case, whitespace and decoded own keys without coercion or inherited-property lookups.

#### Scenario: Similar and hostile names

- **WHEN** names differ in case or whitespace, contain ` :: `, newlines or workflow-command text, or equal `constructor` or `__proto__`
- **THEN** the reader compares exact strings as data without merging groups, interpreting commands or disclosing the labels

#### Scenario: Duplicate names cannot be pooled

- **WHEN** two summary rows name `Accuracy`, even if one has no scores
- **THEN** the reader rejects the run; `Accuracy` and `accuracy` instead denote distinct groups

#### Scenario: Invalid data cannot hide behind a refusal

- **WHEN** a group is absent or extra, has a non-array `scores`, contains null, `"1"` or a nonfinite score, or reports a negative, fractional, missing or string count
- **THEN** the result is INVALID even if every case passed or the group's score array is empty

## ADDED Requirements

### Requirement: Classify metric errors and score-only observations per slot

The reader SHALL distinguish measured failures, unscored metric errors and numeric scores without verdicts. A genuine score plus an explicit scoring error, or a success claim on an error, MUST be INVALID. A required gap is INCOMPLETE on the candidate and INVALID on the reference. A declared diagnostic is optional, contributes to applicable native totals when present and cannot cover a required gap.

#### Scenario: One case fails to produce two scores

- **WHEN** both Peru metrics in `fixtures/deepeval/run-error-one.json` have an `error`, `success: false` and no score
- **THEN** both are `unscored`, each metric has three judged scores, three passes, zero failures and one error, and the run has three passing cases and one failure
- **AND** the same errors in a reference cannot produce candidate gains

#### Scenario: One scorer fails to run

- **WHEN** only Peru's capital metric reports an error without a score and its format metric returns a passing score
- **THEN** only the capital slot is unscored, format remains judged and the case fails

#### Scenario: Mixed score and error

- **WHEN** a controlled row carries an explicit scorer error and a numeric score, even 0 with a false verdict
- **THEN** the check is INVALID at that slot without reporting a measured loss; a native throw that discarded the score is a different state

#### Scenario: No usable samples

- **WHEN** cases provide no metric observations and the only summaries have empty score lists with zero errors
- **THEN** the reader rejects unsupported aggregate-only evidence instead of treating an empty set as a pass

#### Scenario: Case scores cannot fill an empty aggregate

- **WHEN** `fixtures/deepeval/run-score-only.json` supplies four `Brevity` scores of 1 without `success` or `threshold` and the four diagnostics are declared
- **THEN** their native summary has `scores: []`, zero passes, zero failures and four errors while all four cases pass
- **AND** a number without `success` is missing a verdict, not automatically a pass, failure or thrown scorer; the eight judged required checks remain eight
- **AND** undeclared Brevity rows would be `unexpected` and cannot replace a missing required capital check

#### Scenario: Missing required verdict

- **WHEN** the reviewed reference has four judged Brevity checks but the candidate has only the uniquely bound score-only observations
- **THEN** the check reports `missing-verdict` on all four ids, not threshold-derived passes; the same gaps on both sides invalidate the reference

### Requirement: Identify a property by its case, metric definition and protected proof

The native selector SHALL be `{input,expectedOutput,metric:{name,threshold,strictMode}}` from the case and its `metricsData` entry. The metric name MUST match the slot metric exactly. A judged metric MUST carry a finite numeric threshold. The reader MUST compare decoded strings and decimal values exactly, not use `actualOutput`, case order, metric position, run id, treatment, name alone or verdict as identity.

#### Scenario: Score-only row omits the threshold

- **WHEN** a score-only metric omits its threshold
- **THEN** its selector uses null and may match a reviewed numeric threshold only for missing-verdict accounting if the remaining case, metric, strict mode and independent scorer evidence identify exactly one property
- **AND** the check cannot infer a score, threshold or verdict from that match

#### Scenario: Different properties share a label

- **WHEN** two Kenya `Accuracy` properties have thresholds 0.5 and 0.75 and distinct protected scorer definitions
- **THEN** reordered rows still map to their own ids; exchanging `(0,1)` for `(1,0)` exposes a gain and a newly failed check even though the group mean stays 0.5

#### Scenario: Erased discriminators

- **WHEN** two same-name observations lose their distinguishing thresholds and scorer bindings
- **THEN** both reviewed properties are `ambiguous` and neither receives a score by position, verdict or elimination

#### Scenario: Definition drift

- **WHEN** a uniquely anchored capital check changes its threshold from 0.5 to 0.75, its strict mode or its protected predicate digest without changing its score or label
- **THEN** the check reports `definition-mismatch` at that id and does not use its score or transfer an approval

#### Scenario: Changed expectation

- **WHEN** the input stays the same but the expected output changes
- **THEN** the prior case selector no longer matches, regardless of the actual output or aggregate scores

### Requirement: Enforce reviewed trial coverage and scorer identity

The check SHALL match each side to the complete protected inventory. Each required slot MUST occur exactly once; each diagnostic may occur at most once. Repeated trials MUST have distinct predeclared inputs with a literal suffix such as ` [trial=t2]` matching the bound trial. A singleton may be predeclared without a suffix. Independent per-id receipts MUST bind case revision, predicate digest, scorer id and version.

#### Scenario: Unknown trial replaces a reviewed trial

- **WHEN** the candidate supplies Kenya `t1` and `t3` instead of `t1` and `t2`
- **THEN** the check reports `unexpected` with null slot and `missing` at `t2`, without assigning `t3` to the gap

#### Scenario: One trial appears twice

- **WHEN** two passing `t1` rows replace `t1` and `t2` with otherwise consistent totals
- **THEN** the check reports `duplicate` at `t1` and `missing` at `t2` without choosing a duplicate or averaging the trials

#### Scenario: Both exports shrink

- **WHEN** both omit the same four required format checks
- **THEN** the missing ids are reported independently on both sides and the reference is INVALID; a candidate-only omission is INCOMPLETE

#### Scenario: Case or scorer changes behind the same label

- **WHEN** an independently identified slot carries a different case revision, scorer id or scorer version, or lacks the slot proof
- **THEN** the check distinguishes `revision-mismatch`, `scorer-mismatch` and `provenance` respectively and excludes the affected grade
- **AND** only trusted evidence identifying the case, subject, property and trial uniquely may locate a mismatch at a reviewed id; neither identical bytes across sides nor reconciled totals can substitute for coverage or proof

### Requirement: Check the native verdict against the reviewed raw predicate

Each scored required metric MUST have a finite JSON number within its reviewed range and a Boolean `success`. A Boolean rule MUST require a bit equal to 0 or 1, true exactly at 1, and a threshold greater than 0 and at most 1. A numeric metric's native threshold MUST equal the reviewed predicate threshold and `success` MUST equal the result of the inclusive raw minimum or maximum.

#### Scenario: Ties cannot establish scoring direction

- **WHEN** every observed score equals its threshold, including strict ties at 1
- **THEN** the protected direction still applies; the check never infers direction from a metric name, strict mode, historical version, observed variation or aggregate pass rate
- **AND** the check cannot reverse, clamp or round raw scores to force agreement

#### Scenario: Measured failure

- **WHEN** `fixtures/deepeval/run-worse.json` reports Kenya Accuracy at 0 with threshold 0.5 and `success: false` while Format passes
- **THEN** the check treats the capital metric as a measured failure, not an error or an inferred case-wide failure of both properties

#### Scenario: Lower is better

- **WHEN** `fixtures/deepeval/run-inverted.json` has four successful `Failure rate` scores of zero under the reviewed maximum 0.5
- **THEN** all four are judged passes without score reversal; a zero score is not a native weight

#### Scenario: Contradictory bit or threshold

- **WHEN** a bit with score 1 reports `success: false` with matching failure totals, or a numeric score at its inclusive threshold reports failure
- **THEN** the result is INVALID with `invalid-verdict` at the affected id, not a regression

#### Scenario: Malformed or out-of-range measurement

- **WHEN** a score is `"1"`, null, nonfinite, outside its range by less than a millionth or fractional under a Boolean rule, or a verdict is `"false"`
- **THEN** the check is INVALID without converting, rounding or guessing the evidence

### Requirement: Reconcile metric score multisets, verdicts and cases independently

For each exact name the reader SHALL collect the multiset of scores from all judged, non-error occurrences across cases, including failures and present diagnostics. It MUST compare `metricsScores.scores` by exact decimal value and multiplicity, not order, average or rounded trend. It MUST count true and false judgments as `passes` and `fails`; native errors and score-only observations each add one `errors` entry and no summary score.

#### Scenario: Case totals count cases rather than metric results

- **WHEN** a run includes multiple metrics per case
- **THEN** a case passes when all judged metrics pass and no scorer error occurs; score-only metrics alone do not fail the case
- **AND** the reader checks each case `success` and independently counts passing and failing cases for `testPassed` and `testFailed`, not metrics or supplied totals; there is no separate native sample-count or weight field

#### Scenario: Reordered summary

- **WHEN** Accuracy reports `[0,1,1,1]` for judged scores `[1,1,1,0]` and pass/fail/error counts 3/1/0
- **THEN** the score multiset agrees; replacing a 1 with 0 or dropping a repeated 1 does not agree

#### Scenario: Two independent contradictions

- **WHEN** a four-pass Accuracy summary changes one score to 0 and `passes` from 4 to 3 without changing the native case rows
- **THEN** the result is INVALID with both `metric-scores` and `metric-passed`, not an inferred failure at the first case

#### Scenario: Error counter conflicts with unscored observations

- **WHEN** the one-error run changes only Accuracy `errors` from 1 to 0
- **THEN** the result is INVALID with `metric-errors` and both Peru `unscored` findings, not two regressions

#### Scenario: Disagreeing case and run counts

- **WHEN** a metric failure count, a case verdict, `testPassed` or `testFailed` disagrees with the observations
- **THEN** the reader reports each independent discrepancy as `metric-failed`, `case-verdict`, `run-passed` or `run-failed` respectively, without guessing a slot from a summary position

## REMOVED Requirements

### Requirement: Keep errors, empty aggregates and metric refusals distinct

**Reason**: Aggregate error notes and refused keys do not distinguish a missing required verdict from an optional diagnostic.
**Migration**: Classify each observation separately and reconcile the resulting score list and error counters.

### Requirement: Average the stored scores in their original order

**Reason**: An average cannot reveal which property failed or distinguish a swap.
**Migration**: Compare each required observation and reconcile the exact score multiset separately.

### Requirement: Round only the final mean and reject unusable values

**Reason**: A rounded aggregate and its former ceiling cannot validate a raw measurement.
**Migration**: Check each raw value against its reviewed range and quantize only trend operands.

### Requirement: Collect complete verdicts by exact metric name

**Reason**: A name alone can group different properties, scorers and trials.
**Migration**: Bind each case and full metric selector to one protected slot before comparing verdicts.

### Requirement: Reject a contradiction to higher-is-better scoring

**Reason**: Higher scores are not always better.
**Migration**: Check the native verdict against the reviewed inclusive predicate in its declared direction.

### Requirement: Require positive direction evidence for four historically reversed names

**Reason**: Observed scores cannot prove the semantics or producer version of Bias, Hallucination, Misuse or Toxicity.
**Migration**: Require the pinned profile, independent scorer proof and explicit direction for these metrics too.

### Requirement: Apply the ordinary direction rule to other names

**Reason**: A custom metric can also be lower-is-better.
**Migration**: Declare its raw predicate, range, direction, unit and bound instead of relying on its name.

### Requirement: Count every case and digest only its input and expected output

**Reason**: A count and digest omit trial, property and scorer identity.
**Migration**: Match every occurrence against the protected case, metric and trial inventory.

### Requirement: Hash the canonical input and expectation pairs

**Reason**: A short digest cannot establish full coverage or authenticate a collection.
**Migration**: Compare full selectors and verify exact-byte and per-id receipt bindings.

### Requirement: Preserve the distinction between a refused key and an unreadable run

**Reason**: The aggregate key refusal and partial-report workflow no longer exists.
**Migration**: Reject unsupported files, identify individual gaps and contradictions, and retain independent findings without grading unusable evidence.
