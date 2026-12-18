# Reporting Specification Delta

## Purpose

Report every independently supported assertion finding in a bounded, deterministic form. Make the same decision available to people, automation and the check-only Action without exposing input data.

## MODIFIED Requirements

### Requirement: Deliver line-oriented terminal output

For a check, both CLIs SHALL emit exactly one report on stdout and leave stderr empty. The default is the human format; `--json` selects one compact JSON object with no banner, decoration or human footer. Both formats MUST end in one LF, independent of TTY, operating system, locale and success. A malformed `check` requesting `--json` MUST still produce a valid INVALID/2 report. Help, version, record and other usage responses follow the CLI contract, not the check schema.

#### Scenario: Bad arguments are not failed comparisons

- **WHEN** the human invocation omits the run operand or includes an unknown flag
- **THEN** the CLI emits fixed usage only on stderr and exits 2. It does not echo the flag or report a regression.

#### Scenario: A downstream process closes the pipe early

- **WHEN** stdout reports `EPIPE` during a regression or stderr reports `EPIPE` during a usage failure
- **THEN** the selected exit remains 1 or 2 respectively. The wrapper rethrows other stream errors and does not guarantee that a closed reader received the full report.

#### Scenario: The same failure through a pipe

- **WHEN** a check fails only because the candidate file is absent
- **THEN** stdout in human mode is `INCOMPLETE (3)\ncandidate - missing\n` with `\n` denoting LF. JSON mode emits `{"schema":"result/2.0","status":"INCOMPLETE","exit":3,"findings":[{"side":"candidate","slot":null,"code":"missing"}],"gains":[],"outstanding":[]}` followed by LF. Both commands exit 3.

#### Scenario: Invalid usage requests structured output

- **WHEN** the user runs `check --json` without a file or treatment
- **THEN** stdout contains only an INVALID/2 result with one `control`/null/`invalid` finding, empty gains and empty outstanding, not help or a stack trace.

### Requirement: Distinguish missing files, refusals and internal errors

A missing file SHALL give `missing` with a null slot on the affected side. A malformed, unreadable or disallowed file MUST NOT be classified as absent merely because the reader cannot use it. The result SHALL distinguish `invalid`, `unsupported`, `limit`, `binding` and `provenance` from evidence gaps. An internal failure MUST NOT masquerade as a pass, a regression or a missing observation.

#### Scenario: Neither file can be read

- **WHEN** the protected controls name a missing reference and the candidate file is missing too
- **THEN** both exports give file-level `missing` and the result is INVALID/2. A zero-byte reference instead gives `invalid`, not `missing`.

#### Scenario: Four ways to lack a comparison

- **WHEN** a candidate is absent, cannot be decoded, has only unsupported aggregate summaries, or exceeds its file budget
- **THEN** its respective file-level code is `missing`, `invalid`, `unsupported` or `limit`, with no invented slot gaps. Only absence alone permits INCOMPLETE rather than INVALID.

#### Scenario: Byte proof differs from approval

- **WHEN** a reference file is missing, differs by one byte from its pinned digest, or has matching bytes but an untrusted treatment
- **THEN** the reference finding has null slot and respectively `missing`, `binding` or `provenance`. Each gives INVALID/2. A present candidate with the wrong treatment gives candidate `binding`.

### Requirement: Describe caught exceptions without a stack trace

Failures SHALL use only the closed vocabulary and fixed messages. An unexpected check failure with no more specific safe diagnosis MUST yield INVALID/2 with a `control`/null/`invalid` finding, not a thrown value, exception type, system error, raw parser message or stack. Non-check refusals MUST use fixed CLI text and nonzero exit.

#### Scenario: Examination throws unexpectedly

- **WHEN** a reader throws a range error or an unexpected non-Error value during a check
- **THEN** the fixed `invalid` diagnosis replaces runtime-specific text. This rule covers caught processing errors, not output stream failures.

#### Scenario: A parser includes a secret in an error

- **WHEN** a parser or filesystem operation throws a message containing secret text, a path or newlines
- **THEN** no channel repeats it. A failed structured check still emits a single result object and exits 2.

## ADDED Requirements

### Requirement: Choose one binding decision from all supported findings

The result SHALL choose INVALID/2 before INCOMPLETE/3 before REGRESSION/1 before PASS/0. Only PASS succeeds. Gains and outstanding approved failures SHALL NOT change this decision. The report MUST retain supported lower-priority diagnoses, not stop at the reason for the final status.

#### Scenario: Determine status independently of the number and order of issues

- **WHEN** the comparator has collected all independently supported findings
- **THEN** the first matching row sets the status and integer `exit`, not the greatest numeric code, the number of findings or a Boolean.

| Status | Exit | Condition |
| --- | --- | --- |
| INVALID | 2 | Any finding other than the six candidate-side cases below, including every reference or control finding |
| INCOMPLETE | 3 | Candidate `missing`, `unscored` or `missing-verdict` |
| REGRESSION | 1 | Candidate `hard-breach`, `new-failure` or `excess-loss` |
| PASS | 0 | No findings |

#### Scenario: Only admissible comparisons can make performance claims

- **WHEN** a control fails or the reference is inadmissible
- **THEN** the result omits candidate performance claims, gains and outstanding ids but retains independent input defects. A local candidate defect alone does not mask decisions for other usable slots.

#### Scenario: An error and a loss coexist

- **WHEN** two candidate slots are unscored and another hard bit drops from 1 to 0 with zero allowance
- **THEN** the result is INCOMPLETE/3 with both gaps and the separate `hard-breach`, `new-failure` and `excess-loss` findings. Adding an unrelated duplicate makes it INVALID/2 without dropping those findings.

#### Scenario: Neither side has a verdict

- **WHEN** four required slots lack verdicts in both exports
- **THEN** all eight side-specific `missing-verdict` findings remain, the result is INVALID/2, and there are no gains or losses. With an admissible reference and only four candidate gaps the result is INCOMPLETE/3.

#### Scenario: The approved debt improves

- **WHEN** an approved higher-is-better failure improves from 0.70 to 0.75 but still fails its 0.80 predicate and violates no bound
- **THEN** that id is both a gain and outstanding. With no blocker the result is PASS/0. A later excess loss while still failing keeps the id outstanding but cannot be a gain.

### Requirement: Permit only fixed text and reviewed identifiers on every channel

The reporter MUST exclude all untrusted text, printable and nonprinting, instead of quoting or escaping it. The only variable identifiers it may disclose are reviewed slot ids from the protected inventory. An id MUST match exactly 32 lowercase hexadecimal characters. Shape alone is not authority to print a value. These restrictions apply on success and failure to both process streams, JSON, runner commands, annotations and outputs.

#### Scenario: A value looks like an approved id

- **WHEN** an unexpected observation supplies `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa` as an external label or when an unbound manifest introduces it as a slot
- **THEN** neither source grants permission to emit it. Unknown extras use null and the human renderer prints `-`.

#### Scenario: A hostile but printable label

- **WHEN** arbitrary paths, native ids, labels, case text, output, scores, raw errors, hashes, approval ids, secrets, escape sequences, carriage returns or workflow-command text occur in any input
- **THEN** no representation includes those input fields, even escaped, truncated, hashed or embedded in a code. The schema, fixed enums, exit, structure and reviewed ids remain readable.

### Requirement: Publish one closed result schema

A check SHALL serialize exactly `schema`, `status`, `exit`, `findings`, `gains` and `outstanding` in that order. `schema` MUST be `result/2.0`; `status` and `exit` MUST match the verdict table. The three arrays MUST be present even when empty, independently deduplicated and ascending in byte order. Findings MUST sort by side, slot (null first), then code. Evidence order MUST NOT affect the result.

#### Scenario: A finding identifies an affected input

- **WHEN** the result includes a finding
- **THEN** its object contains only `side`, `slot`, `code` in that serialization order. `side` is `candidate`, `control` or `reference`, `slot` is a reviewed id or JSON null, and `code` is a permitted string for that side and scope.
- **AND** `gains` and `outstanding` contain only reviewed ids. Distinct diagnoses for the same id remain separate findings.

#### Scenario: An empty successful result

- **WHEN** a clean comparison has no gains or outstanding failures
- **THEN** the compact payload is exactly `{"schema":"result/2.0","status":"PASS","exit":0,"findings":[],"gains":[],"outstanding":[]}`.

#### Scenario: Deterministic ordering across defects

- **WHEN** two unknown extras produce identical file findings, two distinct summary fields disagree and separate reviewed ids have defects
- **THEN** the result contains one `unexpected` tuple for that side, both distinct summary codes and each distinct id finding. Candidate precedes control and reference. Within each side null precedes every reviewed id. Ordering never follows severity, locale or input position.

### Requirement: Restrict finding codes by side and scope

The following vocabulary and the native summary table are exhaustive. `Export` means either `candidate` or `reference`. `File` means null slot; `id` means the specific reviewed target. A file-level failure MUST NOT be multiplied by the number of slots.

#### Scenario: Select a diagnosis without guessing a slot

- **WHEN** the comparator identifies one of the defects below
- **THEN** it emits the corresponding tuple at the indicated side and scope, separately for each independently supported defect.

| Code | Side and scope | Meaning |
| --- | --- | --- |
| `limit` | Any file | An input, inventory, processing or output budget is exceeded |
| `invalid` | Any file, or export id | Invalid usage, control or evidence, including mixed score and scoring error at an identifiable observation |
| `missing` | Any file, or export id | Absent file or required observation |
| `binding` | Any file | Changed bytes, broken control pins or absent/mismatched candidate treatment and digest binding |
| `provenance` | Export file or id | Untrusted collection provenance or missing slot proof |
| `scorer-mismatch` | Export id | Different scorer or scorer version |
| `revision-mismatch` | Export id | Different case revision |
| `definition-mismatch` | Export id | A changed assertion definition or predicate with a uniquely identifiable target |
| `unsupported` | Export file or identifiable export id | Unsupported native profile, shape or representation |
| `duplicate` | Export id | Multiple observations for one slot |
| `unexpected` | Export file | Observation outside the reviewed inventory |
| `ambiguous` | Export id or file | Multiple possible matches; name each implicated id, or use null without an identifiable group |
| `unscored` | Export id | Explicitly unscored required observation |
| `missing-verdict` | Export id | Required score lacks a native verdict |
| `invalid-score` | Export id | Invalid score type, range or representation |
| `invalid-verdict` | Export id | Invalid or contradictory verdict |
| `exception` | Control id or file | Ineligible exception target, null for an unknown target |
| `unverified-approval` | Control id | Independent approval not established |
| `stale-approval` | Control id | Known approval does not bind the current evidence |
| `unapproved` | Reference id | Noncritical failing reference predicate lacks effective approval |
| `hard-breach` | Export id | Hard failure or bound breach |
| `new-failure` | Candidate id | A passing reference predicate now fails |
| `excess-loss` | Candidate id | Directional loss exceeds the allowed millionths |

#### Scenario: Changed trial versus changed definition

- **WHEN** a new trial displaces a required one without a unique anchor
- **THEN** the candidate gets file-level `unexpected` and `missing` for the displaced id. A predicate change uniquely anchored to the old target instead gives `definition-mismatch` for that id, not a guessed new failure.

#### Scenario: Approval cannot be verified or has gone stale

- **WHEN** an eligible exception lacks independent approval, or the trusted approval binds the previous reference
- **THEN** the control code is `unverified-approval` or `stale-approval` respectively and the reference failure remains `unapproved`. An undeclared target instead gives control `exception` with a null slot.

#### Scenario: The side changes the verdict

- **WHEN** `hard-breach` occurs on the reference rather than the candidate
- **THEN** it invalidates the reference instead of measuring candidate performance. Neither `new-failure` on the reference nor `unapproved` on the candidate is legal.

### Requirement: Distinguish native summary contradictions

The following findings SHALL always identify an export with null slot. Each distinct contradictory scope and kind MUST remain visible. The comparator MUST NOT assign a case or metric summary position to an assertion id, infer a missing score from a sum, or classify an unsupported representation as an arithmetic contradiction.

#### Scenario: A supplied total contradicts native rows

- **WHEN** a reader identifies a contradiction in one of the fields below
- **THEN** the report names the corresponding code on that export without disclosing a native name or value.

| Reader | Contradictory fields | Codes in field order |
| --- | --- | --- |
| Promptfoo | Case named sum, count, weight and grade | `case-sum`, `case-count`, `case-weight`, `case-grade` |
| Promptfoo | Prompt named sum, count, weight and grade | `prompt-sum`, `prompt-count`, `prompt-weight`, `prompt-grade` |
| Promptfoo | Passed and failed assertions | `prompt-assertions-passed`, `prompt-assertions-failed` |
| Promptfoo | Passed, failed and errored tests | `prompt-tests-passed`, `prompt-tests-failed`, `prompt-tests-errors` |
| Promptfoo | Run error count | `run-errors` |
| DeepEval | Score multiset, passes, failures and errors per metric | `metric-scores`, `metric-passed`, `metric-failed`, `metric-errors` |
| Both | Case verdict and run passed and failed totals | `case-verdict`, `run-passed`, `run-failed` |

#### Scenario: Two fields disagree

- **WHEN** Promptfoo's prompt count and weight disagree with the same components, or DeepEval's metric scores and pass count disagree with the same rows
- **THEN** INVALID/2 contains both `prompt-count` and `prompt-weight`, or both `metric-scores` and `metric-passed`. A uniquely supported outstanding failure remains visible for an otherwise admissible reference.

#### Scenario: Errors coexist with contradictory accounting

- **WHEN** the candidate has two unscored Peru slots and the supplied error total is wrong
- **THEN** both id-specific `unscored` findings accompany file-level `prompt-tests-errors` or `metric-errors`. No scoring error becomes a regression.

### Requirement: Render only the canonical decision and evidence

The human format SHALL place `<status> (<exit>)` first, then one `<side> <id-or-dash> <code>` per finding, one `gain <id>` per gain, then one `outstanding <id>` per outstanding failure, in array order. Delimiters within a line are single ASCII spaces. It MUST NOT add empty sections, numeric operands, reasons copied from data, a second verdict or a mode footer.

#### Scenario: One bit fails three tests

- **WHEN** a candidate has only `hard-breach`, `new-failure` and `excess-loss` at reviewed id `0000000000000000000000000000000a`
- **THEN** the first line is `REGRESSION (1)` and the next three lines each start `candidate 0000000000000000000000000000000a `, ending in `excess-loss`, `hard-breach` and `new-failure` in that order.

#### Scenario: No blockers

- **WHEN** the only evidence is a gain and an outstanding id
- **THEN** `PASS (0)` precedes the `gain` and `outstanding` lines. Without either array entry, only `PASS (0)` and LF appear.

### Requirement: Bound the complete serialized result

The compact UTF-8 JSON payload MUST be at most 262,144 bytes, excluding the single transport LF. Apply the cap to the complete canonical result before human formatting, annotations or runner transport. Every surface MUST replace overflow with one fixed limit result, never truncate, sample, split or issue a partial result.

#### Scenario: Overflow replaces all evidence

- **WHEN** the complete result exceeds the cap
- **THEN** every surface uses exactly `{"schema":"result/2.0","status":"INVALID","exit":2,"findings":[{"side":"control","slot":null,"code":"limit"}],"gains":[],"outstanding":[]}` as its decision.

#### Scenario: Byte boundary

- **WHEN** the compact payload is exactly 262,144 bytes
- **THEN** this limit accepts it. At 262,145 bytes the result is only the fixed INVALID/2 limit result, even if the first ten findings would fit.

#### Scenario: A small human result would fit

- **WHEN** compact JSON exceeds the cap while human rendering would not
- **THEN** the human report is `INVALID (2)\ncontrol - limit\n` with LF separators, never the larger decision in another format.

### Requirement: Reject malformed or contradictory results at consumption

Consumers MUST reject absent, malformed, over-budget or open-ended results, wrong types or versions, illegal tuples, unsorted or duplicate entries, invalid ids, more than 512 distinct ids across all arrays, or disagreement among findings, status, declared exit and observed exit. No findings requires PASS/0. Rejection MUST NOT authorize success or expose the payload. Format validation does not prove origin or confer authority on ids.

#### Scenario: The id budget spans all arrays

- **WHEN** the union of non-null finding slots, gains and outstanding ids has 512 members and the same id appears in more than one array
- **THEN** the id limit permits that overlap. Adding a 513th distinct id in any array invalidates the whole result, even if each array alone has fewer than 512 ids and the payload fits the byte cap.

#### Scenario: Plausible status with missing evidence fields

- **WHEN** a payload omits `outstanding`, adds an extra message, supplies `"0"` for an exit, uses an uppercase id or puts `metric-errors` on a slot
- **THEN** each change independently invalidates the payload, even if its exit text appears successful.

#### Scenario: A producer lies about success

- **WHEN** a report claims PASS/0 with one finding, claims REGRESSION/1 despite an invalid control or announces PASS/0 but exits 2
- **THEN** the consumer rejects it rather than trusting a status string, taking the last line or inferring success from the lack of annotations.

## REMOVED Requirements

### Requirement: Summarize all findings and choose a single verdict

**Reason**: The old advisory default and strict priority gave measured loss precedence over incomplete evidence.
**Migration**: Consumers MUST use the mandatory decision for all findings, not infer success from the absence of a mode switch.

#### Scenario: Regression no longer outranks a gap

- **WHEN** a candidate has a verified loss and an independent missing verdict
- **THEN** the result includes both and exits 3, not 1 or 0.

### Requirement: Delimit data and make nonprinting text visible

**Reason**: Delimiting or escaping a value still discloses it.
**Migration**: The reporter MUST omit arbitrary input data, even from diagnostic prose.

#### Scenario: An invalid field contains an object

- **WHEN** a reader rejects a weight supplied as a JSON object
- **THEN** the report includes neither the object nor its quoted or escaped serialization.

### Requirement: Report run failures against a readable baseline

**Reason**: A readable file alone does not prove an admissible reference.
**Migration**: Checks MUST identify defects by side and preserve independent evidence.

#### Scenario: Both files are absent

- **WHEN** independent lookups establish that both exports are missing
- **THEN** both file findings appear and the reference defect gives INVALID/2.

### Requirement: Render a check in baseline context

**Reason**: Paths, dates and baseline values cannot appear in this closed report.
**Migration**: Callers MUST supply review context separately from the decision.

#### Scenario: A report is moved

- **WHEN** a candidate with the same verified bytes has a different filename
- **THEN** the new path is not part of the result.

### Requirement: Separate finding lines from notes and summary

**Reason**: The new report has no free-form notes or trailing summary.
**Migration**: Readers SHALL use the status and three evidence arrays.

#### Scenario: A gain is not a blocker

- **WHEN** there is one gain and no findings
- **THEN** the result is PASS/0, not a note count or advisory verdict.

### Requirement: Explain findings and notes with their actual operands

**Reason**: Raw operands would disclose protected or untrusted data.
**Migration**: Reviewers MUST resolve a reported id in the protected inventory and inspect the bound files locally.

#### Scenario: An exact decimal changes a decision

- **WHEN** an assertion exceeds its allowance by one millionth
- **THEN** `excess-loss` identifies the affected id without printing either operand.

### Requirement: Describe score and sample losses

**Reason**: Changes in means and sample counts cannot explain assertion membership or verdicts.
**Migration**: The reporter MUST separate coverage gaps from per-slot loss.

#### Scenario: Same aggregate, different members

- **WHEN** an undeclared observation replaces a required one
- **THEN** the result names `unexpected` and `missing`, not a sample-count delta.

### Requirement: Format numbers and count nouns

**Reason**: The check prints no score operands, proportions or prose counts.
**Migration**: Consumers MUST use the integer exit and arrays directly.

#### Scenario: Several findings at one id

- **WHEN** the same id has three findings
- **THEN** all three appear without a formatted number of affected assertions.

### Requirement: Advise about small drops only at zero tolerance

**Reason**: A reviewed integer allowance replaces tolerance advice.
**Migration**: Checks MUST compare trend against policy without suggesting a new allowance.

#### Scenario: Equal loss and allowance

- **WHEN** loss equals the allowed millionths and no other decision fails
- **THEN** the result passes without a warning or proposed policy change.

### Requirement: Distinguish possible noise from a verdict

**Reason**: The comparator does not assess noise, significance or retries.
**Migration**: Reports MUST contain only supported decisions and evidence.

#### Scenario: A small hard failure

- **WHEN** the raw score breaches a bound despite rounding to the same trend operand
- **THEN** the result retains `hard-breach`, not a noise advisory.

### Requirement: Print the verdict and the effect of strict mode

**Reason**: No advisory or strict variant exists.
**Migration**: All consumers MUST honor the same status and exit without a mode footer.

#### Scenario: A measured failure

- **WHEN** a comparison has only an excess loss
- **THEN** it reports REGRESSION/1 without an opt-in reminder.

### Requirement: Show what the reader could use

**Reason**: `show` no longer exposes a partial inventory.
**Migration**: Consumers MUST use verified `check` or inspect protected evidence directly.

#### Scenario: A file contains an unsupported subset

- **WHEN** a user requests `show`
- **THEN** the CLI gives usage failure, not a list of usable metrics.

### Requirement: Separate show notes from whole-file refusal

**Reason**: `show` no longer has a report format.
**Migration**: The CLI MUST reject the obsolete verb uniformly.

#### Scenario: No input disclosure through show

- **WHEN** `show` names a private missing path
- **THEN** no path-specific refusal or reader notes appear.

### Requirement: Explain record decisions and preview refused replacements

**Reason**: Record prepares a new policy proposal without comparing against active state.
**Migration**: A refused record MUST give fixed text and exit 2.

#### Scenario: The proposal destination exists

- **WHEN** a record cannot exclusively create the proposal
- **THEN** it does not preview or print the existing file.

### Requirement: Preview changes before replacing a baseline

**Reason**: Only a separate human review can install changes.
**Migration**: Reviewers MUST inspect the proposal outside the command.

#### Scenario: A reviewer wants to replace a reference

- **WHEN** the proposed reference differs from the active one
- **THEN** the CLI never presents a destructive replacement prompt or performs a replacement.

### Requirement: Report successful writes and findings they replace

**Reason**: Creating a proposal is not approval or evidence of success.
**Migration**: A successful record MUST print only `PROPOSED` and LF.

#### Scenario: A failing reference has a proposed policy

- **WHEN** proposal creation succeeds before verification
- **THEN** the response is neither PASS nor a list of waived findings.

### Requirement: List findings against the previous baseline

**Reason**: Proposal creation does not authorize retrospective grading.
**Migration**: Users MUST run a distinct verified check to assess changes.

#### Scenario: An earlier policy exists

- **WHEN** a proposal is created beside an active policy
- **THEN** no earlier finding or `replaced:` line appears.

### Requirement: Select printable code points

**Reason**: Even printable producer text is excluded.
**Migration**: The reporter MUST select fields by authority and schema, not by Unicode category.

#### Scenario: A plain ASCII secret

- **WHEN** the producer's label consists only of printable letters
- **THEN** its text remains absent.

### Requirement: Escape nonprinting characters and command markers

**Reason**: Escaped untrusted text can still leak sensitive data.
**Migration**: Every channel MUST omit the text rather than transform it.

#### Scenario: A label includes terminal controls

- **WHEN** a label contains an ANSI escape and a newline
- **THEN** neither literal nor escaped label appears.

### Requirement: Preserve visible text as untrusted data

**Reason**: This result is not a transcript of arbitrary data.
**Migration**: Integrations MUST consume only the closed result from a trusted check.

#### Scenario: A report tries to supply a verdict in a label

- **WHEN** an input embeds the text `PASS (0)` in a failed observation
- **THEN** it cannot create an extra verdict line or change the status.
