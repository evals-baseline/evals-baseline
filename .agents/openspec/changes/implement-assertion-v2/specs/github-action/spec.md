# GitHub Action Specification Delta

## Purpose

Run only the offline assertion check in a protected job. Expose its decision without turning report content into runner commands.

## MODIFIED Requirements

### Requirement: Invoke only the shared check command

The Action SHALL invoke the same in-process `check(candidatePath, treatment)` as both CLIs. It MUST use the same protected working-directory `manifest.json`, `policy.json`, `evals-trust.json`, trusted reference filename, snapshot, limits, receipt verification and assertion decisions. It MUST NOT use a shell, run a producer, generate controls, record or promote a policy, fetch credentials, call a network service or post a comment.

#### Scenario: A candidate provides its own controls

- **WHEN** a report directory includes a policy and a receipt of its own
- **THEN** the Action still uses only the protected working-directory controls. A missing protected policy is INVALID/2, not permission to bootstrap one.

#### Scenario: The workflow provides the run only

- **WHEN** the workflow supplies a candidate path but omits its intended treatment
- **THEN** the Action rejects the invocation before reading the report. It cannot infer the protected treatment from the run.

#### Scenario: The evaluation step failed

- **WHEN** an earlier evaluation exits unsuccessfully under the default success condition
- **THEN** the runner skips the Action. An explicit `if: always()` can run it but cannot undo that failure or supply missing evidence.

### Requirement: Translate input strings to literal arguments

Each runner input SHALL represent one value. Absent, empty or whitespace-only input MUST cause failure with exit 2 before checking files. The adapter MUST NOT split paths at spaces, interpret globbing or shell syntax, or turn a filename into a command or option. It MUST NOT echo a rejected value.

#### Scenario: Whitespace, embedded spaces and strict spelling

- **WHEN** the candidate is `runs/new result.json`, the treatment is `worse` and the runner environment also contains `INPUT_STRICT=false`
- **THEN** the path remains a single literal argument, and the obsolete variable cannot change the check. An all-whitespace required input fails.

#### Scenario: A filename looks like a flag

- **WHEN** the runner supplies `two words.json` or `--strict` as a candidate filename
- **THEN** the adapter treats each as one literal filename, not two operands or a change of mode.

#### Scenario: Required input is missing at the adapter

- **WHEN** either input is absent or contains only whitespace, even with a valid other input
- **THEN** the step fails with exit 2, without running a check, exposing input text or publishing a successful check result.

### Requirement: Use the command's check result and exit policy

Before publishing `status`, `exit-code` and `result`, the Action MUST validate all of `result/2.0`: schema, size, at most 512 distinct ids across arrays, tuple legality, ordering, array shapes and agreement of findings, status and exit. It SHALL preserve INVALID/2 over INCOMPLETE/3 over REGRESSION/1 over PASS/0 regardless of annotations. Only PASS succeeds. Absent, malformed, oversized or inconsistent results MUST fail closed with exit 2 and no decision outputs.

#### Scenario: A missing baseline is not a missing argument

- **WHEN** both required inputs are supplied but the protected working directory lacks `policy.json`
- **THEN** the Action reports a control-level `missing` result with INVALID/2, not an adapter usage failure or a request to record in CI.

#### Scenario: A missing candidate is not a missing argument

- **WHEN** a nonblank candidate path names an absent file with otherwise valid controls and reference
- **THEN** the step fails INCOMPLETE/3 with `candidate`, null slot, `missing`. A present file lacking its protected binding instead fails INVALID/2.

#### Scenario: Several blockers coexist

- **WHEN** one required slot regresses, another lacks a verdict and a third is duplicated
- **THEN** the step fails INVALID/2 with all supported findings. Without the duplicate it fails INCOMPLETE/3; with only the regression it fails REGRESSION/1.

#### Scenario: No visible annotations

- **WHEN** the runner displays no annotations for an INCOMPLETE/3 result
- **THEN** the Action still exits 3. A PASS/0 with only gains or reviewed outstanding failures still succeeds.

#### Scenario: An apparently successful result is malformed

- **WHEN** the result is absent, exceeds the byte budget, carries 513 distinct ids across arrays, has an extra key, claims PASS with a blocker or disagrees with the reported exit
- **THEN** the Action fails without publishing any of `status`, `exit-code` or `result`, or emitting commands from its fields.

### Requirement: Keep workflow trust separate from report safety

The workflow MUST protect the executable, working directory, controls, collection, review history, invocation, environment and output destination. In real CI each check MUST pin one candidate receipt for that collection and select the expected treatment independently. Only candidate report bytes may come from an untrusted producer. The check SHALL use local files. Its only permitted write is the runner output append.

#### Scenario: A job pins only the Action

- **WHEN** a job uses a full 40-character commit SHA but loads controls, launcher code or a newly computed receipt from an untrusted pull-request checkout
- **THEN** it does not meet the trust boundary. A hash supplied with the report is not independent collection evidence. The job must instead supply protected controls and invocation separately.

#### Scenario: A path goes outside the workspace

- **WHEN** a protected caller selects a relative path, including one outside the checkout, or an absolute local path
- **THEN** the check applies local-file restrictions and resolves relative paths from the process working directory, not `GITHUB_WORKSPACE`. A path or symlink outside the checkout is not protected by a workspace sandbox.

#### Scenario: A label contains a plain-language instruction

- **WHEN** report text says to ignore a failed check or approve a new reference
- **THEN** the Action omits that text entirely, not merely as escaped syntax. The runner still needs a protected source of controls.

#### Scenario: A workflow chooses its baseline and runtime

- **WHEN** a protected job checks out reviewed files using `contents: read` with credential persistence disabled
- **THEN** the Action needs no token input, repository write permission, producer installation or connection to GitHub's API.

## ADDED Requirements

### Requirement: Require candidate and treatment on Node 24

The repository root `action.yml` SHALL declare a `node24` JavaScript Action with `runs.main: dist/action.mjs`, exactly two required inputs `candidate` and `treatment` with no defaults, and exactly three outputs `status`, `exit-code` and `result`. It MUST NOT offer any command selector or control input. The entry point SHALL read `INPUT_CANDIDATE` and `INPUT_TREATMENT` from the runner environment.

#### Scenario: A workflow selects the v2 Action

- **WHEN** a caller uses the Action with `candidate: runs/new result.json` and `treatment: worse`
- **THEN** the runner supplies one literal candidate path and one expected treatment. There is no `run-file`, `baseline`, `strict`, reader, rule, proof, approval or `record` input.

### Requirement: Cap annotations independently of the complete result

The Action MUST emit `::error::` annotations for the first ten findings in canonical order, one per finding, with only the permitted side, reviewed slot when present and code. It MUST NOT produce warning annotations or pass annotations for gains and outstanding approvals. On overflow it MUST print one fixed omission notice after the tenth error. This limit MUST NOT change the decision or the `result` output.

#### Scenario: At the display limit

- **WHEN** there are exactly ten findings
- **THEN** exactly ten errors appear without an omission notice. For eleven, only the first ten appear, then one fixed omission notice. The result still carries all eleven findings.

#### Scenario: A report attempts workflow-command injection

- **WHEN** untrusted fields contain `%`, newlines, `::error::`, `::stop-commands::` or instructions to a reviewer
- **THEN** no annotation or other runner text reveals them or executes a command. No annotation property is derived from a path, label or raw error.

### Requirement: Append the complete validated decision

For each completed valid check with a nonempty `GITHUB_OUTPUT`, the Action MUST append three single-line entries, `status=<status>`, `exit-code=<decimal exit>` and `result=<compact JSON>`, each followed by LF. It MUST preserve earlier entries. The result MUST match CLI JSON without its transport LF, including every finding, gain and outstanding id. A failed output append MUST fail the step without exposing filesystem details.

#### Scenario: Non-pass has machine-readable evidence

- **WHEN** a verified candidate produces twelve regression findings and the output file already has an entry
- **THEN** the old entry remains, the new entries report `status=REGRESSION`, `exit-code=1` and the complete twelve-finding result, and the step exits 1.

#### Scenario: Successful result has no finding count

- **WHEN** an otherwise clean comparison has one approved failure outstanding
- **THEN** the three outputs report `PASS`, `0` and the result containing that id. No separate `findings` output or error annotation appears.

#### Scenario: Output transport unavailable

- **WHEN** `GITHUB_OUTPUT` is absent or empty
- **THEN** the adapter preserves the check exit and annotations without writing a file. If a configured destination instead rejects the append, even an otherwise passing step fails without printing the destination.

### Requirement: Make the protected workflow visible in the Action guide

`docs/github-action.md` MUST show a check-only job with an immutable Action pin or an explicit prerelease substitution, protected working directory and controls, independent receipt for one candidate, literal inputs, least privilege and downstream use of all three outputs. It SHALL distinguish acquisition and evaluation from offline checking, preserve failures and explain the self-hosted runner minimum of 2.327.1 for Node 24. The adapter does not enforce that floor.

#### Scenario: An evaluator uses a nonzero failed-test exit

- **WHEN** the guide discusses Promptfoo exiting 100 on failed tests
- **THEN** it identifies `PROMPTFOO_FAILED_TEST_EXIT_CODE: '0'` as an evaluation-step setting only, explains skipped steps and prior failures, and does not turn collection errors, missing reports or a non-PASS decision into success.

#### Scenario: A pull request supplies the candidate

- **WHEN** a reader follows the guide for untrusted changes
- **THEN** the workflow never runs pull-request code in the protected check job or derives proof by hashing its untrusted submission. The guide distinguishes locally pre-reviewed demo treatments from one pinned CI collection.

### Requirement: Require a verified PASS before downstream work

The guide MUST make downstream work explicitly depend on a successful protected comparison and validation of all three outputs. Both `outcome` and `conclusion` of the completed comparison step MUST be `success`. Only exact `status` text `PASS`, exact `exit-code` text `0` and a matching complete compact `result/2.0` may pass. The example SHALL demonstrate the dependency without deploying or granting deployment permission.

#### Scenario: A completed comparison permits the next job

- **WHEN** the protected comparison and its output validation succeed
- **THEN** the example's downstream job depends explicitly on the successful gate through `needs`. It cannot proceed on a reporting step alone. Local replay demonstrates the decision logic, not GitHub-hosted execution, transport or runner security.

#### Scenario: A successful conclusion hides a failed comparison

- **WHEN** the comparison is missing, skipped, cancelled or failed, including a failed `outcome` masked by `continue-on-error`
- **THEN** neither a successful `conclusion` alone nor plausible outputs permit downstream work. Missing, skipped, cancelled or failed validation also denies permission.

#### Scenario: A success label contradicts another output

- **WHEN** an output is missing, the status differs in case, the exit is `00` or the result reports a non-PASS status, a nonzero exit or any finding
- **THEN** each discrepancy independently blocks the next job. Loose equality, an empty annotation list or a successful process alone cannot grant permission.

#### Scenario: A payload resembles a complete result

- **WHEN** the guide validates the success payload
- **THEN** it requires the exact compact object in canonical order: `schema` equal to `result/2.0`, `status` equal to `PASS`, numeric `exit` equal to 0, empty `findings`, then `gains` and `outstanding` arrays. Malformed JSON, missing, duplicate or extra keys, wrong types and noncanonical serialization fail.

#### Scenario: A gain remains outstanding

- **WHEN** the same reviewed id appears in both `gains` and `outstanding`
- **THEN** the overlap is permitted. Each array separately contains strictly ascending, distinct 32-character lowercase hexadecimal ids. The union may contain 512 distinct ids, not 513, even when each array fits separately.

#### Scenario: A failure payload is too large for an environment variable

- **WHEN** a non-PASS result fits the reporting byte cap but exceeds Linux's per-string process limit
- **THEN** the example never expands that payload into a process environment or command argument, avoiding `E2BIG`. Only a bounded success candidate reaches validation through environment variables, never shell source. Failure or absent transport cannot become permission to proceed.

## REMOVED Requirements

### Requirement: Check-only runner entry point

**Reason**: The old metadata accepted a run, optional baseline and mode but no expected treatment.
**Migration**: Workflows MUST provide both `candidate` and `treatment` to the check-only Action.

#### Scenario: Old input names are not aliases

- **WHEN** only `INPUT_RUN-FILE` names the candidate
- **THEN** the missing `INPUT_CANDIDATE` fails at the adapter.

### Requirement: Annotate findings in report order with independent limits

**Reason**: Advisory and strict warning budgets do not apply to mandatory verdicts.
**Migration**: Consumers MUST use `result` for complete findings, not count the capped error annotations.

#### Scenario: No second annotation budget

- **WHEN** a decision has more than ten findings and outstanding ids
- **THEN** the Action emits ten errors and one omission notice, not additional warnings.

### Requirement: Prioritize strict findings by outcome

**Reason**: The single assertion gate has no advisory mode or strict switch.
**Migration**: Consumers MUST rely on the shared status and exit rather than mapping old finding names to severity.

#### Scenario: No opt-in to blocking

- **WHEN** the candidate newly fails a required predicate with no other defect
- **THEN** the Action exits 1 without `strict`.

### Requirement: Fence the report separately from workflow commands

**Reason**: The adapter no longer forwards arbitrary human report data into workflow logs.
**Migration**: The adapter MUST expose only fixed, validated output and commands. Consumers read `result` rather than extracting fenced text.

#### Scenario: Clean comparison

- **WHEN** the check has no findings
- **THEN** consumers can read the decision without a report fence, random token or banner.

### Requirement: Escape workflow command properties and data separately

**Reason**: Escaping arbitrary producer text would still disclose it.
**Migration**: The adapter MUST use the closed reporting vocabulary and reviewed ids only, never raw text even when encoded.

#### Scenario: A printable instruction

- **WHEN** a label contains a readable instruction without control characters
- **THEN** the adapter omits it rather than displaying an escaped or quoted copy.

### Requirement: Append the full finding count after a check

**Reason**: A count cannot distinguish invalid evidence, missing evidence and measured loss.
**Migration**: Consumers MUST read `status`, `exit-code` and `result`; any count comes from the full `findings` array.

#### Scenario: Same count, different action

- **WHEN** one comparison has one missing candidate slot and another one excess loss
- **THEN** their outputs distinguish INCOMPLETE/3 from REGRESSION/1 even though each contains one finding.
