# Comparison Specification

## Purpose

Compare a recorded set of aggregate metrics with one locally read run. A guarded metric is a key the baseline names. Findings describe changes or checks that could not run. Notes add context without changing the verdict. [Reporting](../reporting/spec.md) defines the text and exit codes. Vector IDs below refer to `fixtures/vectors.json`.

### Evidence by requirement

- **Bind the run to the baseline tool before comparing** — Evidence: `src/compare.mjs` (`compare`), `src/command.mjs` (`examine`, `findingsReplaced`), `test/compare.test.mjs`, `test/compare-records.test.mjs`.
- **Select case identities before hashing** — Evidence: `src/read-run.mjs` (`readPromptfoo`, `readDeepeval`), `test/read-run-promptfoo.test.mjs`, `test/read-run-deepeval.test.mjs`, `test/read-run-deepeval-edges.test.mjs`.
- **Compute a deterministic short digest** — Evidence: `src/digest.mjs` (`canonicalJson`, `caseDigest`), `test/digest.test.mjs`, `S15-promptfoo-key-order-code-unit`, `S15-promptfoo-case-order-code-unit`, `S15-promptfoo-pair-order-code-unit`, `S15-promptfoo-nested-value`.
- **Report case drift without gating metrics** — Evidence: `src/compare.mjs` (`compareFindings`), `test/compare.test.mjs`, `test/compare-records.test.mjs`.
- **Match exact keys and distinguish missing from refused (rule 1)**; **Classify each unreadable or absent guarded key** — Evidence: `src/compare.mjs` (`findingsForMetric`, `compareNotes`), `src/read-run.mjs`, `src/direction.mjs`, `test/compare.test.mjs`, `test/read-run-weights.test.mjs`, `test/compare-notes.test.mjs`.
- **Quantize the operands separately**; **Keep comparison operands within the exact integer range**; **Round means after aggregation** — Evidence: `src/quantise.mjs` (`quantise`, `roundToMillionths`, `isQuantisable`), `src/read-run.mjs`, `test/quantise.test.mjs`, `test/value-range.test.mjs`, `test/read-run-weights.test.mjs`.
- **Flag only drops beyond the held tolerance (rule 2)** — Evidence: `src/compare.mjs` (`findingsForMetric`), `test/compare.test.mjs`, `test/quantise.test.mjs`, `test/command-record-tolerance.test.mjs`.
- **Group readable run-only metrics (rule 3)** — Evidence: `src/compare.mjs` (`compareNotes`), `test/compare-notes.test.mjs`, `test/compare.test.mjs`.
- **Compare sample counts independently (rule 4)** — Evidence: `src/compare.mjs` (`findingsForMetric`, `riseNotes`), `test/compare.test.mjs`, `test/compare-records.test.mjs`.
- **Keep a stable order and retain independent context**; **Order the five kinds of notes**; **Use the same aggregate rules for checks and replacements** — Evidence: `src/compare.mjs` (`compare`, `compareFindings`, `compareNotes`), `src/unreadable.mjs` (`compareText`, `byKey`), `test/compare-notes.test.mjs`, `test/compare-records.test.mjs`, `test/text-equivalence.test.mjs`.

## Requirements

### Requirement: Bind the run to the baseline tool before comparing

`compare` SHALL compare only a run whose `tool` equals `baseline.source.tool`. On mismatch it SHALL return exactly one `bad-run` finding with cause `other-tool`, the run filename and both tool/shape pairs, and no notes. This is a tool check, not a second file-shape validator. Neither version, filename, recorded date nor case digest binds a same-tool run to a baseline.

#### Scenario: The other reader accepts the file

- **WHEN** a `deepeval` baseline of shape `deepeval-test-run` meets a `promptfoo` run of shape `promptfoo-results-3`, or the reverse
- **THEN** `bad-run` replaces all case, metric, error and version results, even if some key strings coincide (`S8-other-tool-strict`, `S8-other-tool-reversed-strict`).

#### Scenario: A different case set comes from the same tool

- **WHEN** a four-case promptfoo baseline meets a three-case run with fewer samples for both keys
- **THEN** the comparison continues after `cases-changed` and reports both `sample-count` findings (`S4-promptfoo-three-cases-strict`).

### Requirement: Select case identities before hashing

The digest input SHALL be a multiset of case identities independent of metrics. For promptfoo, take `testCase.vars` from the first row for each distinct numeric `testIdx`, defaulting absent variables to `{}`. The index selects a row but is not part of the identity. For DeepEval, take one object with `input` and `expectedOutput` per `testCases` entry, using `null` for an absent or null expected output. Count all selected identities, including duplicates.

#### Scenario: Repeated rows and repeated values have different meanings

- **WHEN** multiple promptfoo rows carry the same index
- **THEN** only the first supplies variables, even if a later row disagrees; `S15-promptfoo-repeated-test-index` has one case with digest `c49827a28217` despite four samples per metric.
- **AND** identical variables at two distinct indices contribute twice. Reordering conflicting rows for one index can change which variables win.

#### Scenario: The expected output is missing, null or empty

- **WHEN** only the representation of a DeepEval expected output differs among `S15-deepeval-expected-output-absent`, `S15-deepeval-expected-output-null` and `S15-deepeval-expected-output-empty`
- **THEN** the first two yield `777601310405`; the empty string yields `a571bc6bd065`.

### Requirement: Compute a deterministic short digest

`caseDigest` SHALL serialize each selected identity with `canonicalJson`. Recursively sort object member names by JavaScript UTF-16 code units before quoting them. Preserve array order. Use JavaScript `JSON.stringify` spellings for member names and scalar values, with no extra whitespace between tokens. Sort the resulting strings by UTF-16 code units, keep duplicates, join with one literal U+0001 between strings and hash the UTF-8 bytes with SHA-256. Keep the first 12 lowercase hex digits.

#### Scenario: Order changes inside and outside an identity

- **WHEN** object members or the already selected cases change order without changing values
- **THEN** their serialized multiset stays the same; an array inside one identity keeps its element order instead of sorting it.
- **AND** U+0001 inside a string is JSON-escaped, not a second inter-case delimiter.

#### Scenario: Numeric spelling and the empty list

- **WHEN** an identity contains the parsed numbers `1.0` and `-0`
- **THEN** their canonical spellings are `1` and `0` (`S15-promptfoo-number-one-point-zero`, `S15-promptfoo-number-negative-zero`).
- **AND** an empty list hashes the empty byte string, yielding `e3b0c44298fc`.

### Requirement: Report case drift without gating metrics

For a bound run, comparison SHALL emit one `cases-changed` finding first if and only if the two digest strings differ. It carries both `{count, digest}` pairs. It is advisory, not a fifth metric rule. The 48-bit digest can collide, identifies no individual change and does not independently hash grades, actual outputs, prompts or metric definitions. A match does not establish that the suites or individual outcomes are identical.

#### Scenario: One case replaces another without changing the count

- **WHEN** both sides have four cases but the digest changes from `e6c6ecf167ab` to `8090f0ab85ad`
- **THEN** `cases-changed` appears even with unchanged metrics (`S5-promptfoo-case-swapped-strict`).

#### Scenario: Only the stored count differs

- **WHEN** the digest strings match but the baseline count differs from the run count
- **THEN** the count alone produces no case finding; the metric sample counts still matter separately.

### Requirement: Match exact keys and distinguish missing from refused (rule 1)

Comparison SHALL match the complete raw key, not its printed spelling. A promptfoo key includes the provider and metric joined by ` :: `; a DeepEval key is the metric name. Matching does not trim, fold case, normalize Unicode or infer renames. A whole-file refusal is a `bad-run`, not a set of missing keys. A readable run with no readable metrics still goes through rule 1.

#### Scenario: A guarded metric disappears or gets renamed

- **WHEN** the baseline guards `agent :: format` at 1 over four samples and the run omits it
- **THEN** `missing-metric` names that key and the old value and count (`S1-promptfoo-format-removed-strict`). A readable replacement under a different key is separately eligible for rule 3.

### Requirement: Classify each unreadable or absent guarded key

For each guarded key without a readable run metric, comparison SHALL emit exactly one of these findings and skip score and sample comparisons for that key:

- `unreadable-metric` if the run reader refused that key, carrying its reason. Do not repeat it as a refusal note.
- `missing-metric` otherwise, carrying the baseline value in millionths and its sample count. Do not substitute a zero score or zero samples.

#### Scenario: A metric contributes no samples

- **WHEN** a valid run omits a guarded metric from both the readable and refused sets, for example a promptfoo score with zero sample count or a DeepEval empty score list
- **THEN** it is missing, not unreadable; any reader-reported sample error still gets a separate `run-error` note.

#### Scenario: A particular value cannot be interpreted

- **WHEN** the reader refuses a guarded key because its weight total is invalid or the evidence contradicts higher-is-better scoring
- **THEN** only `unreadable-metric` describes that key's comparison, and other readable keys still compare (`S9-deepeval-lower-is-better-named-strict`).

### Requirement: Quantize the operands separately

Comparison SHALL use signed integer millionths for values, drops and tolerances, not for sample counts. For a number `x`, define `q(x)` as JavaScript `Math.round(x * 1000000)` with either signed zero represented as `0`. Multiplication uses binary64 before rounding; exact halfway products round toward positive infinity. Apply this to each baseline value, run value and stored tolerance independently, not to a raw difference.

#### Scenario: Exact and apparent ties

- **WHEN** the means are `0.0000005`, `-0.0000005`, `-0.9140625` and `117/128`
- **THEN** their scaled values are `1`, `0`, `-914062` and `914063` respectively.
- **AND** `0.0001245` scales to `124` but `0.0001265` to `127`; decimal text alone does not decide a tie (`S14-deepeval-decimal-ties-show`, `S14-promptfoo-tie-117-of-128-show`).

### Requirement: Keep comparison operands within the exact integer range

A baseline can hold more than six decimal places. The magnitude limit SHALL be 4,000,000,000 inclusive for accepted baseline values and rounded run means; tolerances run from zero through that limit. Consequently each scaled magnitude fits within 4,000,000,000,000,000 and even opposite endpoints have an exactly representable integer difference.

#### Scenario: An individual score exceeds the mean limit

- **WHEN** DeepEval averages `5000000000` and `3000000000`
- **THEN** the mean `4000000000` fits; a mean of `4000000001` or an overflowing sum instead prevents comparison of that run (`S16-deepeval-show-value-4000000000`, `S16-deepeval-run-value-4000000001-strict`).
- **AND** an out-of-range baseline value produces `bad-baseline`, not `below-baseline` (`S16-baseline-value-4000000001-strict`).

### Requirement: Round means after aggregation

Readers SHALL return a mean rounded to `q(mean) / 1000000`. They do not round each contribution first. Promptfoo uses the supplied sum and the applicable weight total or sample count. DeepEval adds scores from zero in listed order before dividing.

#### Scenario: Division and accumulation do not redefine samples

- **WHEN** promptfoo supplies sum `1`, weight total `0.5` and four samples
- **THEN** the score is `2` over four samples, not `0.25` or a score clamped to `1`.
- **AND** for DeepEval the order of floating-point additions can affect the reported mean; sorting case identities does not sort the scores (`S14-deepeval-sum-order-show`).

### Requirement: Flag only drops beyond the held tolerance (rule 2)

For each readable guarded key, comparison SHALL emit `below-baseline` exactly when `drop = q(baseline.value) - q(run.value)` is strictly greater than `q(baseline.tolerance)`. Include the drop, both values and sample counts, and the baseline tolerance. This is an absolute allowance for a higher-is-better score, not a percentage, a symmetric distance or a test of statistical significance. Check uses the stored tolerance; a record-time tolerance does not override a held one during comparison.

#### Scenario: Equality and one unit either side

- **WHEN** the baseline is `0.92` with tolerance `0.02`
- **THEN** `0.900001`, `0.9` and `0.95` do not trigger rule 2. At `0.9` the integer drop and allowance both equal `20000`, despite binary floating-point subtraction of the raw values.
- **AND** `0.899999` gives drop `20001`, so the report shows `0.020001` against `0.02` (`S2b-promptfoo-0.9-strict`, `S2b-promptfoo-0.899999-strict`).

#### Scenario: Negative values and small raw differences

- **WHEN** the baseline is `-1.5` with tolerance `0.1`
- **THEN** `-1.6` is within tolerance but `-1.600001` is not.
- **AND** at zero tolerance `0.5` versus `0.4999999` produces no finding because both scale to `500000`; two values less than a millionth apart can still round to different integers.

### Requirement: Group readable run-only metrics (rule 3)

Comparison SHALL put all readable keys absent from the baseline into one sorted `metrics-only-in-run` note, omitting the note for an empty set. Neither their values nor their counts establish a regression. For a refused key absent from the baseline, emit a separate `refused-metric` note with its key and reason instead of including it in the group.

#### Scenario: Two additions and no losses

- **WHEN** a DeepEval run adds readable `Pattern Match` and `Exact Match` to otherwise unchanged metrics
- **THEN** one note lists `Exact Match` then `Pattern Match`; there are no findings (`S3-deepeval-metrics-added-strict`).

#### Scenario: The baseline does not guard a refused key

- **WHEN** the same refused `Failure rate` from the rule 1 example is outside the baseline
- **THEN** it yields `refused-metric`, not `unreadable-metric` or a readable addition (`S9-deepeval-lower-is-better-not-named-strict`).

### Requirement: Compare sample counts independently (rule 4)

For each readable guarded key, comparison SHALL emit `sample-count` for fewer samples, a `more-samples` note for more, and neither for equality. Both records carry the key and both sample counts. Compare counts directly, independent of case count, score, weight total, tolerance and sample errors. A change in one direction does not cancel a score change in the other.

#### Scenario: A worse score and a smaller sample

- **WHEN** `Accuracy` falls from 1 over four samples to `0.666667` over three with zero tolerance
- **THEN** `below-baseline` precedes `sample-count` for that same key (`S4-deepeval-fewer-samples-and-a-drop-strict`). An improved score with only three samples would still trigger `sample-count`.

#### Scenario: The run doubles its samples

- **WHEN** each of two unchanged scores goes from four samples to eight
- **THEN** each gets its own `more-samples` note and neither is a finding (`S4-promptfoo-more-samples-strict`). A drop beyond tolerance would still trigger rule 2.

### Requirement: Keep a stable order and retain independent context

`compare` SHALL return ordered `findings` and `notes` without changing the inputs. After any case finding, visit guarded keys in ascending JavaScript UTF-16 code-unit order, not locale, numeric, file or finding-ID order. For each key, a rule 1 finding ends that key's comparison; otherwise rule 2 precedes rule 4.

#### Scenario: Keys contain numbers

- **WHEN** the baseline lists `metric 2` before `metric 10` and both are missing from the run
- **THEN** the `missing-metric` finding for `metric 10` comes first because the code unit for `1` precedes that for `2`.

### Requirement: Order the five kinds of notes

Notes SHALL follow this order:

1. The single `metrics-only-in-run` group, with all keys retained internally.
2. `more-samples` by key.
3. One `run-error` per reader error, preserving the supplied text and order.
4. `refused-metric` by key for refusals outside the baseline.
5. One `tool-version-changed` with the tool and both version strings, only when both are non-null and differ exactly.

#### Scenario: Errors coexist with findings

- **WHEN** one promptfoo provider error reduces two guarded sample counts
- **THEN** two `sample-count` findings precede the provider's one error note (`S4-promptfoo-provider-error-strict`). DeepEval errors reported for two separate metrics yield two notes (`S4-deepeval-metric-error-strict`).
- **AND** an error alone is not a finding and does not remove a missing or refused key from consideration.

#### Scenario: Only the tool version changes

- **WHEN** both versions are known and differ but digests and all guarded metrics match
- **THEN** `tool-version-changed` is a note, not a source mismatch; no version note appears for equal strings or if either version is `null`. An empty version string is not `null`.

### Requirement: Use the same aggregate rules for checks and replacements

The comparison SHALL use the same rules for a check and for findings shown after a replacement. Equal aggregate values and counts can conceal offsetting changes in individual outcomes. The comparison neither pairs individual samples nor infers why a score changed.

#### Scenario: Individual scores change but the aggregate does not

- **WHEN** two DeepEval scores of `1` and `0` become `0` and `1` for the same guarded key, with unchanged cases and a separate change to another metric that prompts replacement
- **THEN** both comparisons see `0.5` over two samples on both sides for the first key. Neither reports a drop or sample loss for that key.
