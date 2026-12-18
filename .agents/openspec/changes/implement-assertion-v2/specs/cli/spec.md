# CLI Specification Delta

## Purpose

Check a saved candidate against one protected reference, or prepare a policy for review. Neither operation runs an evaluation.

## MODIFIED Requirements

### Requirement: Entry point and version

The package and standalone executables SHALL pass the tokens after the script name to `command`. They SHALL accept `--version` and `--help` only as the entire argument list. Both MUST exit 0 on stdout with empty stderr and no input file access.

#### Scenario: Version without a run

- **WHEN** the only argument is `--version` in an empty directory
- **THEN** the 2.0.0 executable prints `2.0.0` followed by LF, without a banner or schema number.

#### Scenario: No global options or implicit help

- **WHEN** the sole token is `--help`
- **THEN** the executable prints fixed help for the supported invocations. No arguments, `help`, `check --help`, `--version extra`, `--strict check run.json` and `constructor run.json` are usage errors, not implicit help.

### Requirement: Match standalone options to the verb

`--treatment` MUST take a separate value exactly once. `--json` MUST be a single trailing switch on `check` only. The parser SHALL reject all other options, including `--baseline`, `--strict`, `--replace`, `--tolerance`, `--reverse`, `--trust` and overrides of the working directory or any control or proof path.

#### Scenario: A known option on the wrong verb

- **WHEN** `record reference.json --treatment good --json` runs
- **THEN** it exits 2 without preparing a policy. Repeating `--treatment` or supplying `--json false` on a check likewise fails usage.

### Requirement: Recognize path tokens and flag boundaries

File and treatment operands MUST be nonblank and MUST NOT start with `-`. The parser SHALL take a supported path literally. It MUST NOT interpret a separator `--`, stdin shorthand, short options, `--name=value` or combined switches.

#### Scenario: An option-looking path needs a path prefix

- **WHEN** the file token is `-run.json`, `-` or `--` instead of `./-run.json`
- **THEN** parsing fails before a read. The prefixed token identifies a local path.

#### Scenario: Switches do not take boolean arguments

- **WHEN** the arguments are `check run.json --treatment worse --json false`
- **THEN** the extra operand fails usage with exit 2 and a structured failure, not human output.

#### Scenario: Missing value disguised as a flag

- **WHEN** `check run.json --treatment --json` runs
- **THEN** the CLI refuses the invocation rather than selecting a treatment named `--json`.

### Requirement: Make an unsuccessful record explicit

`record` MUST fail with exit 2 and a fixed refusal, never `PROPOSED`, if any required read, decode, plan validation or proposal write fails. It MUST NOT print a comparison decision, underlying exception, path or operand.

#### Scenario: A refusal does not imply a replacement

- **WHEN** `rules.json` is missing or omits a required rule
- **THEN** recording fails before creation, even with readable reference bytes. No implicit defaults or existing policy rules fill the gap. No active policy is replaced.

### Requirement: Preserve read failures and reader refusals

`check` SHALL retain independently supported problems on each side. A missing file (`ENOENT`) MUST give file-level `missing`, a resource overflow `limit`, and other read or decode failures `invalid`. A decoded but unsupported native export MUST give `unsupported`. Missing control or reference input is INVALID/2. Only an absent candidate file with no invalidity is INCOMPLETE/3. An existing candidate with no matching protected receipt MUST NOT be treated as absent.

#### Scenario: Neither export exists

- **WHEN** valid controls name an absent reference and the caller names an absent candidate
- **THEN** both sides report file-level `missing`, exit is 2 and no per-slot absences are invented.

#### Scenario: Missing input and rejected content are distinct

- **WHEN** the candidate is absent, unreadable, empty, an authenticated aggregate-only export or a readable report without a matching candidate binding
- **THEN** the respective problem is `missing`, `invalid`, `invalid`, `unsupported` or `binding`, never a passing empty comparison.

### Requirement: Classify unexpected processing exceptions

A caught processing failure MUST fail closed with exit 2. `check` SHALL provide a bounded `invalid` result, in JSON when requested. `record` SHALL refuse. Neither path SHALL include thrown text, stack traces or uncontrolled identifiers. This requirement does not turn process termination or stream failures into domain findings.

#### Scenario: Reader raises an unexpected exception

- **WHEN** a reader throws a `RangeError` containing producer text
- **THEN** the check fails INVALID/2 without the message or a partial success report. The same processing error during record preparation gives a refusal without a write.

## ADDED Requirements

### Requirement: Accept one file before its named treatment

The CLI MUST accept exactly these case-sensitive command forms in the order shown, in addition to standalone help and version:

- `evals-baseline check <candidate-file> --treatment <name> [--json]`
- `evals-baseline record <reference-file> --treatment <name>`

The caller MUST supply one file and the expected treatment, not a reader, suite, second file or direction.

#### Scenario: Path is a single argument

- **WHEN** the arguments are `check "two words.json" --treatment worse --json`
- **THEN** the CLI checks one file named `two words.json` for the protected invocation's treatment `worse`; a second file, reordered options or an omitted name gives usage exit 2.

### Requirement: Read controls only from the protected working directory

`check` MUST use `manifest.json`, `policy.json` and `evals-trust.json` in the protected process working directory. Only the trusted `referenceFile` in that trust anchor may select the reference there. `record` MUST use `manifest.json` and the explicit rule array in `rules.json` there. Relative paths SHALL resolve from the process working directory, not from a report directory, script directory or environment variable.

#### Scenario: A protected check receives untrusted bytes

- **WHEN** a job accepts candidate bytes from an untrusted producer
- **THEN** the launcher must independently protect the code, directory, controls, receipt and review history, arguments and environment. The candidate does not select the expected treatment.

#### Scenario: A report brings its own policy

- **WHEN** `check runs/candidate.json --treatment worse` finds a second policy, manifest and trust file next to the report
- **THEN** only the working-directory controls apply. No environment value, embedded claim or supplied digest can redirect or bypass verification.

#### Scenario: No trusted reference path

- **WHEN** a trust file is absent or its reference filename is not admissible
- **THEN** the check fails INVALID/2 without following a candidate-supplied reference path or guessing a default.

### Requirement: Refuse malformed commands before reading inputs

The command MUST reject malformed invocations with exit 2 before reading, hashing, comparing or writing any input or proposal. It SHALL NOT fall back to a 1.x command, implicit record, advisory mode or alternative engine.

#### Scenario: Wrong verb and unreadable input

- **WHEN** `show absent.json`, `check absent.json --strict` or `record absent.json --replace` runs
- **THEN** the result is a usage error, not a missing file diagnosis. No proposal appears.

### Requirement: Return fixed usage text or a structured check failure

Except for `check` with a standalone `--json` token, a usage error SHALL print fixed usage text on stderr only. A malformed `check` requesting `--json` MUST instead return the compact `result/2.0` INVALID/2 failure with only `control`, null slot, `invalid` and empty gain and outstanding lists on stdout. Neither path SHALL repeat caller text.

#### Scenario: A machine consumer receives a usage failure

- **WHEN** `check --json` runs without a path or treatment
- **THEN** stdout contains one LF-terminated JSON failure and stderr is empty. Bare `check` instead emits only usage on stderr, with the same exit 2.

### Requirement: Apply mandatory precedence in both check formats

`check` SHALL read and compare without writing any file. It MUST return the reporting decision in descending precedence: INVALID/2, INCOMPLETE/3, REGRESSION/1, PASS/0. Human and JSON formats MUST NOT change that decision. Only PASS succeeds.

#### Scenario: Independent regression and evidence gap

- **WHEN** Kenya regresses and Peru is unscored with otherwise valid evidence
- **THEN** both formats retain the supported losses and gaps and exit 3. Adding an independent duplicate changes the exit to 2, not 1.

#### Scenario: A passing check has outstanding work

- **WHEN** the only unresolved check is an unchanged, independently approved noncritical failure
- **THEN** the command exits 0 and reports its id as outstanding without changing the policy or approval.

### Requirement: Refuse failed proposal writes without filesystem details

The CLI SHALL distinguish failure from successful creation without exposing filesystem codes or messages. An existing destination, permission error or failed write MUST NOT be reported as a completed proposal or installation.

#### Scenario: Creation is denied

- **WHEN** creation returns `EEXIST` or `EACCES`, or writing returns `ENOSPC`
- **THEN** the command exits 2 without claiming success, replacing an existing file or installing a policy.

### Requirement: Return ready-to-write strings and a numeric exit

`command(argv)` SHALL return `{stdout, stderr, exit}`. The stream values MUST be strings, empty when unused, otherwise terminated with one LF per line. The shared `check(candidatePath, treatment)` MUST return the structured result before formatting. Terminal wrappers MUST NOT reinterpret the result or add another LF.

#### Scenario: JSON crosses a process boundary

- **WHEN** a valid invocation checks a missing candidate against otherwise valid evidence with `--json`
- **THEN** the command returns exit 3, a single compact JSON line ending in LF on stdout and empty stderr. The process emits the same bytes and exit.

### Requirement: Snapshot bounded local files before use

The CLI and Action MUST use only local regular files. They SHALL reject network locations and nonregular inputs, including directories and pipes, without fetching data or blocking on a pipe. They MUST bound allocation and actual reads, detect overflow rather than truncate, and use one immutable byte snapshot per input for hashing, decoding, verification and comparison. Limits apply separately to each native export (8,388,608 bytes) and control file (1,048,576 bytes, including rules).

#### Scenario: Independent byte limits

- **WHEN** each native file is exactly 8 MiB and each control is exactly 1 MiB
- **THEN** size alone permits all of them. One extra byte in any file gives `limit` for that input even if every other file is smaller.

#### Scenario: File grows or is replaced

- **WHEN** the observed size was acceptable but the read would exceed the cap
- **THEN** the reader refuses the file rather than comparing its prefix. Replacing a path after capture cannot change the bytes examined under the captured digest.

#### Scenario: A nonregular operand

- **WHEN** an operand is a URL, network share, directory or FIFO
- **THEN** it yields `invalid` without a network request or waiting for a writer.

### Requirement: Decode unambiguous bounded JSON

Every input MUST be valid UTF-8 and exactly one JSON value. The decoder MUST reject duplicate decoded object keys anywhere and retain exact decimal tokens without coercion or binary rounding. Per file it SHALL allow at most 32 nested containers, 100,000 values, 64 bytes per number token and an absolute written exponent of 64. The manifest MUST fit 512 slots across both arrays. Overflow is `limit`; malformed data is `invalid`.

#### Scenario: Depth and value boundaries

- **WHEN** a file reaches 32 nested arrays or objects, counting a root container as one, or exactly 100,000 values, counting every scalar and container once including the root but excluding object keys
- **THEN** that limit permits it. A 33rd container or value 100,001 independently fails, even in unused native metadata.

#### Scenario: Numeric budget before conversion

- **WHEN** a valid numeric token has 64 bytes or an exponent of `64` or `-64`
- **THEN** that limit permits it. A 65-byte token, `1e65` or `1e-65` fails before decimal expansion, rounding or native arithmetic.

#### Scenario: Inventory is shared

- **WHEN** the manifest has 511 required slots and one diagnostic
- **THEN** the inventory fits; adding one more diagnostic breaches the cap even when it never occurs in a report.

#### Scenario: Conflicting JSON cannot hide evidence

- **WHEN** an object contains both `"id"` and `"\u0069d"`, even with identical values, or the file has malformed UTF-8 or trailing non-whitespace
- **THEN** decoding fails without selecting a winning value, replacing bad bytes or processing a partial document.

### Requirement: Prepare a new policy without approving it

`record` MUST read the reference, manifest and explicit rules, validate the plan, preserve exact numbers and bind the exact manifest and reference bytes by SHA-256. It MUST exclusively create `policy.proposed.json` in the working directory with the reference treatment and empty exceptions. Only successful creation SHALL print `PROPOSED` followed by LF on stdout, with exit 0 and empty stderr.

#### Scenario: First proposal

- **WHEN** `record reference.json --treatment initial` runs with a valid plan and no existing proposal
- **THEN** the new policy binds those exact file bytes and treatment `initial`. Its sole write is a proposal. It does not certify the reference, grant approval, create trust, update `policy.json` or promote any input.

#### Scenario: Repeating record is not permission to replace

- **WHEN** the same invocation runs again, even against byte-identical files, or another writer has already created the destination
- **THEN** exclusive creation fails with exit 2 and leaves the existing proposal and all active controls unchanged.

## REMOVED Requirements

### Requirement: One run path and verb-specific options

**Reason**: Free option order conflicts with the literal treatment grammar.
**Migration**: Callers MUST place the file first and `--treatment` second.

#### Scenario: No implicit path selection

- **WHEN** a caller moves `--treatment worse` before the file
- **THEN** the CLI refuses the reordered arguments.

### Requirement: Resolve the baseline path and read local files

**Reason**: A selectable baseline would bypass the protected controls.
**Migration**: Callers MUST supply a nonblank operand and provision the fixed working-directory files.

#### Scenario: No path fallback

- **WHEN** a caller supplies an empty operand or any `--baseline` value
- **THEN** the CLI fails usage instead of selecting a default baseline.

### Requirement: Usage errors take precedence over file access

**Reason**: The old first-error scan echoed option text and always suppressed stdout.
**Migration**: The CLI MUST still reject bad arguments before file access, using the selected safe error format.

#### Scenario: Unknown option and bad arity

- **WHEN** a caller supplies `check a b --bad --replace`
- **THEN** only fixed usage appears on stderr and neither path is opened.

### Requirement: Usage diagnostics and exact syntax

**Reason**: The old usage text advertised removed commands and repeated user input.
**Migration**: Clients MUST handle fixed usage or a structured failure for `check` requesting `--json`.

#### Scenario: Repetition does not disclose a value

- **WHEN** a repeated `--treatment` lacks a second value before `--json`
- **THEN** the check returns a structured usage failure without naming either option or value.

### Requirement: Check status depends on findings, not report length

**Reason**: The old mode let a known regression outrank incomplete evidence.
**Migration**: Consumers MUST distinguish invalidity, missing evidence and regression in that order.

#### Scenario: Evidence is incomplete

- **WHEN** a new failure coexists with an unscored required candidate
- **THEN** both diagnoses appear and exit 3 wins over 1.

### Requirement: Surface a coded write failure

**Reason**: Reporting the raw destination or system error leaks data.
**Migration**: Callers MUST treat the fixed refusal and exit 2 as a failed proposal.

#### Scenario: The filesystem rejects a write

- **WHEN** the write returns `ENOENT`
- **THEN** neither the destination nor that error code appears.

### Requirement: Separate command outcomes from terminal transport

**Reason**: An advisory list of rendered failure lines cannot represent the structured result.
**Migration**: Wrappers MUST use `command` for the streams and exit; adapters consume the shared structured check.

#### Scenario: No line parsing

- **WHEN** a candidate has an excess loss
- **THEN** the CLI returns exit 1 and the Action can consume the decision without parsing the human lines.

### Requirement: Decimal tolerance syntax

**Reason**: One tolerance cannot express reviewed per-slot direction, bounds and loss.
**Migration**: Use explicit rules with integer `allowedLoss` in millionths; the CLI MUST reject `--tolerance`.

#### Scenario: No global allowance

- **WHEN** a caller appends `--tolerance 0` to a valid record command
- **THEN** the CLI exits 2 and creates no proposal.

### Requirement: Check reads the baseline first

**Reason**: A single early failure masked independent evidence defects.
**Migration**: Checks MUST preserve independent diagnoses from protected controls and both exports, without following untrusted reference paths.

#### Scenario: A bad policy does not hide an absent file

- **WHEN** the policy is malformed and the candidate path is missing
- **THEN** the check reports both defects and exits 2.

### Requirement: Keep the baseline details when examining the run

**Reason**: Dated aggregate context is not a protected assertion identity.
**Migration**: Consumers MUST use the result side, reviewed slot and reason code, not a baseline banner.

#### Scenario: A missing candidate has no date context

- **WHEN** the reference is admissible but no candidate file exists
- **THEN** the human report identifies `candidate - missing`, not the reference path or date.

### Requirement: Keep advisory and strict summaries identical on success

**Reason**: The gate has no advisory or strict mode.
**Migration**: Callers MUST use the same mandatory exit policy for every check.

#### Scenario: Defaults block a regression

- **WHEN** a candidate incurs only a new failure
- **THEN** the command exits 1 without an opt-in switch.

### Requirement: Show inspects the reader result without comparison

**Reason**: A partial aggregate inspection cannot establish admissibility.
**Migration**: Callers MUST inspect the reviewed files directly and use `check` for a verified decision.

#### Scenario: No unverified preview

- **WHEN** a caller requests `show` for a valid export
- **THEN** the executable refuses the verb without printing scores.

### Requirement: Report show refusals without a check summary

**Reason**: No `show` command remains.
**Migration**: `show` MUST give usage exit 2, not an inspection report.

#### Scenario: Unreadable input to an obsolete verb

- **WHEN** `show` names a malformed report
- **THEN** the command does not read the report or print reader diagnostics.

### Requirement: Record checks the run before the destination

**Reason**: Preparing a proposal does not verify the reference or select usable aggregates.
**Migration**: Users MUST prepare explicit rules and verify the reviewed reference separately.

#### Scenario: A proposal is not verification

- **WHEN** the CLI successfully prepares a proposal before approval evidence exists
- **THEN** it prints `PROPOSED`, not PASS.

### Requirement: Distinguish refused metrics from an unreadable run

**Reason**: Recording a partial accepted metric set would silently shrink coverage.
**Migration**: The plan MUST cover every required slot; verification diagnoses missing or inadmissible evidence.

#### Scenario: No partial plan

- **WHEN** the rule list covers only seven of eight required slots
- **THEN** record refuses the plan instead of guarding seven.

### Requirement: Record preserves prior decisions unless replacement is allowed

**Reason**: The CLI never replaces a baseline.
**Migration**: Reviewers MUST promote policy and approvals outside this command. `--replace` is a usage error.

#### Scenario: No override

- **WHEN** a user supplies `--replace` with an existing policy
- **THEN** the active policy and approvals remain unchanged.

### Requirement: Decide whether a candidate needs writing

**Reason**: Comparing an existing baseline to skip a write is not exclusive creation.
**Migration**: A proposal destination MUST be new even when content would be unchanged.

#### Scenario: An identical draft exists

- **WHEN** a second record would yield identical bytes
- **THEN** it fails rather than reporting `unchanged`.

### Requirement: Report replaced findings only after writing

**Reason**: There is no replacement path or accepted regression preview.
**Migration**: Callers MUST use a separate verified check, not a record transcript, to assess losses.

#### Scenario: A recorded reference differs from the active one

- **WHEN** a user prepares a proposal for a different reference
- **THEN** the command prints no `replaced:` findings and never implies consent.
