# Promptfoo Specification

## Purpose

Read a Promptfoo results export as provider-qualified metric means and a summary of the cases. The 1.x reader uses the export's named totals, not a replay of the assertions. It cannot identify which assertion or case caused a change.

Paths below start at the repository root. Named fixtures illustrate particular exports; the reader checks the contents, not the filename or producer release. Other scenarios describe inputs to the reader, not promises about what Promptfoo emits.

### Evidence by requirement

- **Recognize one unambiguous JSON export** — Evidence: `src/unreadable.mjs` (`parseJson`, `findRepeatedKey`), `src/read-run.mjs` (`detectTool`, `readPromptfoo`), `test/read-run.test.mjs`, `fixtures/vectors.json` (`S8-both-shapes-strict`, `S8-results-version-4-strict`, `S16-promptfoo-run-duplicate-key`).
- **Validate prompt containers and provider identities** — Evidence: `src/read-run.mjs` (`readPromptfoo`, `numberAt`, `assertUniqueKeys`), `test/read-run-promptfoo.test.mjs`, `test/read-run-key-clash.test.mjs`, `test/read-run-weights.test.mjs`.
- **Select metric keys from sample counts** — Evidence: `src/read-run.mjs` (`countAt`, `readPromptfoo`, `assertUniqueKeys`), `src/unreadable.mjs` (`byKey`), `test/read-run-promptfoo.test.mjs`, `test/read-run-key-clash.test.mjs`, `test/read-run-promptfoo-order-and-infinity.test.mjs`.
- **Divide the reported sum by the applicable denominator** — Evidence: `src/read-run.mjs` (`readPromptfoo`), `test/read-run-weights.test.mjs`, `fixtures/suites/promptfoo/generate.mjs`, `fixtures/promptfoo/run-weighted.json`.
- **Use named totals rather than other score summaries** — Same sources as **Divide the reported sum by the applicable denominator**.
- **Collect assertion types by metric name across the run** — Evidence: `src/direction.mjs` (`collectAssertionLabels`, `labelsOf`, `assertionLabel`, `promptfooDirectionRefusal`), `test/direction.test.mjs`, `test/read-run-direction-promptfoo.test.mjs`.
- **Refuse directions that cannot be treated as higher scores being better** — Evidence: `src/direction.mjs` (`assertionLabel`, `directionOfLabel`, `promptfooDirectionRefusal`), `test/direction.test.mjs`, `test/read-run-direction-promptfoo.test.mjs`, `fixtures/promptfoo/direction/run-cost.json`.
- **Round accepted means once and bound the result** — Evidence: `src/quantise.mjs` (`roundToMillionths`, `isQuantisable`), `test/value-range.test.mjs`, `fixtures/vectors.json` (`S14-promptfoo-tie-117-of-128-show`).
- **Count distinct test indices and digest their first variables** — Evidence: `src/read-run.mjs` (`readPromptfoo`), `src/digest.mjs` (`canonicalJson`, `caseDigest`), `test/digest.test.mjs`, `test/read-run-promptfoo.test.mjs`, `fixtures/vectors.json` (`S15-promptfoo-repeated-test-index`, `S15-promptfoo-nested-value`, `S15-promptfoo-case-order-code-unit`).
- **Hash the canonical variable objects** — Same sources as **Count distinct test indices and digest their first variables**.
- **Keep provider errors separate from scores and refusals** — Evidence: `src/read-run.mjs` (`readPromptfoo`), `src/render.mjs` (`renderShow`), `src/command.mjs` (`refusalReason`, `recordRun`), `src/compare.mjs` (`findingsForMetric`, `compareNotes`), `fixtures/vectors.json` (`S4-promptfoo-provider-error-strict`, `S13-promptfoo-record-errored-sample`, `S13-promptfoo-record-no-named-metric`).
- **Keep producer settings and comparison controls separate** — Evidence: `src/command.mjs` (`recordRun`, `examine`), `src/compare.mjs` (`findingsForMetric`, `compareNotes`), `src/describe.mjs` (`describeNote`), `docs/situations.md`.

## Requirements

### Requirement: Recognize one unambiguous JSON export

`readRun` SHALL parse the entire JSON text, reject repeated decoded keys within an object and select Promptfoo by an object-valued `results` with a numeric `version`. It MUST reject a file that also has top-level `testCases` and `metricsScores` arrays. Only `results.version` equal to `3` is supported. The run reports tool `promptfoo` and shape `promptfoo-results-3`.

#### Scenario: Format version differs from producer version

- **WHEN** a version 3 export has a string `metadata.promptfooVersion`
- **THEN** the reader keeps that string as `toolVersion` without requiring a particular Promptfoo release
- **AND** missing or non-object `metadata`, or a missing or null version inside it, yields an unknown tool version; a non-null non-string version in that object invalidates the file.

#### Scenario: Unsupported version or competing shape

- **WHEN** `results.version` is the number `4` and the DeepEval shape is absent
- **THEN** the reader recognizes Promptfoo but refuses the unsupported format; the string `"3"` alone does not even select Promptfoo
- **AND** if both tool signatures match, the reader refuses the ambiguity before checking the supported version.

#### Scenario: Duplicate property in an unused object

- **WHEN** a JSON object contains both `"name"` and `"\u006eame"`, even in an unused field
- **THEN** the reader refuses the file rather than keeping the last value; separate objects may each have a `name`.

### Requirement: Validate prompt containers and provider identities

The reader SHALL require arrays `results.prompts` and `results.results`. Each prompt MUST be an object with a unique string `provider` and an object `metrics`. The latter MUST contain finite numeric `testErrorCount` and objects `namedScores` and `namedScoresCount`. If present, `namedScoreWeights` MUST be an object. A schema failure invalidates the run, not just the affected prompt. Indexed field diagnostics use zero-based positions.

#### Scenario: Two providers share a metric name

- **WHEN** the reader processes `fixtures/promptfoo/run-two-providers.json`
- **THEN** it reports `agent :: accuracy` as `1` and `agent-b :: accuracy` as `0.75`, each with four samples, over four cases in total
- **AND** it does not pool their scores or use a prompt ID in place of the provider.

#### Scenario: Two prompts share a provider

- **WHEN** the same provider string occurs twice, as in `fixtures/promptfoo/run-two-prompts.json`
- **THEN** the reader refuses the run even if the two prompts would have disjoint metric names.

#### Scenario: Optional weights are present but malformed

- **WHEN** `results.prompts[0].metrics.namedScoreWeights` is null or an array
- **THEN** the reader refuses the file even if no positive count would use a weight; omission is valid.

### Requirement: Select metric keys from sample counts

The reader SHALL visit the own names of `namedScoresCount`, require nonnegative integer counts and consider only positive counts. Each such name MUST have a finite matching sum in `namedScores`. The output key is the exact provider, ` :: ` and the exact metric name, with no trimming, case folding or escaping. The reader MUST reject duplicate output keys across accepted and refused metrics combined. It sorts each list by key in UTF-16 code-unit order.

#### Scenario: Derived score or zero count

- **WHEN** a name occurs only in the sums, or has count `0`
- **THEN** the reader emits neither a metric nor a refusal for that name and does not inspect its individual sum, weight or direction
- **AND** a negative, fractional or string count instead invalidates the file.

#### Scenario: Missing sum and invalid weight

- **WHEN** `accuracy` has a positive count, no matching sum and weight `0`
- **THEN** the missing sum invalidates the file before any per-metric weight refusal.

#### Scenario: Different pairs produce the same key

- **WHEN** provider `agent` has metric `accuracy :: x` and provider `agent :: accuracy` has metric `x`, both with positive counts
- **THEN** the reader refuses the collision on `agent :: accuracy :: x` even if one or both metrics would be refused
- **AND** if the two pairs occur in separate runs, the flattened key alone cannot distinguish them.

### Requirement: Divide the reported sum by the applicable denominator

For each positive count, the reader SHALL divide `namedScores[name]` by the corresponding own `namedScoreWeights[name]` if present, otherwise by `namedScoresCount[name]`. A present weight MUST be finite and strictly positive; otherwise the reader refuses that key before deciding direction. `samples` always records the count, not the denominator or number of cases.

#### Scenario: Two assertions contribute to one metric per case

- **WHEN** `run-weighted.json` gives `accuracy` a sum of `15`, weight total `16` and count `8` over four cases
- **THEN** the value is `15 / 16 = 0.9375` with eight samples, not `15 / 8`, seven passes out of eight, or three passing tests out of four
- **AND** `format` remains `4 / 4 = 1` with four samples.

#### Scenario: Only one name has an explicit weight

- **WHEN** two metrics each have count `4`, the first has sum `3` and no weight entry, and the second has sum `2` and weight `0.5`
- **THEN** their values are `0.75` and `4` respectively, both with four samples; the reader does not clamp to `[0, 1]`.

#### Scenario: A bad individual weight cannot fall back to count

- **WHEN** a positive-count metric with a valid sum has an explicit zero, negative, nonnumeric or nonfinite weight
- **THEN** the reader refuses that metric with the weight reason and continues with other names; it does not divide by the count.

### Requirement: Use named totals rather than other score summaries

The reader MUST NOT reconstruct totals from component scores, weights or verdicts, prompt `metrics.score`, pass and fail counts, or `results.stats`.

#### Scenario: Other totals summarize different groups of assertions

- **WHEN** `fixtures/promptfoo/run-weighted.json` reports a prompt `metrics.score` of `3.8` and 11 passing assertions across both metrics
- **THEN** neither number enters the `accuracy` calculation; its named sum and weight still give `15 / 16 = 0.9375`.

### Requirement: Collect assertion types by metric name across the run

The reader SHALL gather direction evidence from `results.results[].gradingResult.componentResults[].assertion` objects with a string `metric`. Evidence groups by the exact metric name across providers, not by the output key. For an `assert-set` with an `assert` array, the reader SHALL expand nested sets and attribute child types to the outer metric. It ignores malformed optional grading containers and missing type labels rather than treating them as required score fields.

#### Scenario: A nested assertion has a different metric

- **WHEN** an outer set named `accuracy` contains `contains` and a nested `not-python` labeled with another metric
- **THEN** both types inform `accuracy` across all providers, regardless of component success or weight
- **AND** an `assert-set` without an array to expand contributes its own unrecognized type.

#### Scenario: No assertion names versus one name anywhere

- **WHEN** result rows exist but no component registers any string metric in the run
- **THEN** the reader refuses otherwise eligible metrics for missing assertion evidence
- **AND** if even one metric registers, including one with no type labels, this blanket refusal no longer applies; an unmentioned name can pass the direction check.

#### Scenario: No result rows

- **WHEN** `fixtures/promptfoo/planted/run-no-cases.json` supplies named totals but an empty results array
- **THEN** the reader can return metrics with four samples and zero cases; `record` refuses the empty case set (`S13-promptfoo-record-no-cases` in `fixtures/vectors.json`).

### Requirement: Refuse directions that cannot be treated as higher scores being better

The reader SHALL classify the distinct assertion labels using `BASE_ASSERTION_TYPES` and `directionOfLabel` in `src/direction.mjs`. Matching is case-sensitive and removes at most one `not-` prefix. Recognized base types and their negations are higher-is-better except for raw cost and the lower-scoring negations below. Unknown types take precedence over mixed directions, then the reader refuses a lower-only set. It MUST NOT invert values or infer direction from the metric name.

#### Scenario: Known variants and unknown spellings

- **WHEN** a metric uses only recognized higher-scoring labels such as `similar`, `similar:cosine`, `similar:dot`, `similar:euclidean`, `factuality`, `model-graded-factuality` or `not-contains`
- **THEN** it passes the direction check
- **AND** an unrecognized label such as `Contains` or `not-not-contains` instead refuses the metric, naming the first unknown in sorted order even if other labels disagree.

#### Scenario: Lower-scoring negations and mixed evidence

- **WHEN** a metric uses `not-javascript`, `not-python`, `not-ruby` or `not-tool-call-f1` alone
- **THEN** the reader refuses it as lower-is-better
- **AND** combining one of these with `contains` under the same name produces a mixed-direction refusal identifying both groups.

#### Scenario: Raw cost versus a budget assertion

- **WHEN** `cost` or `not-cost` lacks a numeric `threshold`
- **THEN** the reader classifies it as `cost with no threshold` and will not accept it as a higher-scoring measure; a numeric threshold, including `0`, changes the classification
- **AND** in `run-cost.json` the raw cost sum `0.008` over four samples is refused, while `within-budget` with threshold `0.003` yields `4 / 4 = 1`.

### Requirement: Round accepted means once and bound the result

The reader SHALL round the mean to millionths with JavaScript `Math.round(value * 1000000)`, normalize negative zero and divide by `1000000`. It MUST refuse the run if an accepted metric's rounded value is nonfinite or has absolute value above `4000000000`.

#### Scenario: Half a millionth above the lower neighbor

- **WHEN** `fixtures/promptfoo/planted/run-tie-117-of-128.json` gives a mean of `117 / 128 = 0.9140625`
- **THEN** the reader returns `0.914063` with 128 samples, regardless of the four-case count.

### Requirement: Count distinct test indices and digest their first variables

Each result row MUST be an object with a finite numeric `testIdx` and an object `testCase`. The reader SHALL count distinct numeric indices across providers. For each index it takes only the first row's `testCase.vars`, which must be an object when present and defaults to `{}` when absent. It MUST digest those objects, not the indices, prompts, providers, expected assertions or outcomes.

#### Scenario: The same index has conflicting variables

- **WHEN** `fixtures/promptfoo/planted/run-repeated-test-index.json` lists France before Japan at index `0`
- **THEN** the reader counts one case with digest `c49827a28217` and still reads four samples per metric
- **AND** reversing conflicting rows can change the digest; later rows still require `testCase` objects but their `vars` are not revalidated.

#### Scenario: Equal variables do not merge distinct indices

- **WHEN** two different finite indices have the same variables
- **THEN** the reader includes the same canonical text twice; it does not require integer or consecutive indices
- **AND** renumbering distinct indices or reordering rows without conflicting variables leaves the digest unchanged.

#### Scenario: The score changes but the cases do not

- **WHEN** `fixtures/promptfoo/run-good.json` and `fixtures/promptfoo/run-worse.json` report `agent :: accuracy` of `1` and `0.75` respectively
- **THEN** both still describe four cases with digest `e6c6ecf167ab` and four samples for that key; the digest cannot locate the changed answer.

### Requirement: Hash the canonical variable objects

The reader SHALL use the following digest algorithm. `canonicalJson` sorts object keys recursively by UTF-16 code unit, preserves array order and uses JSON scalar encoding without extra whitespace. `caseDigest` sorts the canonical texts by UTF-16 code unit, keeps repetitions, joins them with U+0001 and takes the first 12 lowercase hexadecimal digits of SHA-256 over the UTF-8 text. This short summary is not a unique case identifier.

#### Scenario: Nested object keys and array elements have different ordering rules

- **WHEN** `testCase.vars` is `{"b":{"y":1,"x":0},"a":[2,1]}`
- **THEN** its canonical text is `{"a":[2,1],"b":{"x":0,"y":1}}`; the array elements stay in their original order.

### Requirement: Keep provider errors separate from scores and refusals

A positive `testErrorCount` SHALL produce a provider error note without changing any reported numerator, denominator or sample count. This field requires a finite number, not a nonnegative integer. The reader MUST keep errors, refused keys and accepted metrics separate for `show`, `record` and `check`.

#### Scenario: A provider error leaves perfect means on fewer samples

- **WHEN** `fixtures/promptfoo/run-error-one.json` reports one provider error and three successful samples for each of `accuracy` and `format`
- **THEN** `show` reports one provider note and two means of `3 / 3 = 1` over the same four cases; `record` refuses the run
- **AND** against the good baseline, `check --strict` exits `1` for two sample-count findings, not for the note itself.

#### Scenario: Unnamed assertions and partial refusals

- **WHEN** `fixtures/promptfoo/run-unnamed.json` contains cases but no named metrics or refusals
- **THEN** `show` advises adding `metric: <name>` and `record` cannot create a baseline
- **AND** in a run with both accepted and refused keys but no errors, `record` can save the accepted keys if its other checks pass. A refused baseline key is `unreadable-metric` on `check`; an absent one is `missing-metric`.

### Requirement: Keep producer settings and comparison controls separate

The reader SHALL use the exported provider, names, weights and assertion types without a CLI override. `record --tolerance` sets a comparison allowance, not an assertion threshold or an instruction to accept lower scores as better. `check --strict` changes exit handling, not the reader's decisions.

#### Scenario: A drop equals the tolerance

- **WHEN** the good and worse exports give `agent :: accuracy` of `1` and `0.75` over the same four samples
- **THEN** a baseline tolerance of `0.25` permits the drop of `0.25`; a tolerance of `0` produces `below-baseline` without changing either value.

#### Scenario: Only producer metadata changes

- **WHEN** both tool versions are known and differ but the metrics, samples and case digest match
- **THEN** `check` notes `tool-version-changed` without treating it as a regression; an unknown version on either side does not establish a version change.
