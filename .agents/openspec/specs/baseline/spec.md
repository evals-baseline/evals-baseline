# Baseline Specification

## Purpose

A baseline is a UTF-8 JSON snapshot of one run's source, recording time, case identity and accepted metrics. Each metric carries its own absolute tolerance. The file stores aggregates, not case records. [cli](../cli/spec.md) defines when to read, refuse or write it. [promptfoo](../promptfoo/spec.md) and [deepeval](../deepeval/spec.md) define the source data. [comparison](../comparison/spec.md) applies the stored decisions; [reporting](../reporting/spec.md) defines how to print them.

`fixtures/promptfoo/evals-baseline.json` and `fixtures/deepeval/evals-baseline.json` are complete examples. Vector identifiers below refer to `fixtures/vectors.json`.

### Evidence by requirement

- **Reject invalid JSON and ambiguous keys before interpreting fields** — Evidence: `src/unreadable.mjs` (`parseJson`, `Unreadable`, `refuse`), `src/read-baseline.mjs` (`readBaseline`), `test/unreadable.test.mjs`, `test/read-baseline-duplicate-key.test.mjs`, vector `S16-baseline-duplicate-metric`.
  - Also covers **Reject a non-object root and preserve the refusal reason**.
- **Read only the supported specification version** — Evidence: `src/read-baseline.mjs` (`checkSpecification`), `test/read-baseline-spec-version.test.mjs`, vectors `S16-baseline-spec-1.0.0`, `S16-baseline-spec-01.00`, `S16-baseline-spec-1.10` and `S16-baseline-spec-0.9`.
- **Require closed objects and report the first schema problem** — Evidence: `src/read-baseline.mjs` (`readBaseline`, `checkKeys`, `readMetric`), `test/read-baseline.test.mjs`, `test/check-unreadable-baseline.test.mjs`, vectors `S8-baseline-no-cases` and `S8-baseline-misspelt-key`.
  - Also covers **Apply schema checks in a fixed order**, **Validate metric entries before sorting them**.
- **Match the source tool and shape** — Evidence: `src/read-baseline.mjs` (`readSource`, `shapeByTool`), `src/record.mjs` (`record`, `carriedTolerances`), `test/read-baseline.test.mjs`, `fixtures/promptfoo/evals-baseline.json`, `fixtures/deepeval/evals-baseline.json`.
  - Also covers **Distinguish source lookup from a string type check**.
- **Store a real UTC instant** — Evidence: `src/read-baseline.mjs` (`isRealInstant`), `src/record.mjs` (`record`), `test/read-baseline.test.mjs`, `test/command-record.test.mjs`.
  - Also covers **Check the calendar without normalizing the instant**.
- **Preserve a case count and a reproducible digest** — Evidence: `src/read-baseline.mjs` (`readCases`), `src/read-run.mjs`, `src/digest.mjs` (`canonicalJson`, `caseDigest`), `test/digest.test.mjs`, vectors `S15-promptfoo-key-order-code-unit`, `S15-promptfoo-repeated-test-index` and `S15-deepeval-expected-output-absent`.
  - Also covers **Select case identities by reader**, **Canonicalize and hash the case identities**.
- **Validate each metric independently** — Evidence: `src/read-baseline.mjs` (`readMetric`, `readCases`), `src/quantise.mjs` (`isQuantisable`), `test/read-baseline-bounds.test.mjs`, `test/read-baseline.test.mjs`, vectors `S8-baseline-no-metric`, `S16-baseline-value-4000000001` and `S14-promptfoo-tie-117-of-128-record`.
  - Also covers **Require all three numeric metric fields**, **Preserve parsed numeric values and integer checks**.
- **Carry tolerances only for surviving keys from the same tool** — Evidence: `src/record.mjs` (`carriedTolerances`, `toleranceRefusal`, `record`), `test/record-tolerance.test.mjs`, `test/command-record-tolerance.test.mjs`, vectors `S13-promptfoo-record-unset-tolerance`, `S13-promptfoo-record-tolerance-zero` and `S13-promptfoo-record-new-metric-no-tolerance`.
  - Also covers **Require an explicit tolerance for every gap**.
- **A tolerance argument cannot override a carried decision** — Evidence: `src/record.mjs` (`toleranceRefusal`, `record`), `src/quantise.mjs` (`quantise`), `test/record-tolerance.test.mjs`, vectors `S13-deepeval-record-tolerance-conflict` and `S13-promptfoo-record-tolerance-equal`.
  - Also covers **Keep original numeric precision when tolerances agree**.
- **Produce deterministic, round-trippable JSON** — Evidence: `src/record.mjs` (`record`, `baselineText`), `src/printable.mjs` (`jsonSafe`), `src/unreadable.mjs` (`byKey`, `compareText`), `test/record.test.mjs`, `test/command-record-escape.test.mjs`, vectors `S13-deepeval-record-integer-like-names` and `X-injection-hidden-sentence-record`.
  - Also covers **Serialize fields and keys in a stable order**, **Escape non-printable characters as JSON**.
- **Avoid rewriting equivalent snapshots** — Evidence: `src/record.mjs` (`isUnchanged`, `baselineText`), `test/record.test.mjs`, `test/command-record-version-bump.test.mjs`, vectors `S13-promptfoo-record-identical`, `S13-promptfoo-record-identical-over-hand-set-tolerance` and `S13-promptfoo-record-version-bump`.
  - Also covers **Preserve original bytes on an unchanged record**.
- **Preview a change before replacing an existing baseline** — Evidence: `src/record.mjs` (`replaceRefusal`, `sourceNotes`, `metricNotes`), `test/record-replace.test.mjs`, `test/command-record-replace.test.mjs`, vector `S13-promptfoo-record-refused-over-regression`.
  - Also covers **Describe proposed metric edits in key order**, **Do not require replacement permission for creation**.
- **Write through an exclusive temporary sibling** — Evidence: `src/record.mjs` (`writeAtomically`), `src/command.mjs` (`defaultIo`, `writeBaseline`), `test/record-write.test.mjs`, `test/record-on-disk.test.mjs`.
  - Also covers **Preserve the original write or rename error**, **Limit replacement permission to the snapshot already read**.

## Requirements

### Requirement: Reject invalid JSON and ambiguous keys before interpreting fields

The reader SHALL parse the entire text as JSON. A syntax error, including an empty file or truncated object, yields `not JSON` rather than a parser-specific message. For syntactically valid input it SHALL reject the first key that appears a second time within the same object at any depth. It SHALL compare decoded strings exactly, without case folding or Unicode normalization. Duplicate checking precedes the root type, version and field checks.

#### Scenario: Syntax wins over a duplicate

- **WHEN** the file contains `{"a":1,"a":2,}`
- **THEN** the reader reports `not JSON`, not a repeated key.

#### Scenario: An escaped duplicate wins over the version

- **WHEN** the file contains `{"spec":"2.0","x":[{"a":1,"\u0061":2}]}`
- **THEN** the reader reports `the key "a" appears twice in one object` before checking `spec` or `x`.

### Requirement: Reject a non-object root and preserve the refusal reason

A baseline root MUST be a non-null object, not an array.

A reader refusal SHALL carry a separate problem and a message consisting of the quoted, escaped filename, `: ` and the problem. The caller need not parse the filename back out of the message. The reader MUST NOT return a partially accepted baseline.

#### Scenario: Reusing names in different objects is valid

- **WHEN** two metrics each have a `value` field
- **THEN** those fields do not conflict
- **AND** a root of `[]` or `null` instead fails with `not a JSON object`.

### Requirement: Read only the supported specification version

The reader SHALL check `spec` before the rest of the root schema. It MUST be a string of two unsigned ASCII decimal integers separated by one period, with no leading zeros except the single digit `0`. The reader SHALL reject a different major first, then a numerically newer minor of the supported major. This implementation reads and writes `"1.0"` only. The package version and the evaluation tool's version are independent of `spec`.

#### Scenario: Version spelling is part of the contract

- **WHEN** `spec` is absent, numeric `1.0`, `"1"`, `"1.0.0"`, `"01.00"`, `"1.00"` or `"1.0 "`
- **THEN** the reader refuses it rather than defaulting, trimming, coercing or treating it as a package version.

#### Scenario: Future fields cannot hide a version mismatch

- **WHEN** the object contains `"spec":"1.10"` and an unknown root key
- **THEN** the reader says `specification 1.10 is newer than 1.0, the newest this implementation reads`
- **AND** `"0.9"` and `"2.0"` instead fail as different majors, not newer minors or unknown keys.

### Requirement: Require closed objects and report the first schema problem

The reader SHALL require the following own fields and no others. Input order and whitespace are immaterial to acceptance. The field order shown is also the writer's order.

| Object | Fields in order |
| --- | --- |
| Root | `spec`, `source`, `recordedAt`, `cases`, `metrics` |
| `source` | `tool`, `toolVersion`, `shape` |
| `cases` | `count`, `digest` |
| Each `metrics` entry | `value`, `samples`, `tolerance` |

#### Scenario: Optional-looking metadata is still required

- **WHEN** an otherwise valid source omits `toolVersion`
- **THEN** the reader reports a missing key in `source`, even if the tool version is unknown.

### Requirement: Apply schema checks in a fixed order

After the version check, the reader SHALL check the root keys, then validate `source`, `recordedAt`, `cases` and `metrics` in that order. Each fixed object MUST be a non-null, non-array object. At each level the reader SHALL report the first unknown key in JavaScript own-key enumeration order before the first missing key in the table's order, then check the values.

#### Scenario: A misspelling is not an absent tolerance with a default

- **WHEN** `agent :: accuracy` has `tolerence` in place of `tolerance`
- **THEN** the first problem is `unknown key "tolerence" in metrics["agent :: accuracy"]`
- **AND** deleting that misspelling without adding `tolerance` produces a missing-key refusal.

#### Scenario: The root takes precedence over nested values

- **WHEN** a `1.0` baseline lacks `cases` and also has a malformed recording date, with no other root key problem
- **THEN** the reader reports `missing key "cases" in the baseline` before interpreting the date.

### Requirement: Validate metric entries before sorting them

The `metrics` map itself has variable keys. The reader SHALL validate entries in `Object.entries` order, then sort accepted entries by key. Problems identify the object or field, including the quoted metric key where applicable.

#### Scenario: Input order identifies the first invalid metric

- **WHEN** the map contains an invalid `Z` entry followed by an invalid `A` entry
- **THEN** the reader names `Z` first, even though an accepted pair would be sorted `A` before `Z`.

### Requirement: Match the source tool and shape

The writer SHALL store the reader's tool, tool version and shape. The supported tool names and their required shapes are `promptfoo` with `promptfoo-results-3` and `deepeval` with `deepeval-test-run`. The reader SHALL require the exact corresponding shape. `toolVersion` MUST be present and either a string, including an empty string, or JSON `null`. The baseline reader does not parse it as a version number or restrict it by tool.

#### Scenario: Unknown version is explicit

- **WHEN** a source is `{"tool":"deepeval","toolVersion":null,"shape":"deepeval-test-run"}`
- **THEN** it passes source validation
- **AND** removing `toolVersion` or replacing it with a number fails validation.

#### Scenario: Shape names are not interchangeable

- **WHEN** `tool` is `promptfoo` but `shape` is `deepeval-test-run`
- **THEN** the reader rejects the pair, even with a familiar `toolVersion`
- **AND** a tool named `constructor` does not qualify through an inherited property.

### Requirement: Distinguish source lookup from a string type check

Implementation boundary: `readSource` looks up `tool` as a JavaScript property key in `shapeByTool`. This checks membership, not a separate string type. A singleton array such as `["promptfoo"]` can resolve to the same property with the matching shape. It remains an array, not a supported writer spelling or a strict match for the run's string tool. A caller MUST NOT infer that reading a file proves `tool` had string type.

#### Scenario: A malformed tool can match a shape lookup

- **WHEN** `tool` is `["promptfoo"]` and `shape` is `promptfoo-results-3` with a valid `toolVersion`
- **THEN** the lookup accepts the pair but the array is not strictly equal to the run tool `"promptfoo"`.

### Requirement: Store a real UTC instant

The writer SHALL use the recording clock's `toISOString()` value. The reader SHALL require the exact form `YYYY-MM-DDTHH:mm:ss.sssZ`: four year digits, two each for month, day, hour, minute and second, three for milliseconds, and literal uppercase `T` and `Z`.

#### Scenario: Milliseconds are part of the stored instant

- **WHEN** the recording clock is 09:00 UTC on 2026-09-02 with zero seconds and milliseconds
- **THEN** the writer emits `2026-09-02T09:00:00.000Z` with three millisecond digits.

### Requirement: Check the calendar without normalizing the instant

The date MUST exist in the Gregorian calendar, including the century leap-year rule. Hours range from 00 to 23 and minutes and seconds from 00 to 59. The reader MUST NOT normalize an invalid day, accept a zone offset or reject a date merely because it is in the future.

#### Scenario: Leap day and calendar boundaries

- **WHEN** `recordedAt` is `2000-02-29T23:59:59.999Z`
- **THEN** it is a valid instant
- **AND** February 29 in 1900 or 2100, April 31, hour 24 and second 60 each fail.

#### Scenario: UTC-equivalent text is not the stored format

- **WHEN** the date is `2026-09-02T09:00:00Z`, `2026-09-02T09:00:00.000+00:00` or ends in whitespace
- **THEN** the reader refuses it rather than rewriting it as `2026-09-02T09:00:00.000Z`.

### Requirement: Preserve a case count and a reproducible digest

`cases.count` MUST be a positive JavaScript integer. `cases.digest` MUST be a string of exactly 12 lowercase hexadecimal digits. The reader SHALL check the syntax, not recompute the digest or reconcile the count with sample counts. The writer SHALL copy the run's count and digest. The digest, not the count alone, drives the case-change finding.

#### Scenario: Read a syntactically valid case summary

- **WHEN** `cases` is `{"count":4,"digest":"e6c6ecf167ab"}`
- **THEN** the reader accepts the summary without needing the original cases.

### Requirement: Select case identities by reader

The run readers SHALL select identities: promptfoo uses the first variables object, or its empty-object fallback, for each distinct accepted test index; DeepEval uses the input and expected output of each case. The reader specifications define selection and missing values.

The digest identifies a collection for comparison, not a unique key for each case or proof that all inputs match.

#### Scenario: Test indices select promptfoo identities

- **WHEN** multiple promptfoo results share one accepted test index
- **THEN** the reader selects one identity from the first result for that index, not one per result.

### Requirement: Canonicalize and hash the case identities

`caseDigest` SHALL:

1. Encode each identity as compact canonical JSON. Order object keys recursively by UTF-16 code units, retain array order and use JavaScript `JSON.stringify` scalar spelling.
2. Sort the encoded strings by UTF-16 code units, keeping repeats. Join them with one U+0001 character between strings, not a newline or a literal backslash escape.
3. Hash the UTF-8 bytes with SHA-256 and take the first 12 lowercase hexadecimal digits.

#### Scenario: Order independence has limits

- **WHEN** cases are reordered or an object's keys are reordered without changing the identities
- **THEN** their digest stays the same
- **AND** the encoding still distinguishes a reordered array within an identity and retains two separately selected identical identities.

#### Scenario: Case count need not equal samples

- **WHEN** the promptfoo repeated-test-index vector supplies one selected case and four samples per metric
- **THEN** its case count is 1 and digest `c49827a28217`, independent of the four samples
- **AND** a stored count of 0, a fractional count, an uppercase digest or an extra digest character fails validation.

#### Scenario: Null and empty expected outputs differ

- **WHEN** the DeepEval `S15-deepeval-expected-output-absent` and `S15-deepeval-expected-output-null` vectors are read
- **THEN** both yield `777601310405`
- **AND** `S15-deepeval-expected-output-empty` yields `a571bc6bd065`.

### Requirement: Validate each metric independently

`metrics` MUST be a non-empty object. Each property name is an exact metric key, not a field path. The reader SHALL retain names including empty strings, numeric-looking keys and `__proto__` without trimming, splitting or case folding.

#### Scenario: Read a prototype-like metric key as data

- **WHEN** the map has a single `__proto__` key with a valid value, samples and tolerance
- **THEN** the reader returns the metric with that exact name.

### Requirement: Require all three numeric metric fields

The reader SHALL require all three numeric fields in every entry:

| Field | Accepted values |
| --- | --- |
| `value` | Finite number from -4000000000 through 4000000000 inclusive. |
| `samples` | Positive integer, independent of `cases.count`. |
| `tolerance` | Finite number from 0 through 4000000000 inclusive, in the same units as `value`. |

#### Scenario: Bounds are inclusive and field-specific

- **WHEN** a metric holds `{"value":-4000000000,"samples":1,"tolerance":4000000000}`
- **THEN** its fields pass validation
- **AND** a value of 4000000001, a tolerance of -0.01, a string `"0"` as tolerance, 0 samples or 1.5 samples each causes refusal.

### Requirement: Preserve parsed numeric values and integer checks

For both count fields the test is `Number.isInteger` and greater than zero, not `Number.isSafeInteger` or the value bound. The reader SHALL use parsed JSON numbers, not coerce strings, supply missing fields, restrict values to a unit interval or round valid values on input. Quantization for comparison is separate from storage.

#### Scenario: Do not silently drop a bad entry

- **WHEN** one of two entries lacks `samples`
- **THEN** the entire baseline fails, not just that entry
- **AND** an empty `metrics` object fails with `metrics names no metric, so the baseline guards nothing`.

### Requirement: Carry tolerances only for surviving keys from the same tool

Recording SHALL use exactly the accepted run metrics. A previous tolerance belongs to a candidate metric only if the previous tool strictly equals the run tool and the metric key matches exactly. A new case set, changed tool version, changed score or changed sample count does not reset such a tolerance. A removed or reader-refused key contributes neither an entry nor a tolerance to the candidate. Another tool contributes no tolerances, even for identically spelled keys.

#### Scenario: A tool change breaks the link to a stored tolerance

- **WHEN** the new run and prior baseline use different tools but share a key spelled `Accuracy`
- **THEN** the old tolerance does not carry over to the new run.

### Requirement: Require an explicit tolerance for every gap

Without `--tolerance`, the command MUST refuse if any accepted metric lacks a carried tolerance. It SHALL report the number lacking one and ask for `--tolerance <n>` or explicit `--tolerance 0`. A supplied value SHALL fill every gap, subject to the conflict rule below. No value is implicit, including zero.

#### Scenario: Fresh baseline requires a decision

- **WHEN** two accepted metrics have no previous baseline and no tolerance argument
- **THEN** recording refuses for two unset tolerances, even with `--replace`
- **AND** `--tolerance 0` explicitly permits both entries to use zero.

#### Scenario: Only a new key lacks a tolerance

- **WHEN** promptfoo `run-extra.json` adds `agent :: extra` to the two keys in `planted/baseline-tolerance-0.02.json`
- **THEN** an omitted flag leaves one metric unset, not three
- **AND** `--tolerance 0.02 --replace` records three metrics with tolerance 0.02.

### Requirement: A tolerance argument cannot override a carried decision

Before constructing the candidate, recording SHALL compare a supplied tolerance with every carried tolerance in integer millionths. Quantization uses `Math.round(number * 1000000)` with negative zero normalized to zero. Any disagreement MUST refuse the whole operation, even with `--replace`. The refusal SHALL count only conflicts and list each conflicting key and its held tolerance in key order. The user can omit the option or edit the baseline.

#### Scenario: List only conflicting held keys

- **WHEN** `--tolerance 0.05` meets carried tolerances of 0.02 for `Accuracy` and 0.05 for `Format`
- **THEN** the command refuses one conflict and names `Accuracy` with its stored 0.02, not `Format`.

### Requirement: Keep original numeric precision when tolerances agree

If the rounded values agree, the writer SHALL retain the original parsed tolerance for a carried key and use the supplied number for a new key.

#### Scenario: Matching millionths need not mean identical stored numbers

- **WHEN** a retained key holds 0.05 and a new key needs a tolerance, with `--tolerance 0.0500001 --replace`
- **THEN** both quantize to 50000, the retained key keeps 0.05 and the new key gets 0.0500001.

#### Scenario: Different existing tolerances can prevent adding a key

- **WHEN** two retained keys hold 0.02 and 0.04 and a third key is new
- **THEN** omitting the option refuses one unset tolerance, while `--tolerance 0.02` refuses only the conflict at 0.04
- **AND** no single argument can satisfy both held tolerances and fill the gap without changing the input or baseline first.

### Requirement: Produce deterministic, round-trippable JSON

The candidate SHALL consist of `spec` `"1.0"`, the run's source, the new UTC timestamp, its case summary and the accepted keys with their reader-provided values and sample counts and resolved tolerances. It MUST NOT include reader notes, refused entries, findings or other run data.

#### Scenario: Refused entries stay out of the stored snapshot

- **WHEN** the DeepEval reader accepts `Accuracy` and `Format` and refuses `Failure rate`
- **THEN** the candidate contains just the two accepted metric entries, with no refusal text.

### Requirement: Serialize fields and keys in a stable order

For a fixed run, decisions and clock, `baselineText` SHALL produce the same bytes: the field order above, two spaces per indentation level, one space after each colon, LF line endings, no trailing commas and one final LF. Metric keys SHALL be sorted lexicographically by UTF-16 code units even for integer-looking names. Use JSON string and number spelling, not padded report numbers.

#### Scenario: Numeric-looking keys do not reorder the file

- **WHEN** the DeepEval integer-like-names vector is recorded
- **THEN** the serialized keys appear as `-1`, `01`, `1`, `10`, `2`, `a`, in that order, with `value`, `samples`, `tolerance` under each.

### Requirement: Escape non-printable characters as JSON

After JSON encoding, `jsonSafe` SHALL retain structural LF and escape characters outside the printable ranges in `src/printable.mjs` using lowercase four-digit JSON Unicode escapes per UTF-16 code unit. A supplementary character needing escaping takes two escapes. This is JSON encoding, not display quoting; parsing the file recovers the original strings.

#### Scenario: Invisible code points round-trip

- **WHEN** a metric name ends with U+200D and U+E0069
- **THEN** its JSON spelling ends in `\u200d\udb40\udc69` before the closing quote and decoding yields the same key.

### Requirement: Avoid rewriting equivalent snapshots

After the tolerance checks, `isUnchanged` SHALL compare the canonical serialized snapshots after substituting the candidate's `recordedAt` and `source.toolVersion` into the previous snapshot for comparison only. All other serialized data matters, including both case fields, metric membership, values, samples and tolerances. This is not a comparison of raw file bytes, findings or rounded millionths.

#### Scenario: Canonical comparison ignores formatting

- **WHEN** an existing file differs only in indentation and field order from the candidate
- **THEN** the two canonical serialized snapshots compare equal.

### Requirement: Preserve original bytes on an unchanged record

If equal, recording MUST leave the original bytes, date and version untouched even with `--replace`. A real replacement writes the new timestamp and current tool version.

#### Scenario: A clock or tool-version change alone is not a write

- **WHEN** the previous recording is dated `2026-09-02`, the clock is `2026-11-11`, and only the run's tool version differs
- **THEN** the command reports `unchanged` with `2026-09-02`, preserving the old version, whitespace and key order.

#### Scenario: No regression does not mean unchanged

- **WHEN** an otherwise identical stored value of 1.0000001 becomes 1, or only the stored case count changes
- **THEN** the snapshots differ and replacing an existing file requires permission even if there is no score movement at millionth precision.

### Requirement: Preview a change before replacing an existing baseline

A changed candidate with an existing readable baseline SHALL require `--replace`. Without it, the refusal SHALL name the destination, old metric and case counts and recording day, proposed counts and the permission needed. It SHALL describe a tool change and loss of tolerance carry-over when applicable, and show old and new case counts and digests when the digest differs.

#### Scenario: The preview distinguishes changed cases

- **WHEN** a proposed replacement has a different case digest and lacks `--replace`
- **THEN** the refusal shows both case counts and digests, even if the counts are equal.

### Requirement: Describe proposed metric edits in key order

The preview SHALL then visit the union of keys in UTF-16 order:

- Added keys show the proposed value and samples. Removed keys show the old value, samples and tolerance.
- A rise or fall in quantized value shows the magnitude and both values and sample counts, regardless of tolerance.
- With equal quantized values, a changed sample count gets its own note. An unchanged key gets none.

These are proposed edits, not the old baseline's findings.

#### Scenario: The preview reports a drop, not a completed replacement

- **WHEN** `record run-worse.json` uses the promptfoo fixture baseline without `--replace`
- **THEN** the refusal describes two metrics and four cases on both sides and the previous date `2026-09-02`
- **AND** `agent :: accuracy` would fall by 0.25 from 1 to 0.75 over four samples each; the unchanged format metric has no note.

#### Scenario: A removal loses the old tolerance

- **WHEN** a previously held metric is now refused by the reader but other accepted metrics remain and all tolerance checks pass
- **THEN** the preview treats that key as removed and shows the tolerance that would be lost, rather than copying its old value into the new snapshot.

### Requirement: Do not require replacement permission for creation

A fresh destination MUST NOT require replacement permission. The [cli](../cli/spec.md) contract governs evidence after a successful replacement.

#### Scenario: The destination does not exist

- **WHEN** a recordable run supplies all required tolerances and the destination is absent
- **THEN** recording can create it without `--replace`.

### Requirement: Write through an exclusive temporary sibling

The default writer SHALL write the complete text to a sibling named by appending `.<process-id>.tmp` to the destination path. It SHALL use `writeFileSync` with `flag: 'wx'` and `flush: true`, then `renameSync` the temporary file onto the destination only after the write succeeds. It MUST NOT truncate the destination in place.

#### Scenario: Flush the temporary sibling before renaming

- **WHEN** the process ID is 42 and `base.json` is the destination
- **THEN** the writer exclusively creates and flushes `base.json.42.tmp` before renaming it to `base.json`.

### Requirement: Preserve the original write or rename error

On an `EEXIST` write failure it SHALL leave the occupied temporary path alone and fail without retrying. On another write failure or a failed rename it SHALL attempt `rmSync` on the temporary path with `force: true`, ignore cleanup errors and propagate the original failure.

#### Scenario: Temporary name already in use

- **WHEN** the destination is `base.json`, the process ID is 42 and exclusive creation of `base.json.42.tmp` returns `EEXIST`
- **THEN** the writer leaves both paths untouched and reports the collision rather than deleting or reusing the temporary file.

#### Scenario: Partial write or failed rename

- **WHEN** the temporary write fails after writing some bytes, or the rename fails with `EBUSY`
- **THEN** the destination is not replaced and the writer attempts to remove the temporary file
- **AND** a cleanup failure does not replace the original error code in the refusal.

### Requirement: Limit replacement permission to the snapshot already read

This protocol does not create parent directories, lock or recheck the destination between read and rename, sync the containing directory or guarantee cleanup after a crash. Replacement permission SHALL apply to the snapshot read earlier, not to a concurrent writer's later changes.

#### Scenario: A concurrent change is not protected

- **WHEN** another writer changes the destination after the initial read but before the rename
- **THEN** the recording process does not recheck the changed file and can replace it.
