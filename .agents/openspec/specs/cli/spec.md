# CLI Specification

## Purpose

`evals-baseline` inspects an existing evaluation run, compares it with a local baseline, or records a baseline. It does not run the suite. [promptfoo](../promptfoo/spec.md) and [deepeval](../deepeval/spec.md) define how the readers recognize and interpret a run. [baseline](../baseline/spec.md) defines the file, tolerance policy and write protocol. [comparison](../comparison/spec.md) defines findings and notes; [reporting](../reporting/spec.md) defines the printed text, escaping and dates.

Examples use the working directory in each vector in `fixtures/vectors.json`. Paths in the command are local to that directory. Each example starts from its own initial files.

### Evidence by requirement

- **Entry point and version** — Evidence: `package.json` (`bin`, `version`), `src/cli.mjs`, `src/command.mjs` (`cli`, `parseArguments`), `src/render.mjs` (`renderVersion`), `test/command-usage.test.mjs`, vectors `X-version` and `X-usage-unknown-verb`.
- **One run path and verb-specific options** — Evidence: `src/command.mjs` (`flagsByVerb`, `parseArguments`, `readFlagValue`, `defaultIo`), `test/command-usage.test.mjs`, `test/command-baseline-file.test.mjs`, `test/command-files.test.mjs`.
  - Also covers **Match standalone options to the verb**, **Recognize path tokens and flag boundaries**, **Resolve the baseline path and read local files**.
- **Decimal tolerance syntax** — Evidence: `src/command.mjs` (`readFlagValue`), `src/quantise.mjs` (`isQuantisable`), `test/command-usage.test.mjs`, `test/command-record-tolerance.test.mjs`, vector `X-usage-tolerance-not-a-number`.
- **Usage errors take precedence over file access** — Evidence: `src/command.mjs` (`flagProblem`, `parseArguments`), `test/command-usage.test.mjs`, vectors `X-usage-no-run-file` and `X-usage-two-run-files`.
  - Also covers **Usage diagnostics and exact syntax**.
- **Check reads the baseline first** — Evidence: `src/command.mjs` (`runCheck`, `examine`), `test/check-unreadable-baseline.test.mjs`, `test/command-check.test.mjs`, vectors `S8-no-baseline-strict`, `S8-missing-run-file`, `S8-other-tool` and `S8-baseline-misspelt-key`.
  - Also covers **Keep the baseline details when examining the run**.
- **Check status depends on findings, not report length** — Evidence: `src/command.mjs` (`runCheck`), `src/render.mjs`, `test/exit-codes.test.mjs`, `test/command-check.test.mjs`, vectors `S4-promptfoo-three-cases-strict`, `S5-deepeval-case-swapped-strict` and `S7-promptfoo-one-case-wrong-a-year-later-strict`.
  - Also covers **Keep advisory and strict summaries identical on success**.
- **Show inspects the reader result without comparison** — Evidence: `src/command.mjs` (`runShow`, `loadRun`), `src/render.mjs`, `test/command-show.test.mjs`, vectors `S9-deepeval-lower-is-better-show` and `S16-promptfoo-show-duplicate-key`.
  - Also covers **Report show refusals without a check summary**.
- **Record checks the run before the destination** — Evidence: `src/command.mjs` (`recordRun`, `refusalReason`), `test/command-record-refusals.test.mjs`, `test/command-record.test.mjs`, vectors `S9-deepeval-score-only-record`, `S13-promptfoo-record-errored-sample`, `S13-deepeval-record-no-cases` and `S13-promptfoo-record-no-named-metric`.
  - Also covers **Distinguish refused metrics from an unreadable run**.
- **Record preserves prior decisions unless replacement is allowed** — Evidence: `src/command.mjs` (`loadPrevious`, `recordRun`, `writeBaseline`), `src/record.mjs`, `test/command-record-replace.test.mjs`, `test/command-record-tolerance.test.mjs`, `test/command-record-version-bump.test.mjs`, `test/record-on-disk.test.mjs`.
  - Also covers **Decide whether a candidate needs writing**, **Make an unsuccessful record explicit**.
- **Report replaced findings only after writing** — Evidence: `src/command.mjs` (`findingsReplaced`, `writeBaseline`), `test/command-record-replace.test.mjs`, `test/command-record-escape.test.mjs`, vectors `S13-promptfoo-record-refused-over-regression` and `S13-promptfoo-record-over-regression`.
  - Also covers **Surface a coded write failure**.
- **Separate command outcomes from terminal transport** — Evidence: `src/cli.mjs`, `src/command.mjs` (`cli`, `readInput`, `attempt`, `runCheck`), `src/describe.mjs` (`describeCannotRead`), `test/command-check.test.mjs`, `test/command-record-escape.test.mjs`, vectors `S11-reader-throws-a-range-error` and `S11-reader-throws-a-range-error-strict`.
  - Also covers **Emit the command result on process streams**, **Preserve read failures and reader refusals**, **Classify unexpected processing exceptions**.

## Requirements

### Requirement: Entry point and version

The executable SHALL pass the arguments after the executable name to `cli`. It SHALL accept `--version` as the entire argument list, print the package and specification versions on one line, and exit 0 without opening files. Otherwise, the first token MUST be exactly `check`, `record` or `show`. There is no help verb or help flag.

#### Scenario: Version without a run

- **WHEN** the only argument is `--version`
- **THEN** stdout is `evals-baseline 1.0.0 (specification 1.0)` followed by LF for this package version
- **AND** stderr is empty.

#### Scenario: No global options or implicit help

- **WHEN** the arguments are empty, `help`, `--help`, `--version extra`, `--strict check run.json` or `constructor run.json`
- **THEN** the command exits 2 with just the usage line on stderr.

### Requirement: One run path and verb-specific options

Each verb SHALL take exactly one positional run path. Options MAY precede or follow it after the verb.

#### Scenario: Option order does not change path selection

- **WHEN** the arguments are `check --strict runs/one.json --baseline saved/base.json`
- **THEN** the command checks `runs/one.json` against `saved/base.json` in strict mode
- **AND** omitting the last two tokens selects `evals-baseline.json`, not `runs/evals-baseline.json`.

### Requirement: Match standalone options to the verb

The parser SHALL recognize only the following options, each at most once, as separate, case-sensitive tokens. Switches consume no value.

| Verb | Options | Purpose |
| --- | --- | --- |
| `check` | `--baseline <path>`, `--strict` | Read and compare; opt into failing exits. |
| `record` | `--baseline <path>`, `--tolerance <n>`, `--replace` | Create or explicitly replace a baseline. |
| `show` | None | Inspect the run without a baseline. |

#### Scenario: A known option on the wrong verb

- **WHEN** the arguments are `check run.json --replace`
- **THEN** the parser refuses `--replace` because it belongs to `record`, not `check`.

### Requirement: Recognize path tokens and flag boundaries

A token starting with `-` is not a positional path. There is no `--` separator, stdin shorthand, short option, `--name=value` syntax or combined switch form. `--baseline` MUST consume the next token and that token MUST NOT start with `-`.

#### Scenario: An option-looking path needs a path prefix

- **WHEN** the arguments are `show -run.json` or `show -- -run.json`
- **THEN** the parser reports an unknown flag for `-run.json` or `--`, respectively
- **AND** `show ./-run.json` instead attempts a file read.

#### Scenario: Switches do not take boolean arguments

- **WHEN** the arguments are `check run.json --strict false`
- **THEN** `false` counts as a second positional path and the command exits 2 with only the usage line.

### Requirement: Resolve the baseline path and read local files

The parser does not trim paths or reject an explicit empty string. Only omission of `--baseline` selects `evals-baseline.json` in the process working directory. The default I/O SHALL read paths as UTF-8 and pass relative paths to the filesystem without rebasing them to the run's directory.

#### Scenario: An explicit empty path is not an omitted option

- **WHEN** `record` receives an empty string as the value of `--baseline`
- **THEN** the parser passes the empty path through instead of substituting `evals-baseline.json`.

### Requirement: Decimal tolerance syntax

`record --tolerance` SHALL require a separate token matching `^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$`. Its JavaScript `Number` value MUST be in the inclusive range 0 to 4000000000. The parser SHALL check the immediate next token as a number even if it looks like a flag. Omitting the option is syntactically valid; whether recording can proceed without it depends on the existing baseline.

#### Scenario: Decimal boundaries

- **WHEN** the numeric token is `0`, `.5`, `5.`, `000.25` or `4000000000`
- **THEN** it passes argument parsing as 0, 0.5, 5, 0.25 or 4000000000, respectively.

#### Scenario: Invalid number before a possible option

- **WHEN** the arguments are `record run.json --tolerance --replace`
- **THEN** the first diagnostic is `evals-baseline: --tolerance needs a number of at least 0, got "--replace"`
- **AND** an empty token, `.`, `-0`, `+1`, `1e3`, `0x10`, `Infinity`, surrounding whitespace and `4000000001` also fail as invalid values.

#### Scenario: No token after the tolerance flag

- **WHEN** the last token of `record run.json --tolerance` has no following value
- **THEN** the first diagnostic ends at `--tolerance needs a number of at least 0` without a `got` clause.

### Requirement: Usage errors take precedence over file access

The parser SHALL reject a missing or unknown verb before scanning any options. For a recognized verb it SHALL scan left to right, checking each flag for recognition, applicability to the verb, repetition and then its value. It SHALL stop at the first problem and check final positional arity only after a successful scan. A usage error MUST exit 2 without file access, writes or stdout, including under `--strict`.

#### Scenario: A specific error wins over bad arity

- **WHEN** the arguments are `check a b --bad --replace`
- **THEN** the command prints `evals-baseline: unknown flag "--bad"` before usage, not an arity or replacement diagnostic
- **AND** `check --help`, `check --version` and `check --baseline=x` also report unknown flags.

### Requirement: Usage diagnostics and exact syntax

A verb or final arity error SHALL print only the following line to stderr. A flag error first prints one line beginning `evals-baseline: ` with the specific problem. The diagnostic examples describe this implementation's wording; the `X-usage-unknown-flag` and `X-usage-tolerance-not-a-number` vectors mark that extra wording as reference-only.

`usage: evals-baseline <check|record|show> <run-file> [--baseline <path>] [--strict] [--tolerance <n>] [--replace]`

#### Scenario: Wrong verb precedes value checks

- **WHEN** the arguments are `show --baseline` or `record run.json --strict`
- **THEN** the respective problems are `--baseline is not a flag of show` and `--strict is not a flag of record`.

#### Scenario: A repeated option precedes its missing value

- **WHEN** the arguments are `check run.json --baseline a --baseline`
- **THEN** the problem is `--baseline given twice`
- **AND** `check run.json --baseline --strict` instead reports `--baseline needs a path`.

### Requirement: Check reads the baseline first

`check` SHALL take the current UTC day from the clock and read the baseline before the run. It MUST NOT write. Only file read exceptions with a string `error.code` count as read failures. Unexpected exceptions during examination yield `internal-error`. Baseline `ENOENT` yields `no-baseline`; another coded read failure or a rejected baseline yields `bad-baseline`. Either stops the check with a path-only header and no date.

#### Scenario: Both paths are missing

- **WHEN** `check absent-run.json --baseline absent-base.json --strict` cannot find the baseline
- **THEN** the only finding is `no-baseline`, the run is not opened, and the command exits 3.

#### Scenario: A bad baseline masks a valid run

- **WHEN** the baseline read fails with `EACCES` or a metric uses `tolerence` instead of `tolerance`
- **THEN** the only finding is `bad-baseline`, identifying the read failure or the rejected key, respectively
- **AND** advisory mode exits 0 without comparing.

### Requirement: Keep the baseline details when examining the run

After loading a valid baseline, `check` SHALL keep its details and date in the report even if the run fails. A coded run read failure, reader refusal or different tool yields `bad-run`. Otherwise it SHALL report the comparison's findings and notes in order.

#### Scenario: A readable baseline does not imply a comparable run

- **WHEN** a DeepEval baseline is checked against a promptfoo run
- **THEN** the report includes the baseline's date and a single `bad-run` explaining both tools and shapes, not one missing finding per metric.

### Requirement: Check status depends on findings, not report length

For valid arguments, advisory `check` SHALL exit 0 even when the check cannot complete. `--strict` SHALL select the exit code from the first matching row below without changing the comparison or finding lines.

| Findings present | Strict exit |
| --- | --- |
| Any `below-baseline`, `missing-metric` or `sample-count` | 1 |
| Otherwise any `no-baseline`, `bad-baseline`, `bad-run`, `unreadable-metric` or `internal-error` | 3 |
| Otherwise | 0 |

#### Scenario: Regression outranks an unreadable metric

- **WHEN** the comparison contains both `sample-count` and `unreadable-metric`
- **THEN** both findings appear in either mode and strict mode exits 1, not 3.

### Requirement: Keep advisory and strict summaries identical on success

The summary SHALL differ between modes only when the strict exit code is nonzero. Dates, notes and `cases-changed` alone never fail a check.

#### Scenario: A different case set alone warns

- **WHEN** `check run-swap.json --strict` in `fixtures/deepeval` changes only the case digest
- **THEN** the command reports one `cases-changed` finding and exits 0
- **AND** `check run-3tests.json --strict` in `fixtures/promptfoo` instead reports `cases-changed` and two `sample-count` findings and exits 1.

### Requirement: Show inspects the reader result without comparison

`show` SHALL read only the run. It SHALL use neither the baseline nor the clock and MUST NOT write. On a readable run it SHALL exit 0 and show the path, tool, version or unknown version, shape, accepted metric count, case count and digest. It SHALL list accepted keys with values and sample counts, then refused metrics and sample errors as notes in reader order. With neither accepted nor refused metrics it SHALL include the tool's no-metric advice.

#### Scenario: Some metrics cannot be read

- **WHEN** `show run-inverted.json` reads the DeepEval fixture
- **THEN** it lists `Accuracy` and `Format` at 1 over four samples each, explains why `Failure rate` cannot be read, and exits 0.

### Requirement: Report show refusals without a check summary

No comparison or check summary applies. A read failure, reader refusal or unexpected processing error SHALL produce a single `show: refused:` line on stdout and exit 3.

#### Scenario: Empty or errored is different from unreadable

- **WHEN** a reader returns zero cases, no accepted metrics or sample errors rather than rejecting the file
- **THEN** `show` still exits 0 and reports the available details
- **AND** for promptfoo `run-unnamed.json` it advises adding `metric: <name>`, whereas a duplicate JSON key causes refusal and exit 3.

### Requirement: Record checks the run before the destination

`record` SHALL be the only writer. It SHALL load the run first. For a readable run it SHALL apply these refusal rules in order, stopping at the first match before reading the destination:

1. Any errored samples: include all reader errors joined by `; ` and ask for a fix and rerun.
2. Zero cases: explain that a baseline would guard nothing.
3. Zero accepted metrics: distinguish all metrics refused from no named promptfoo metric or no DeepEval metric with a valid sample.

#### Scenario: Errors take priority over an empty metric set in a controlled case

- **WHEN** a controlled DeepEval run contains only `Brevity`, with four missing verdicts and no accepted metrics
- **THEN** `record` reports the errored samples rather than an empty metric set and exits 3 without reading a baseline.

#### Scenario: Valid metrics do not cancel sample errors

- **WHEN** `record run-score-only.json` reads the DeepEval fixture with accepted `Accuracy` and `Format` metrics and four missing verdicts for `Brevity`
- **THEN** it reports the `Brevity` errors and exits 3 before reading a baseline or checking tolerances.

### Requirement: Distinguish refused metrics from an unreadable run

These run-content refusals SHALL include notes for any refused metrics. Refused metrics alone MUST NOT prevent recording other accepted metrics. A run file read failure or reader refusal stops the operation before these rules.

#### Scenario: A partial refusal leaves usable metrics

- **WHEN** `record run-inverted.json --baseline fresh.json --tolerance 0` reads the DeepEval fixture and `fresh.json` does not exist
- **THEN** it records `Accuracy` and `Format`, prints a `not recorded` note for `Failure rate`, and exits 0.

### Requirement: Record preserves prior decisions unless replacement is allowed

After the run passes, `record` SHALL read the destination. Only `ENOENT` means a fresh baseline. Other read failures stop recording. If the baseline reader rejects existing content, the refusal SHALL explain that overwriting it would discard tolerances and ask the user to fix or delete it first. `--replace` MUST NOT bypass these checks or the [baseline](../baseline/spec.md) tolerance rules.

#### Scenario: An unreadable baseline wins over a missing tolerance

- **WHEN** `record run-good.json --baseline planted/baseline-other-major.json --replace` runs in `fixtures/promptfoo`
- **THEN** the command refuses the unsupported specification, warns about discarding tolerances and leaves the destination alone
- **AND** an `EACCES` read failure instead reports `cannot read` and the code, not advice to delete a baseline.

### Requirement: Decide whether a candidate needs writing

After resolving tolerances, the command SHALL build a candidate with the current UTC instant. It SHALL return `unchanged` before considering replacement permission, refuse a changed existing baseline without `--replace`, and otherwise attempt one write. An unchanged result or successful write exits 0 and includes any `not recorded` notes.

#### Scenario: Replacement permission is not tolerance consent

- **WHEN** a fresh destination has no stored tolerances and `record` receives `--replace` without `--tolerance`
- **THEN** it refuses the missing tolerances with exit 3, not a usage error
- **AND** an existing equivalent baseline instead returns `unchanged` with its original recording date, even with `--replace`.

### Requirement: Make an unsuccessful record explicit

Every refusal SHALL exit 3 on stdout with `record: refused:`, the reason and `; nothing written`, plus the details for that refusal. No refusal counts as a successful replacement.

#### Scenario: A refusal does not imply a replacement

- **WHEN** `record run-good.json --baseline fresh.json` has no existing baseline or explicit tolerance
- **THEN** it reports the missing tolerance on stdout, ends the refusal line with `; nothing written` and exits 3.

### Requirement: Report replaced findings only after writing

For a permitted replacement, `record` SHALL compare the previous baseline with the run before writing. After a successful write it SHALL print the destination, metric and case counts and source, then any `not recorded` notes, then a `replaced:` block only if the old comparison had findings. The block SHALL contain those findings, including warnings, but not comparison notes. This is evidence of what the old baseline would have reported, not a strict check.

#### Scenario: An explicitly accepted regression

- **WHEN** `record run-worse.json --replace` uses the promptfoo fixture baseline
- **THEN** it writes the new baseline, reports the previous `below-baseline` for `agent :: accuracy` falling from 1 to 0.75, and exits 0
- **AND** without `--replace` it would exit 3 with a preview, not a `replaced:` block.

### Requirement: Surface a coded write failure

A write error with a string code SHALL report `cannot write`, the destination and that code instead of success or a replacement block.

#### Scenario: Failed replacement

- **WHEN** the write fails with `ENOENT` or `ENOSPC`
- **THEN** stdout reports the literal write error code and `nothing written`, with no `wrote` line or replaced findings, and the command exits 3.

### Requirement: Separate command outcomes from terminal transport

`cli(argv, io)` SHALL return `code` and four arrays of lines without terminators: `stdout`, `stderr`, `findings` and `failing`. Only usage errors use stderr. Only `check` populates `findings` and `failing`: the first contains the rendered finding lines, the second excludes `cases-changed` even in advisory mode. Neither includes headers, dates, notes or summaries.

#### Scenario: Advisory mode still exposes failing lines

- **WHEN** `check` returns one `cases-changed` and two `sample-count` findings without `--strict`
- **THEN** `code` is 0, `findings` has all three lines and `failing` has the two sample-count lines
- **AND** a successful `record` that prints previous findings still returns empty `findings` and `failing` arrays.

### Requirement: Emit the command result on process streams

The executable SHALL emit stdout then stderr with one LF per line and set `process.exitCode`. It SHALL ignore `EPIPE` on those output streams and rethrow other stream errors.

#### Scenario: A downstream reader closes its pipe

- **WHEN** an output stream emits an `EPIPE` error
- **THEN** the executable ignores that stream error rather than throwing it.

### Requirement: Preserve read failures and reader refusals

A file read exception carrying a string `code` SHALL identify the path and code, translating `ENOENT` to `not found` except for the special baseline cases above. Reader refusals SHALL retain their file and problem.

#### Scenario: Missing input and rejected content are distinct

- **WHEN** `show absent.json` fails with `ENOENT`
- **THEN** the refusal includes `cannot read "absent.json": not found`, whereas a file containing invalid JSON yields its name and `not JSON`.

### Requirement: Classify unexpected processing exceptions

Unexpected exceptions caught during examination or run processing SHALL become an `internal-error` finding for `check` or a refusal for `show` and `record`. The report uses the escaped error message or stringified thrown value, not a stack trace. This handling does not cover every failure of the process or its streams.

#### Scenario: Reader raises an unexpected exception

- **WHEN** a run reader raises a `RangeError` after a valid baseline has loaded
- **THEN** `check` keeps the baseline details, reports `internal-error` on stdout and exits 0 by default or 3 with `--strict`
- **AND** the same processing failure in `show` or `record` exits 3 without a write.
