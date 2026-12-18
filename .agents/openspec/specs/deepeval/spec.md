# DeepEval Specification

## Purpose

Read a full, single-turn DeepEval JSON run as metric means, sample counts, error notes and a case summary. The 1.x reader uses aggregate score arrays for arithmetic and per-case verdicts for direction. It does not match each score to a case, identify which case regressed or infer the installed DeepEval version.

Paths below start at the repository root. Named fixtures illustrate particular exports. Other scenarios describe inputs to the reader, not guarantees about every DeepEval release or custom metric.

### Evidence by requirement

- **Select the full run by content** — Evidence: `src/unreadable.mjs` (`parseJson`, `findRepeatedKey`), `src/read-run.mjs` (`detectTool`, `describeTopLevel`, `readDeepeval`), `test/read-run.test.mjs`, `docs/baseline.md` (Producing a run file), `fixtures/vectors.json` (`S8-both-shapes-strict`, `S8-deepeval-wrapper-strict`, `S9-deepeval-sqlite-like-strict`, `S16-deepeval-run-duplicate-key`).
- **Validate the single-turn case list** — Evidence: `src/read-run.mjs` (`readDeepeval`), `src/direction.mjs` (`isVerdict`), `test/read-run-deepeval.test.mjs`, `test/read-run-deepeval-edges.test.mjs`.
- **Validate aggregate rows independently of verdicts** — Evidence: `src/read-run.mjs` (`readDeepeval`, `countAt`, `numberAt`), `src/unreadable.mjs` (`byKey`), `test/read-run-deepeval.test.mjs`, `test/read-run-deepeval-edges.test.mjs`.
- **Average the stored scores in their original order** — Evidence: `src/read-run.mjs` (`readDeepeval`), `test/read-run-deepeval.test.mjs`, `test/read-run-deepeval-edges.test.mjs`, `fixtures/vectors.json` (`S14-deepeval-sum-order-show`, `S13-deepeval-record-no-cases`).
- **Round only the final mean and reject unusable values** — Evidence: `src/quantise.mjs` (`roundToMillionths`, `isQuantisable`), `test/value-range.test.mjs`, `fixtures/vectors.json` (`S14-deepeval-decimal-ties-show`).
- **Keep errors, empty aggregates and metric refusals distinct** — Evidence: `src/read-run.mjs` (`readDeepeval`), `src/command.mjs` (`refusalReason`, `recordRun`), `src/render.mjs` (`renderShow`), `src/compare.mjs` (`findingsForMetric`, `compareNotes`), `fixtures/vectors.json` (`S4-deepeval-metric-error-strict`, `S9-deepeval-score-only-record`).
- **Collect complete verdicts by exact metric name** — Same sources as **Reject a contradiction to higher-is-better scoring**.
- **Reject a contradiction to higher-is-better scoring** — Evidence: `src/direction.mjs` (`isVerdict`, `deepevalDirectionRefusal`), `src/read-run.mjs` (`findContradictions`), `test/read-run-direction-deepeval.test.mjs`, `test/direction.test.mjs`, `fixtures/deepeval/run-inverted.json`.
- **Require positive direction evidence for four historically reversed names** — Evidence: `src/direction.mjs` (`REVERSED_IN_DEEPEVAL_4_2_0`, `showsHigherIsBetter`, `metricsShownHigherIsBetter`, `deepevalDirectionRefusal`), `test/read-run-direction-deepeval.test.mjs`, `test/direction.test.mjs`, `fixtures/suites/deepeval/direction.py`. The versioned examples below are `Bias` exports under `fixtures/deepeval/direction/`; the tests also substitute other names.
- **Apply the ordinary direction rule to other names** — Same sources as **Require positive direction evidence for four historically reversed names**.
- **Count every case and digest only its input and expected output** — Evidence: `src/read-run.mjs` (`readDeepeval`), `src/digest.mjs` (`canonicalJson`, `caseDigest`), `test/digest.test.mjs`, `test/read-run-deepeval-edges.test.mjs`, `fixtures/vectors.json` (`S15-deepeval-expected-output-absent`, `S15-deepeval-expected-output-null`, `S15-deepeval-expected-output-empty`).
- **Hash the canonical input and expectation pairs** — Same sources as **Count every case and digest only its input and expected output**.
- **Preserve the distinction between a refused key and an unreadable run** — Evidence: `src/command.mjs` (`runShow`, `refusalReason`, `recordRun`, `examine`), `src/compare.mjs` (`findingsForMetric`, `compareNotes`), `fixtures/vectors.json` (`S9-deepeval-lower-is-better-show`, `S9-deepeval-lower-is-better-record`, `S9-deepeval-lower-is-better-not-named-strict`, `S9-deepeval-lower-is-better-named-strict`).

## Requirements

### Requirement: Select the full run by content

`readRun` SHALL require a JSON object with both `testCases` and `metricsScores` arrays at the top level. It MUST reject repeated decoded property names within one object and the simultaneous Promptfoo signature of an object `results` with numeric `version`. The run reports tool `deepeval`, shape `deepeval-test-run` and `toolVersion` equal to null. No filename, release label or version field selects a scoring rule.

#### Scenario: A wrapper contains an otherwise valid run

- **WHEN** the file has an object `testRunData` but neither supported top-level signature, as with a wrapped `.latest_test_run.json`
- **THEN** the reader refuses the wrapper and points to a full run such as `.latest_run_full.json` or `test_run_*.json` instead of unwrapping it
- **AND** an extra `testRunData` property does not displace a valid top-level run.

#### Scenario: Wrong storage format or missing array

- **WHEN** the input is a SQLite file or another non-JSON payload
- **THEN** the reader reports `not JSON`, without treating the input as a database
- **AND** valid JSON with only `testCases` and no other tool or wrapper signature fails shape detection rather than defaulting `metricsScores` to an empty array.

#### Scenario: Conflicting signatures or repeated keys

- **WHEN** both tool signatures match, or an object repeats a property even through a JSON escape
- **THEN** the reader refuses the file rather than choosing a tool by filename or keeping the last property value.

### Requirement: Validate the single-turn case list

`conversationalTestCases` MUST be absent or an empty array. Every `testCases` entry MUST be an object with a string `input`. `expectedOutput` may be absent, null or a string. If present, `metricsData` MUST be an array. Invalid required structure rejects the run; field diagnostics for array elements use zero-based positions. The reader SHALL treat the elements of `metricsData` as optional direction evidence, not as required case fields.

#### Scenario: Mixed or malformed conversational data

- **WHEN** `conversationalTestCases` contains one conversation, even alongside valid single-turn cases, or its value is null
- **THEN** the reader refuses the entire run instead of reporting a single-turn subset.

#### Scenario: Missing verdicts versus a malformed container

- **WHEN** an otherwise valid case omits `metricsData` or supplies an array with incomplete entries
- **THEN** the reader keeps the case and skips entries that do not form verdicts
- **AND** `testCases[0].metricsData` equal to null, a non-string `input`, or an object-valued `expectedOutput` invalidates the run.

### Requirement: Validate aggregate rows independently of verdicts

Each `metricsScores` entry MUST be an object with a unique string `metric`, an array `scores` of finite numbers and a nonnegative integer `errors`. The reader SHALL use the exact string as the output key, preserving spelling, case and whitespace. It MUST validate the rows even when the score list is empty or the metric would fail a direction check. Accepted and refused lists each sort by key in UTF-16 code-unit order.

#### Scenario: Duplicate names cannot be pooled

- **WHEN** two rows both name `Accuracy`, even if one has no scores
- **THEN** the reader refuses the run; `Accuracy` and `accuracy` instead denote distinct keys.

#### Scenario: Invalid data cannot hide behind a refusal

- **WHEN** a score is null, a numeric string or nonfinite, or `errors` is missing, negative, fractional or a string
- **THEN** the reader refuses the file rather than dropping a sample or treating the problem as a per-key direction refusal.

### Requirement: Average the stored scores in their original order

For an accepted, nonempty row, the reader SHALL add `scores` from left to right starting at zero and divide by `scores.length`. That length is `samples`. It MUST NOT weight, reorder or filter scores by verdict, recompute them from `testCases`, or use `passes`, `fails`, `testPassed`, `testFailed`, case success or the number of cases as the denominator. It does not reconcile the score list with the per-case data.

#### Scenario: A failed sample still contributes

- **WHEN** `fixtures/deepeval/run-worse.json` contains `Accuracy` scores `[1, 1, 1, 0]`
- **THEN** `Accuracy` is `(1 + 1 + 1 + 0) / 4 = 0.75` with four samples and `Format` is `1` with four samples
- **AND** changing only the reported pass and fail totals does not change either mean.

#### Scenario: Sample counts need not match case counts

- **WHEN** `fixtures/deepeval/planted/run-sum-order.json` supplies 32 scores per metric over four cases
- **THEN** the reader returns `Accuracy` of `0.757812` and `Format` of `0.760937`, each with 32 samples
- **AND** even `fixtures/deepeval/planted/run-no-cases.json` can yield four samples per metric from its aggregates, though `record` rejects zero cases.

### Requirement: Round only the final mean and reject unusable values

The reader SHALL apply JavaScript `Math.round(value * 1000000)` to the mean, normalize negative zero and divide by `1000000`. Ties in the scaled binary number round toward positive infinity. A nonfinite result or a rounded absolute value greater than `4000000000` MUST invalidate the run, not just the metric. This bound does not apply to individual finite scores.

#### Scenario: Positive and negative ties differ

- **WHEN** single-score means are `0.0000005` and `-0.0000005`
- **THEN** the reader returns `0.000001` and `0` respectively
- **AND** `0.0001245` becomes `0.000124` because its scaled binary value falls just below the tie.

#### Scenario: Large individual values versus an overflowing sum

- **WHEN** an accepted metric has scores `[5000000000, 3000000000]`
- **THEN** the reader accepts the mean `4000000000`, without clamping it to `[0, 1]`
- **AND** `[1e308, 1e308]` instead overflows the sum and invalidates the run.

### Requirement: Keep errors, empty aggregates and metric refusals distinct

For each positive `errors` count the reader SHALL report a note for that metric, even if the metric is empty or refused. It MUST NOT subtract errors from the score count, insert zeroes or infer aggregate errors from case flags. A row with no scores contributes neither an accepted metric nor a refusal, regardless of its name or direction evidence.

#### Scenario: One case fails to produce two scores

- **WHEN** `fixtures/deepeval/run-error-one.json` reports one error each for `Accuracy` and `Format`, with three scores of `1` remaining in each row
- **THEN** `show` reports two notes and two means of `3 / 3 = 1` over the same four cases; `record` refuses the run
- **AND** against the good baseline, `check --strict` exits `1` for two sample-count findings, not for the notes themselves.

#### Scenario: Case scores cannot fill an empty aggregate

- **WHEN** `fixtures/deepeval/run-score-only.json` includes per-case `Brevity` scores but the aggregate has `scores: []` and `errors: 4`
- **THEN** the reader reports the errors, omits `Brevity` and keeps `Accuracy` and `Format`; the errors still prevent recording
- **AND** a baseline expecting `Brevity` sees `missing-metric`, not `unreadable-metric`.

#### Scenario: No usable samples

- **WHEN** a run has cases and only empty score lists with zero errors
- **THEN** `show` gives advice about missing valid samples and `record` refuses to create an empty baseline.

### Requirement: Collect complete verdicts by exact metric name

The reader SHALL examine `testCases[].metricsData[]` objects with string `name`, numeric `score` and `threshold`, and boolean `success`. It groups these verdicts by exact name, without pairing them to aggregate scores. A verdict alone cannot create a metric.

#### Scenario: A verdict has no aggregate

- **WHEN** a case reports `{"name":"Accuracy","score":1,"threshold":0.5,"success":true}` but no `metricsScores` row names `Accuracy`
- **THEN** the reader does not emit an `Accuracy` metric or count the verdict as a score sample.

### Requirement: Reject a contradiction to higher-is-better scoring

For any nonempty aggregate, one matching verdict with `success` different from `score >= threshold` MUST refuse that metric. This check uses unrounded numbers, takes precedence over supporting evidence and reports the contradiction count and first example in file order.

#### Scenario: A passing score below threshold

- **WHEN** the four `Failure rate` verdicts in `run-inverted.json` pass with score `0` at threshold `0.5`
- **THEN** the reader refuses that key for four contradictions instead of accepting its zero mean or inverting it to `1`.

#### Scenario: A failing score at or above threshold

- **WHEN** a matching verdict fails with score `0.5` at threshold `0.5` or with score `0.6` at that threshold
- **THEN** either verdict contradicts the inclusive comparison, even if every other verdict supports higher scores
- **AND** a passing tie does not contradict it, but may still be insufficient evidence for a protected name.

#### Scenario: Missing or unrelated evidence

- **WHEN** a case entry lacks boolean `success`, lacks a numeric threshold, or names a different metric
- **THEN** that entry cannot contradict or support the aggregate in question; the reader does not infer a verdict from the aggregate pass count.

### Requirement: Require positive direction evidence for four historically reversed names

For exactly `Bias`, `Hallucination`, `Misuse` and `Toxicity`, the reader SHALL require at least one matching verdict that passes above threshold, fails below threshold, or passes at `score == threshold == 1` with `strictMode` equal to boolean true. Without a contradiction or such evidence it refuses that key as direction unknown.

#### Scenario: The same pass counts straddle a scoring reversal

- **WHEN** `bias-4.1.10-mixed.json` reports `[0, 0, 0, 1]` with three passes followed by a failure at threshold `0.5`
- **THEN** all four verdicts contradict higher-is-better and the reader refuses `Bias`
- **AND** `bias-4.2.0-mixed.json` reports `[1, 1, 1, 0]` with the same pass pattern and threshold, so the reader accepts `3 / 4 = 0.75`.

#### Scenario: Passing ties alone do not normally establish direction

- **WHEN** all `Bias` verdicts pass at threshold `0` with score `0` in `bias-4.1.10-clean-threshold-0.json`, or at threshold `1` with score `1` in `bias-4.2.0-clean-threshold-1.json` without strict mode
- **THEN** the reader refuses `Bias` as direction unknown; evidence for `Accuracy` cannot resolve it
- **AND** replacing one of four non-strict ones with a failing `0.5` below threshold `1` and updating its aggregate score supplies evidence and yields `3.5 / 4 = 0.875`.

#### Scenario: Strict producer verdicts break only the tie at one

- **WHEN** `bias-4.2.0-clean-strict.json` reports passing strict ties at `1`
- **THEN** the reader accepts `Bias` at `1`, while the passing strict ties at `0` in `bias-4.1.10-clean-strict.json` leave direction unknown
- **AND** the producer's `strictMode` is independent of the comparison command's `--strict`; that flag cannot change the reader's decision.

#### Scenario: A comparison tolerance cannot resolve direction

- **WHEN** a protected metric has only ordinary passing ties and the user supplies `--tolerance` on `record`
- **THEN** the reader still refuses the key. The allowance applies to later comparisons, not to the producer's per-sample `threshold`
- **AND** the direction guidance suggests a run with DeepEval 4.2.0 or later, strict mode off and the default threshold. The new file still needs evidence in its verdicts.

#### Scenario: A renamed metric loses the special guard

- **WHEN** the aggregate and verdicts use `bias` instead of `Bias`, with only passing ties at zero
- **THEN** the reader accepts `0` under the ordinary rule; there is no alias lookup, and a real contradiction would still refuse it.

### Requirement: Apply the ordinary direction rule to other names

Only the four exact names above require positive direction evidence. For all other names it assumes higher-is-better unless a verdict contradicts it. The reader MUST NOT select direction by version or automatically invert older scores.

#### Scenario: A custom metric has no verdicts

- **WHEN** a valid `Answer Relevancy` row has scores `[0, 1]` and no case supplies a matching verdict
- **THEN** the reader accepts `(0 + 1) / 2 = 0.5` with two samples without requiring evidence of a particular DeepEval release.

### Requirement: Count every case and digest only its input and expected output

The reader SHALL count every `testCases` row, including duplicates. Its identity text is canonical JSON for the pair of fields `input` and `expectedOutput`, with missing expected output normalized to null. `actualOutput`, case names, success, score placement and other metadata MUST NOT affect this digest.

#### Scenario: Missing, null and empty expectations

- **WHEN** the expected-output vectors differ only by omission, null or the empty string
- **THEN** omission and null both give `777601310405`; the empty string gives `a571bc6bd065`.

#### Scenario: Changed answer versus changed case set

- **WHEN** `fixtures/deepeval/run-worse.json` answers Mombasa instead of Nairobi for Kenya
- **THEN** it keeps the four cases and digest `c8663ee8bc8a` of `fixtures/deepeval/run-good.json`
- **AND** `fixtures/deepeval/run-swap.json` still has four cases but digest `6189a6f3c54e`. A digest difference gives an advisory `cases-changed` finding, not a per-case verdict.

### Requirement: Hash the canonical input and expectation pairs

The reader SHALL use the following digest algorithm. `canonicalJson` sorts object keys by UTF-16 code unit and uses JSON scalar encoding without extra whitespace. `caseDigest` sorts the canonical texts by UTF-16 code unit, retains repetitions, joins them with U+0001 and takes the first 12 lowercase hexadecimal digits of SHA-256 over the UTF-8 text. This short summary cannot uniquely identify individual cases.

#### Scenario: Reordering duplicates preserves multiplicity

- **WHEN** two cases have input `A` and one has input `B`, all without an expected output
- **THEN** every row order gives the same sorted list: `{"expectedOutput":null,"input":"A"}` twice, followed by `{"expectedOutput":null,"input":"B"}` once.

### Requirement: Preserve the distinction between a refused key and an unreadable run

A direction refusal SHALL leave other metrics available. `show` reports refused keys; `record` can save the accepted subset when there are cases, no errors and all other recording checks pass. `check` MUST distinguish a refused baseline key from a refused key outside the baseline. The 1.x controls do not override direction, add aliases or change which scores the reader uses.

#### Scenario: A refused key is the only issue

- **WHEN** `check --strict` compares `fixtures/deepeval/run-inverted.json` with a same-tool baseline that names `Failure rate`
- **THEN** the refusal produces `unreadable-metric` and exit `3` when no higher-priority finding applies
- **AND** when that key is outside the baseline and everything else matches, the refusal is a note and the exit is `0`.

#### Scenario: The file itself is unreadable

- **WHEN** a malformed full run fails schema validation
- **THEN** `show` and `record` exit `3` rather than reporting a partial run; with a valid baseline `check` reports `bad-run` and exits `0` by default or `3` with `--strict`.
