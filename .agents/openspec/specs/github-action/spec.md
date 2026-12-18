# GitHub Action Specification

## Purpose

The Action checks an existing evaluation run against a baseline. It adds GitHub log commands and a count to the command-line report. It does not run the evaluations, choose a trusted baseline or update it.

### Evidence by requirement

- **Check-only runner entry point** and **Invoke only the shared check command** — Evidence: `build/entries/action-lib.mjs` (`readInputs`, `actionArgv`), `test/surfaces/action.test.mjs`, `test/surfaces/doc-action.test.mjs`, `docs/github-action.md`.
- **Translate input strings to literal arguments** — Evidence: `build/entries/action-lib.mjs`, `test/surfaces/action-lib.test.mjs`, `test/surfaces/action.test.mjs`.
- **Use the command's check result and exit policy** and **Prioritize strict findings by outcome** — Evidence: `src/command.mjs` (`examine`, `runCheck`), `src/render.mjs` (`render`, `strictExitCode`, `exitCodeOfFinding`), `test/exit-codes.test.mjs`, `test/check-unreadable-baseline.test.mjs`, `test/surfaces/action-annotations.test.mjs`.
- **Fence the report separately from workflow commands** — Evidence: `src/printable.mjs` (`datum`, `printable`), `test/surfaces/action.test.mjs`, `test/surfaces/action-annotations.test.mjs`, `test/provenance.test.mjs`, `fixtures/vectors.json` (`S10-hostile-metric-finding`).
- **Escape workflow command properties and data separately** — Evidence: `test/surfaces/action-lib.test.mjs`, `test/surfaces/action-annotations.test.mjs`.
- **Annotate findings in report order with independent limits** — Evidence: `build/entries/action-lib.mjs` (`annotations`, `notShownText`), `test/surfaces/action-annotation-levels.test.mjs`, `test/surfaces/action-annotations.test.mjs`, `test/surfaces/action-lib.test.mjs`.
- **Append the full finding count after a check** — Evidence: `build/entries/action-main.mjs` (`appendFileSync`), `test/surfaces/action.test.mjs`, `test/surfaces/action-annotation-levels.test.mjs`, `fixtures/vectors.json` (`X-usage-no-run-file`, `X-injection-hidden-sentence-check`).
- **Keep workflow trust separate from report safety** — Evidence: `action.yml`, `src/command.mjs` (`defaultIo`), `build/entries/action-main.mjs`, `SECURITY.md`, `docs/github-action.md`, `test/command-files.test.mjs`, `test/surfaces/doc-action.test.mjs`.

## Requirements

### Requirement: Check-only runner entry point

`action.yml` SHALL run `dist/action.mjs` as a JavaScript Action using `node24`. It SHALL declare exactly these inputs and one output, `findings`, a count expressed as a string.

| Input | Required | Default | Runner environment key |
| --- | --- | --- | --- |
| `run-file` | Yes | None | `INPUT_RUN-FILE` |
| `baseline` | No | `evals-baseline.json` | `INPUT_BASELINE` |
| `strict` | No | `false` | `INPUT_STRICT` |

#### Scenario: Runner input names preserve the hyphen

- **WHEN** a job supplies `run-file: results/run.json`
- **THEN** the adapter reads `INPUT_RUN-FILE`, not `INPUT_RUN_FILE`, and the two optional inputs retain their declared defaults.

### Requirement: Invoke only the shared check command

`build/entries/action-main.mjs` SHALL call `cli` from `src/command.mjs` in process. The adapter SHALL expose only `check`, not a command string, reader selector, tolerance override, token or baseline writer.

#### Scenario: The workflow provides the run only

- **WHEN** the job checks out the repository and supplies `run-file: results/run.json`
- **THEN** the Action checks `results/run.json` against `evals-baseline.json` in the working directory, without strict mode
- **AND** the runner uses the Action runtime even if an earlier step selected Node 22 for the evaluation tool.

#### Scenario: The evaluation step failed

- **WHEN** an earlier evaluation exits unsuccessfully and the workflow uses normal success conditions
- **THEN** the Action does not run automatically to rescue that step.
- **AND** if the workflow uses `if: always()` and the Action runs, its exit status does not undo the earlier failure.

`docs/github-action.md` describes `PROMPTFOO_FAILED_TEST_EXIT_CODE: '0'` for the **Promptfoo step** when failed tests would otherwise exit 100. It is not an Action setting. The guide identifies runner 2.327.1 or later for self-hosted use; the adapter does not check the runner version.

### Requirement: Translate input strings to literal arguments

`readInputs` SHALL trim each input and treat an absent value as empty. Only the trimmed string `true` SHALL select strict mode. `actionArgv` SHALL start with `check`, append a nonempty run path, append `--baseline` and its path for a nonempty baseline, then append `--strict` if selected. `asPath` SHALL prefix a path starting with `-` with `./` before command parsing. No shell splits or expands either path.

#### Scenario: Whitespace, embedded spaces and strict spelling

- **WHEN** the input strings are `"  my run.json  "`, `"  "` and `" true "` for run, baseline and strict respectively
- **THEN** the arguments are `["check", "my run.json", "--strict"]` and the command uses its default baseline.
- **AND** replacing `" true "` with `"TRUE"`, `"True"`, `"yes"` or `"1"` omits `--strict` rather than rejecting the invocation.

#### Scenario: A filename looks like a flag

- **WHEN** `run-file` is `--strict`, `baseline` is `-b.json` and `strict` is false
- **THEN** the arguments are `["check", "./--strict", "--baseline", "./-b.json"]`.
- **AND** neither filename changes the verb or enables strict mode.

#### Scenario: Required input is missing at the adapter

- **WHEN** `INPUT_RUN-FILE` is absent, empty or whitespace only, even with strict mode active
- **THEN** the command returns usage exit 2 with diagnostics on stderr and no stdout, command fence, annotation or `findings` output.
- **AND** an existing output file stays untouched, as distinct from a valid check with zero findings.

### Requirement: Use the command's check result and exit policy

The Action SHALL use the same baseline-first read, report, finding lines, failing lines and status as `check`. A supplied path that cannot be read SHALL produce a finding, not a missing-argument error. Without strict mode, a completed check SHALL exit 0 even if comparison was impossible.

#### Scenario: A missing baseline is not a missing argument

- **WHEN** the job names a nonexistent baseline and omits strict mode
- **THEN** the Action returns a `no-baseline` finding with exit 0, not the usage status 2.

### Requirement: Prioritize strict findings by outcome

Strict mode SHALL apply these priorities, highest first:

| Findings present | Strict exit |
| --- | --- |
| Any `missing-metric`, `below-baseline` or `sample-count` | 1 |
| Otherwise any `no-baseline`, `bad-baseline`, `bad-run`, `unreadable-metric` or `internal-error` | 3 |
| Only `cases-changed`, or no findings | 0 |

#### Scenario: Both files are missing

- **WHEN** both nonempty paths name absent files
- **THEN** the check reports `no-baseline` without trying the run, warns and exits 0 by default, or reports an error and exits 3 under strict mode.
- **AND** a present but malformed baseline instead yields `bad-baseline`, still before reading the run.

#### Scenario: An evaluation step did not produce its file

- **WHEN** the baseline is usable but the named run is missing or unreadable
- **THEN** `bad-run` appears in the stdout report, with exit 0 by default or 3 under strict mode.

#### Scenario: A regression coexists with an unreadable metric

- **WHEN** a strict result contains both `below-baseline` and `unreadable-metric` in either order
- **THEN** the status is 1, not 3, and both failing finding lines qualify for error annotations.

### Requirement: Fence the report separately from workflow commands

For nonempty command stdout, `build/entries/action-main.mjs` SHALL emit `::stop-commands::<token>`, the unmodified report lines, then `::<token>::` on stdout. It SHALL generate a fresh token with `randomUUID()` and terminate each line with LF. It SHALL forward command stderr as lines on stderr and issue annotation commands on stdout only after the report fence closes.

#### Scenario: A report contains command-like data

- **WHEN** a metric contains a newline, `::error::` and terminal controls
- **THEN** the report retains the CLI's printable, quoted representation inside the fence, not an additional workflow-command encoding.
- **AND** the closing token matches that invocation's opening token; a second check uses a new token even for identical files.

#### Scenario: No findings

- **WHEN** `S1-promptfoo-same-suite-twice` produces a clean report
- **THEN** the banner, date and no-findings summary still appear inside the fence, with no annotation after it.

### Requirement: Escape workflow command properties and data separately

`annotations` in `build/entries/action-lib.mjs` SHALL pass only the title `evals-baseline` to `workflowCommand` as a property for each warning, error and notice. `workflowCommand` SHALL serialize the properties its caller supplies. `escapeData` SHALL encode `%` as `%25` before encoding CR as `%0D` and LF as `%0A`. `escapeProperty` SHALL additionally encode `:` as `%3A` and `,` as `%2C`. These rules apply to the workflow command, not the fenced copy of the report.

#### Scenario: An apparent escape sequence is literal data

- **WHEN** a warning message is `a%0A:b,c`
- **THEN** the command is `::warning title=evals-baseline::a%250A:b,c`, preserving the literal escape sequence rather than introducing a newline.

#### Scenario: A command helper encodes delimiters

- **WHEN** the helper receives `a:b,c` followed by CR and LF as a property and as data
- **THEN** the property encodes to `a%3Ab%2Cc%0D%0A` and the data encodes to `a:b,c%0D%0A`.
- **AND** a caller can supply a `file` property to `workflowCommand`, but the Action's `annotations` caller supplies neither a file nor a line location.

### Requirement: Annotate findings in report order with independent limits

`annotations` SHALL consider each finding line in order. A line SHALL be an error only when the status is nonzero and the line belongs to `failing`; otherwise it SHALL be a warning. It SHALL emit at most ten of each level, keeping the first ten of each. If it omits any, it SHALL append one notice giving the total omitted and pointing to the full step log. The limits SHALL NOT truncate the report or change the count or status.

#### Scenario: The same drop in warning and strict modes

- **WHEN** the Action checks `S2-promptfoo-one-case-wrong` and its strict counterpart in `fixtures/vectors.json`
- **THEN** the drop gives one warning and exit 0 by default, but one error and exit 1 under strict mode.

#### Scenario: A strict check mixes advisory and failing lines

- **WHEN** `S4-promptfoo-three-cases-strict` reports `cases-changed` alongside sample-count regressions
- **THEN** the case change remains a warning while the regressions are errors, in finding order, with exit 1.
- **AND** `cases-changed` alone remains a warning with exit 0 even under strict mode.

#### Scenario: The limits fill independently

- **WHEN** the annotation helper receives eleven errors and twelve warnings interleaved
- **THEN** it emits ten errors and ten warnings in their original relative order and a final notice reporting three omitted findings.
- **AND** exactly ten of each needs no notice; one omitted line uses the singular `1 finding`.

### Requirement: Append the full finding count after a check

For every completed check with a nonempty `GITHUB_OUTPUT`, the adapter SHALL append `findings=N` followed by LF, where `N` is `outcome.findings.length`. It SHALL count advisory and failing findings, not cases, distinct metrics, notes, the banner, the date, the summary or the overflow notice. It SHALL set `process.exitCode` to the command status after the output step succeeds or is skipped.

#### Scenario: A non-comparison note is the only extra line

- **WHEN** a run-only metric produces a rule 3 note and no finding
- **THEN** the Action appends `findings=0` without replacing earlier output lines or emitting an annotation.

#### Scenario: The step fails with a report

- **WHEN** twelve findings all qualify as errors and the step exits 1
- **THEN** the output is `findings=12`, not ten or eleven.
- **AND** a strict exit 3 for a single missing baseline likewise writes `findings=1`.

#### Scenario: The output destination is absent or invalid

- **WHEN** `GITHUB_OUTPUT` is unset or empty
- **THEN** the report, annotations and status still apply without an output append.
- **AND** if a supplied destination instead rejects the append, the filesystem exception escapes the adapter; it is not a comparison finding or a guaranteed check exit code.

### Requirement: Keep workflow trust separate from report safety

The Action SHALL read the paths supplied to `check` with the runner process's filesystem access. It SHALL NOT fetch credentials, call GitHub, post a pull-request comment, authenticate input files, run the producer or write a baseline. Its explicit file write is the runner output append. The workflow controls the checkout, file paths, output destination and step permissions. Escaping protects log structure, not the truth, confidentiality or intent of the content.

#### Scenario: A workflow chooses its baseline and runtime

- **WHEN** a workflow uses a full 40-character commit SHA for the Action and grants `contents: read` for checkout
- **THEN** the check needs no token input or repository write permission.
- **AND** pinning the Action fixes the code, not the baseline. A change to the checked-out baseline changes the comparison unless the workflow supplies a separately trusted copy.

#### Scenario: A path goes outside the workspace

- **WHEN** a workflow supplies a parent-relative path, an absolute path or a path through a symlink
- **THEN** normal Node filesystem resolution applies, relative to the process working directory for relative paths. The adapter does not enforce workspace containment or rebase paths onto `GITHUB_WORKSPACE`.
- **AND** the `./` prefix for a leading dash prevents flag interpretation, not access outside the checkout.

#### Scenario: A label contains a plain-language instruction

- **WHEN** the run contains a printable instruction inside a metric label
- **THEN** that text can remain visible as quoted data in the report. It is not a trusted instruction to a human or a downstream agent.
