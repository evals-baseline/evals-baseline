# Assertion Reporting Specification Delta

## Purpose

Specify the conditional major's resource limits, safe result and failure behavior across the three delivery surfaces. No 1.x output or exit changes here.

## ADDED Requirements

### Requirement: Bound local storage and decoding

The comparator SHALL accept only local regular files. It MUST bound reads before allocation, enforce actual bytes read, reject overflow rather than truncate and never fetch remote input. The initial caps are 8 MiB per native export and 1 MiB per control file. Each file MUST fit depth 32 and 100,000 JSON values. Both manifest arrays together MUST fit 512 slots. Each numeric token MUST fit 64 bytes and an absolute exponent of 64 before exact arithmetic.

#### Scenario: File boundaries are independent

- **WHEN** otherwise valid files are exactly 8,388,608 bytes per export and 1,048,576 bytes per control
- **THEN** size alone does not block any file; one more byte in any one file gives INVALID for that limit, even if the other files are smaller

#### Scenario: Unsafe input or growth during a read

- **WHEN** an input names a network location, directory or pipe, or a file grows past its cap after the initial size check
- **THEN** the comparator rejects it without a network request, unbounded allocation or comparison of a prefix

#### Scenario: Independent structural limits

- **WHEN** a file has depth 32 or 100,000 JSON values under the agreed counting convention with other limits met
- **THEN** that limit permits it; depth 33 or value 100,001 gives INVALID even for a small file

#### Scenario: Combined slot budget

- **WHEN** a valid manifest has 511 required slots and one diagnostic
- **THEN** it fits the inventory cap; a second diagnostic gives INVALID even if it never appears in an export

#### Scenario: Numeric token budget

- **WHEN** an otherwise valid number uses 64 bytes or an exponent of 64 or -64
- **THEN** that limit permits it; 65 bytes, exponent 65 or exponent -65 gives INVALID before decimal expansion or rounding

### Requirement: Single closed result

The comparator SHALL emit one `result/2.0` object with exactly `schema`, `status`, `exit`, `findings`, `gains`, `outstanding`. The `schema` MUST be `result/2.0`. The status and numeric exit MUST be the first applicable pair: INVALID/2 for bad contract, binding, reference, structure, contradiction or resource limit; INCOMPLETE/3 for missing required candidate evidence; REGRESSION/1 for hard breach, new failure or excess loss; PASS/0 otherwise. Only PASS succeeds.

#### Scenario: Valid complete run with no losses

- **WHEN** all required observations are admissible and complete with no breach, new failure or excess loss
- **THEN** status is PASS and exit is 0, even with gains or unchanged reviewed failures, and empty collections remain arrays

#### Scenario: Performance loss only

- **WHEN** an otherwise complete valid candidate incurs a hard breach, a new failure or excess loss
- **THEN** status is REGRESSION and exit is 1 without requiring a strict option

#### Scenario: Incomplete evidence outranks regression

- **WHEN** Peru is unscored and Kenya independently loses a required check
- **THEN** status is INCOMPLETE and exit is 3 with both the Peru gap and confirmed Kenya loss, unlike a single first-error exit

#### Scenario: Invalid evidence outranks incomplete evidence

- **WHEN** a candidate duplicates one trial, omits another and independently loses a third
- **THEN** status is INVALID and exit is 2 with duplicate, missing and supported regression findings

#### Scenario: Evidence gaps with and without a file

- **WHEN** a valid reference faces a missing candidate export, missing required observation, unscored error or required score without a verdict, with no invalidity
- **THEN** each gives INCOMPLETE and exit 3, with a file-level missing finding for the absent export rather than fabricated per-row verdicts

### Requirement: Complete and deterministic diagnoses

The comparator MUST collect all independently supported findings as distinct `(side, slot id, code)` tuples, sorted in byte order. The side MUST identify the affected input. A file-level finding MUST use a null slot; only unambiguous reviewed ids may identify slots. The comparator MUST NOT infer a comparison from an ambiguous slot or invent downstream failures when a file cannot be decoded. Resource overflow uses the fixed limit result instead of partial output.

#### Scenario: Duplicate evidence never chooses a winner

- **WHEN** repeated rows at A disagree but a separate, uniquely matched B has a new failure
- **THEN** the result has one duplicate finding for A, no inferred loss or gain for A, and the independently established findings for B

#### Scenario: Distinct causes survive deduplication

- **WHEN** the same hard breach at a slot is detected twice and a separate excess loss is also established
- **THEN** the breach appears once and the loss once; reversing input order leaves the tuple order unchanged

#### Scenario: No trusted id exists

- **WHEN** an export is malformed or an unexpected row has only a producer-controlled name
- **THEN** the result identifies the affected file with null slot, not an invented id, copied label or list of guessed missing checks

### Requirement: Closed and distinguishable reason codes

The result MUST use a closed vocabulary for invalid input, duplicate, unexpected, missing, unscored, missing verdict, hard breach, new failure and excess loss. Invalid-input codes MUST distinguish resource limits and supplied summary contradictions by summary scope and kind, not collapse them into a generic parse error. The comparator SHALL keep scores, arbitrary field names and producer text out of codes.

#### Scenario: Promptfoo summary diagnoses

- **WHEN** otherwise identical exports independently corrupt a named sum, component count, weight total, case grade, assertion count or test error count
- **THEN** the corresponding invalid-summary codes distinguish the affected summary and kind, including prompt versus case for a repeated field, without publishing the metric name

#### Scenario: DeepEval summary diagnoses

- **WHEN** one export changes a score in the multiset and another changes only a pass, failure, error or case total
- **THEN** the score discrepancy and each distinct count discrepancy are distinguishable from each other and from a missing verdict or scored regression

#### Scenario: Two contradictory summaries on one side

- **WHEN** a candidate has both a bad named weight and count, or both a bad score multiset and pass count
- **THEN** file-level deduplication preserves both distinct invalid-summary codes even with the same side and null slot

#### Scenario: Approval proof absent versus stale

- **WHEN** a review id is unverified in one comparison and a trusted record proves a tuple mismatch in another
- **THEN** distinct invalid-control codes identify unverified versus stale approval, with a separate unapproved-reference finding for the failed slot in each case
- **AND** neither result publishes the review id or digests

#### Scenario: Correct refusal for the wrong reason is not enough

- **WHEN** a consumer receives only a generic invalid-input finding for a proven weighted total contradiction
- **THEN** the diagnosis fails the contract even though the process exited 2

### Requirement: Independent gain and exception lists

Only with an admissible reference SHALL the comparator emit `gains` for predicate fixes and negative directional loss, and `outstanding` for reviewed noncritical failures that persist. Both MUST be separate sorted lists of unique reviewed slot ids. Neither list changes status precedence or removes a finding. A rejected reference MUST suppress all candidate performance findings and leave both lists empty without hiding independent input defects.

#### Scenario: Invalid reference is not a performance baseline

- **WHEN** an approved reference violates a hard floor and a different slot appears to improve in the candidate
- **THEN** neither the apparent gain nor an outstanding exception nor a candidate loss is reported; any independently identified candidate input defect remains visible

#### Scenario: Two kinds of gain for one id

- **WHEN** fixing a predicate also improves the score
- **THEN** the id occurs once in gains and not in outstanding

#### Scenario: Partial improvement alongside a new failure

- **WHEN** an approved failure improves numerically but remains failed and another slot newly fails
- **THEN** the first id occurs in both lists, the second remains a finding and the result is REGRESSION

### Requirement: Private output on every path

The comparator SHALL emit only fixed text, closed enums, exit numbers and reviewed 32-character lowercase hexadecimal slot ids, with the required JSON structure and null marker. It MUST NOT echo paths, native ids, producer labels, prompts, outputs, raw errors, secrets or control sequences on any channel, including parse, binding and limit failures. An id-shaped untrusted value MUST NOT establish approval to print it.

#### Scenario: Hostile diagnostic content

- **WHEN** a label, path, error or malformed JSON contains a secret, terminal escape, newline or workflow command
- **THEN** neither standard stream, JSON, human text, Action output nor annotation reproduces it or generates an injected command

#### Scenario: Plausible forged id

- **WHEN** an unexpected candidate row contains a 32-character hexadecimal value absent from protected review
- **THEN** the comparator does not copy it to the result, even on an invalid input path

### Requirement: Bounded result storage

The comparator MUST cap the actual serialized result at 256 KiB and enforce the cap before exposing a result. If it cannot fit, it SHALL return a fixed bounded INVALID/2 result with a limit finding, null slot and empty gain and outstanding lists. It MUST NOT stream a partial pass, silently discard findings or split a result to evade the cap.

#### Scenario: Serialization boundary

- **WHEN** the agreed serialization takes exactly 262,144 bytes
- **THEN** the complete result fits; at 262,145 bytes the fixed limit result replaces the entire result, regardless of the provisional status

#### Scenario: Overflow under multiple losses

- **WHEN** generating all supported findings would exceed the output cap before serialization completes
- **THEN** all surfaces report the same fixed limit failure without a prefix of the original findings

### Requirement: One decision across all surfaces

The npm CLI, standalone copied program and Action SHALL derive human text, machine JSON, exit and Action outcome from the same result contract, including upstream verification failures in the composed path. The Action MUST fail on every non-pass, never from the number of findings or annotations. Consumers MUST fail closed on an absent, malformed, oversized or inconsistent result. The contract does not prescribe a new public verb or transport.

#### Scenario: Annotations are not the decision

- **WHEN** the result is INCOMPLETE/3 but the Action has no annotations available
- **THEN** the Action still fails and both programs expose the same incomplete decision and exit 3

#### Scenario: Consumer detects an inconsistent result

- **WHEN** a consumer sees no object, invalid JSON, an unknown tag or field, PASS paired with exit 1, a blocking finding under PASS, or disagreement with the observed process status
- **THEN** it refuses success instead of trusting the text, missing annotations or a zero process exit alone

#### Scenario: Passing result with reviewed outstanding checks

- **WHEN** the complete valid object is PASS/0 with one unchanged approved exception
- **THEN** both programs and the Action report success and the same outstanding id, without converting a notice into failure
