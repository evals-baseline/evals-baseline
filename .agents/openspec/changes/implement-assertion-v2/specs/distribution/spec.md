# Distribution Specification Delta

## Purpose

Ship one offline assertion engine, demonstrate it with saved evidence, and test the actual package entry, standalone copy and check-only Action. A configured workflow is not a published release.

## MODIFIED Requirements

### Requirement: Deliver three entry points with different interfaces

The npm command `evals-baseline` SHALL map to `src/cli.mjs`. The standalone `node dist/evals-baseline.mjs` MUST work without the source tree. Both SHALL support the same `check`, `record`, `--version` and `--help`, including `check` with `--json`. `action.yml` SHALL select `dist/action.mjs` for the same verified check only. All three MUST share one implementation, not a second aggregate engine, migration mode, library API or hand-maintained copy of the rules.

#### Scenario: A consumer chooses an installation

- **WHEN** a consumer acquires either CLI and supplies the protected controls and local reports
- **THEN** either CLI can check them or prepare a new proposal. The Action needs its metadata and bundle, not a prior npm installation, and cannot record.

#### Scenario: The npm file selection differs from the repository

- **WHEN** npm applies the package allowlist
- **THEN** it includes `src` and the registered runnable Promptfoo and DeepEval examples, including each example's required native files and controls, in addition to automatic package metadata, README and license.
- **AND** it excludes `dist`, `action.yml`, the development suites and generators, parity corpus, tests, unrelated fixtures and legacy aggregate baselines.

#### Scenario: A consumer pins a standalone copy

- **WHEN** a consumer obtains the copy and `dist/manifest.json` at the same full commit SHA
- **THEN** the exact script digest can be checked against that manifest. A match ties bytes to the manifest, not to a verified publisher or trusted evaluation.
- **AND** a moving alias, version tag or annotated tag object id is not that immutable commit. A 1.x alias must not select this breaking version.

### Requirement: Keep execution local and independent of evaluation tooling

The package MUST declare Node.js `>=22`, use ECMAScript modules and Node built-ins, and have no third-party runtime or development dependencies. The Action independently selects `node24`. Once acquired, the comparator SHALL require no network, service, account, credentials, telemetry, model, external judge, Promptfoo or DeepEval installation. Its only configuration is the explicit command and protected input contract.

#### Scenario: The evaluator is unavailable

- **WHEN** a supported Node installation has the standalone file, local controls, reference and candidate, but no registry access or producer installation
- **THEN** verification and comparison run locally without regenerating scores. Downloading a copy, npm or npx resolution, provisioning a runner, collecting upstream reports and staging a release are outside the offline guarantee.

#### Scenario: A user invokes a read-only command

- **WHEN** a package, copy or Action check detects a regression
- **THEN** it changes no reference, policy, approval, receipt, report or proposal. The runner output append is separate. Only explicit CLI `record` may create `policy.proposed.json`; it cannot install it.

### Requirement: Separate CLI settings from runner inputs

The CLI SHALL use only its arguments and working-directory files for product settings. The Action SHALL use its two runner inputs and `GITHUB_OUTPUT` for transport. Neither surface MAY take a trust override, fallback control search path or opt-out from the environment.

#### Scenario: The shell also has Action input variables

- **WHEN** a shell sets `INPUT_CANDIDATE`, `INPUT_TREATMENT`, `INPUT_STRICT` or `GITHUB_OUTPUT` and runs the CLI
- **THEN** none supplies a missing argument, redirects verification, changes the exit or causes the CLI to write a runner output.

### Requirement: Preserve command output and bound nondeterminism

`src/cli.mjs` and `build/entries/copy-main.mjs` SHALL pass the tokens after the script name to the shared command, write its stdout and stderr verbatim with their supplied LF terminators and set the returned exit code. They MUST ignore `EPIPE` on either output stream, not arbitrary stream errors. Equal files, invocation and version MUST yield byte-identical command results across these entry points.

#### Scenario: The same check runs a year later

- **WHEN** the checkout entry and the standalone copy receive identical files and arguments a year apart
- **THEN** neither command stream nor the exit changes. No date line, expiry or runtime token appears in either report.

#### Scenario: A reader closes a pipe

- **WHEN** the stdout or stderr reader closes early and writing emits `EPIPE`
- **THEN** neither wrapper replaces the command result with a broken-pipe exception. A different stream error is rethrown. This is not an Action transport guarantee.

#### Scenario: The supported runtime differs from the CI sample

- **WHEN** a consumer compares the engine declaration with the CI matrix
- **THEN** Node 22 is a floor, not a probe or restriction to tested majors. Ubuntu checks do not certify every OS, Node release or self-hosted runner.

### Requirement: Keep comparison decisions independent of the clock

The shared engine MUST NOT depend on the clock, locale, timezone or installation path for the decision, ordering, output or proposal content. It MUST NOT include dates, age, expiry, random tokens or machine paths. The same verified decision MUST underlie both CLI formats and the Action.

#### Scenario: The same drop occurs on different days

- **WHEN** either CLI checks the same `run-worse.json` for treatment `worse` against the same reviewed controls on different days
- **THEN** both runs produce the same findings, bytes in the selected format and exit 1. The Action returns the same structured result.

### Requirement: Generate both bundles from an ordered source set

`build/lib/generate.mjs` SHALL assemble `CONCATENATED_MODULES` in `build/lib/layout.mjs` order, then append `build/entries/copy-main.mjs` for the copy or `build/entries/action-lib.mjs` followed by `build/entries/action-main.mjs` for the Action. `src/cli.mjs` MUST belong to `SOURCE_SET` but not the concatenated modules.

#### Scenario: Both scripts are assembled

- **WHEN** the generator reads the declared modules in dependency order
- **THEN** both scripts include the shared decimal and JSON handling, digests and file access, controls and verification, proposal creation, both native readers, matching, decision, reporting and command handling.
- **AND** each includes its own adapter with no checkout-relative runtime imports. Neither requires hand edits to `dist`.

### Requirement: Identify source and generated bytes separately

`dist/manifest.json` SHALL record separate `package` and `specification` versions, ordered `sourceSet.files`, `sourceSet.sha256` and `generated` SHA-256 digests for both scripts. The generator MUST NOT infer a schema version by parsing a nonexistent CLI banner.

#### Scenario: The release and format have different versions

- **WHEN** `--version` prints `2.0.0` and the schema family is 2.0
- **THEN** the manifest records `package` as `2.0.0` and `specification` as `2.0`, with separate digests for `evals-baseline.mjs` and `action.mjs`.

### Requirement: Distinguish generating files from checking committed files

`build/build.mjs` SHALL resolve repository inputs from its script location and target `dist` by default. It SHALL resolve an explicit `--dist` from the caller's working directory, compare the package version with the shared `--version` command, assemble in scratch space and run Node syntax checks on both scripts before installation. Check mode MUST NOT install or repair files.

#### Scenario: A caller selects an alternate build target

- **WHEN** a maintainer runs the builder from a different working directory with `--dist candidate`
- **THEN** the target is `candidate` under that working directory and the sources still come from the builder's repository.

#### Scenario: Stale version

- **WHEN** the command version disagrees with `package.json`
- **THEN** the build fails before installing either script, even if the existing manifest has matching digests for an older build.

### Requirement: Preserve the origin of fixtures and expected reports

The repository SHALL distinguish checked-in native producer output from deliberately derived, edited and controlled inputs. It MUST retain reproducible derivations and independently specified outcomes for the examples it ships. Public controls SHALL bind the exact example bytes and name the treatments. They illustrate the contract, not independent authentication of a real collection.

#### Scenario: Reproducing upstream examples

- **WHEN** a maintainer traces an original export
- **THEN** the Promptfoo suite selects `promptfoo@0.125.1` with a local agent. The DeepEval suite pins `deepeval==4.3.3` with local tests and metrics; its direction example uses `BiasMetric` with `StubJudge`.
- **AND** upstream generators are not runtime dependencies, checks or judges invoked by comparison. Their timestamps and producer identifiers need not regenerate byte for byte.

#### Scenario: A derived example drifts

- **WHEN** a planted file, controlled exchange, bound control or documented specimen differs from its specified source, derivation or invocation
- **THEN** a repository check detects the discrepancy without installing or rerunning either producer. An edited candidate cannot be presented as native producer evidence.

### Requirement: Maintain self-contained conformance vectors

The checked-in v2 conformance corpus MUST specify its schema version, scope, reproducible generation, measured counts, ordered scenarios and exact input file contents. It SHALL preserve bytes used for bindings, distinguish intentional absence from empty input and deduplicate shared file content by safe key. Input locations MUST NOT depend on a developer's machine, ambient controls or evaluator installation.

#### Scenario: Two checks use one run file

- **WHEN** a human and a JSON vector select the same native report
- **THEN** replay uses the same original bytes for both, not parsed and reserialized equivalents. Changing only whitespace without new receipt evidence changes verification.

### Requirement: Describe replay inputs and expected effects

Each vector SHALL identify a unique case, working directory, literal argument list, selected files, covered behavior, expected stdout and stderr with line endings, exit and exact final writes. The tests MUST compare these with independent expected decisions and file effects, not bless the implementation's current output. They MUST check committed corpus regeneration, coverage, paths and counts.

#### Scenario: A reader replays a vector

- **WHEN** a vector names a candidate path but supplies only the controls and reference
- **THEN** replay leaves the candidate absent. The expected result is file-level `missing`, not an empty file, generated replacement or guessed missing slots.
- **AND** replay interprets relative operands and expected writes from the vector's directory, preserving the exact contents of each expected write. An omitted argument does not name a missing file.

#### Scenario: A generated report would bless a defect in its generator

- **WHEN** regeneration reproduces an incorrect decision or no independent expectation exists for a vector
- **THEN** the suite fails even if both CLIs print identical bytes. A mutation counts only when the intended behavior changes, not when a module cannot load.

#### Scenario: Coverage and portability have different denominators

- **WHEN** one reader and case runs in two formats and three entry points
- **THEN** corpus reporting separates invocations and surface executions from distinct reader/case pairs. Controls and repeated runs do not inflate the number of independent cases.

### Requirement: Select and isolate parity executions

`build/parity.mjs` MUST compare the package entry and isolated copy with saved expectations for every vector. It SHALL run the isolated Action only for checks its inputs can express. It MUST reject empty or malformed input, duplicate ids, unsafe or non-normalized file keys, unusable fields and writes escaping the replay root. Every execution MUST get a fresh directory with only its selected files and a 30-second timeout.

#### Scenario: An invocation has no Action equivalent

- **WHEN** a vector uses `record`, `--version`, `--help`, extra paths, repeated flags or unsupported options
- **THEN** the CLIs still exercise it but parity does not invent Action inputs. A valid check maps its file and named treatment to the runner inputs regardless of CLI report format.

#### Scenario: Defaults must come from the Action metadata

- **WHEN** a required Action input is renamed, given a default or omitted
- **THEN** repository checks reject the mismatch. Neither input has a default. An adapter invocation missing either input fails with exit 2 without a published decision.
- **AND** metadata checks reject duplicate keys and malformed nesting in their supported mapping format. They do not emulate a GitHub runner or general YAML validator.

#### Scenario: Two surfaces execute the same record or check

- **WHEN** one execution writes a proposal
- **THEN** neither another vector nor another surface inherits that write. A supplied out-of-root expected write fails before execution. This harness uses trusted repository input, not a sandbox for arbitrary code.

### Requirement: Run repository checks independently of release staging

`.github/workflows/ci.yml` SHALL accept `push`, `pull_request` and `workflow_call`, use `contents: read`, pin checkout and setup actions to commits, disable checkout credential persistence and run a non-fail-fast matrix on `ubuntu-latest` with Node 22, 24 and 26. Each cell SHALL run, in order, `npm ci`, `npm test` (`node --test`), `node build/build.mjs --check`, `node build/parity.mjs` and `node build/guards.mjs`.

#### Scenario: A pull request changes a generated script

- **WHEN** CI evaluates the pull request
- **THEN** the configured jobs test the checkout and compare committed distribution files rather than installing fresh generated files over them.
- **AND** the jobs use `pull_request`, not `pull_request_target`. They do not stage an npm release or require publishing credentials.

#### Scenario: A maintainer interprets repository checks

- **WHEN** the workflow tests inspect CI text and the documentation tests inspect `README.md`, `CONTRIBUTING.md`, `SECURITY.md` and Markdown under `docs`
- **THEN** these checks constrain the inspected CI rules and documentation examples, pins and transcripts. They do not execute the release workflow, validate every Markdown file in the checkout or enforce a consumer's workflow permissions.

#### Scenario: Release verification calls the same matrix

- **WHEN** a release calls CI rather than relying on a separate push run
- **THEN** the same three cells run the same ordered checks on the caller's commit. No caller secrets, publishing token or `id-token: write` permission pass to CI. Failure of one cell does not cancel its peers.

### Requirement: Check the command package and documentation pins

Repository tests MUST require the `evals-baseline` bin, reject `exports`, `main` and `module`, and match the npm pack list to registered runnable inputs for both readers in both directions. They SHALL require one consistent pin state and matching wording across guides, workflow and download examples. Guides MUST retain local tarball instructions. Any documented registry install MUST select the exact package name and version in `package.json`.

#### Scenario: The bin still works but the package surface changes

- **WHEN** a maintainer adds `main` while keeping `bin.evals-baseline`
- **THEN** the package check fails even if every CLI transcript still works.

#### Scenario: Packed examples and transcripts disagree

- **WHEN** `npm pack --dry-run --json --ignore-scripts` omits an example's native reference, manifest, policy or trust file, or includes an unused fixture
- **THEN** the package check reports that mismatch against actual tarball selection, not just the declaration in `package.json`.

#### Scenario: Simulating filled pins differs from editing the live guide

- **WHEN** the same full 40-character lowercase hexadecimal commit SHA replaces every project pin in a simulation
- **THEN** the live guide must independently satisfy one state: every `evals-baseline` Action reference, workflow use, standalone URL and manifest URL uses `<full-length commit SHA>` with prerelease substitution instructions, or all use one full SHA with matching pinned instructions. Unrelated actions retain their own pins.
- **AND** either state can pass. Mixed states, inconsistent SHAs, shortened hashes, moving aliases, missing references or wording for the other state fail. Consistency does not authenticate a commit, make it available or prove publication.

#### Scenario: A registry example preserves local installation

- **WHEN** maintainers document installation from npm
- **THEN** the registry command names exactly `evals-baseline@2.0.0` for package version `2.0.0`, never a range, tag, bare name or stale version. The README still gives `npm pack --ignore-scripts` and installation from the matching local `.tgz`.
- **AND** availability wording must distinguish a local tarball, a reviewed commit and a published npm version. A filled commit pin does not justify a registry claim. Before publication the checkout and local tarball remain usable without a registry install.

### Requirement: Verify release candidates before npm staging

`.github/workflows/release.yml` SHALL trigger on tag pushes matching `v[0-9]+.[0-9]+.[0-9]+` and manual dispatch. A read-only `candidate` job SHALL check identity on Node 24 with full checkout history on `ubuntu-latest`. Only after it succeeds SHALL `verify` call `./.github/workflows/ci.yml` at the caller's commit. `stage` MUST depend on successful verification of that commit on Node 22, 24 and 26.

#### Scenario: A tag points at an older commit

- **WHEN** the tag name equals `v` plus the checked-out `package.json` version and the commit is an ancestor of `origin/main`
- **THEN** the ancestry test allows the candidate even if it is not the tip of `main`. This proves neither independent review nor permission to publish.
- **AND** a version mismatch or unreachable commit blocks verification and staging. The candidate checkout uses full history, read-only contents access, commit-pinned checkout and setup actions and no persisted credentials.

#### Scenario: A maintainer dispatches the workflow manually

- **WHEN** a manual dispatch selects a tag ref
- **THEN** the same tag checks and real staging path apply. Only a non-tag ref selects the dry-run path. Both paths require the same successful verification matrix.

#### Scenario: A required job does not succeed

- **WHEN** the candidate check, reusable workflow or any one of its three cells fails, is skipped or is cancelled
- **THEN** neither real nor dry-run staging may run. A separate successful push run, a successful Node 24 cell or a check of another revision cannot substitute.
- **AND** candidate and verification jobs have only `contents: read`, no passed or inherited secrets and no publishing token. Only `stage` may request `id-token: write` for npm trusted publishing.

#### Scenario: Staging requires success and matching completion from every cell

- **WHEN** the candidate check succeeds and the reusable CI workflow verifies the candidate on hosted Ubuntu
- **THEN** both staging paths require a successful `verify` result and all three outputs, `node22`, `node24` and `node26`. Each output comes from its own cell after the ordered checks succeed and must equal the candidate `github.sha`.
- **AND** both paths deny staging if a cell is missing even though `verify` is green, any output names another SHA, or `verify` fails despite all three outputs naming the candidate SHA.
- **AND** a hosted proof uses the same condition with a read-only marker job in place of staging. It must observe the marker complete for the positive control and stay skipped for denials, without requesting OIDC or staging or publishing a package. Workflow text and local tests are not hosted observations.

## ADDED Requirements

### Requirement: Verify complete assertion results and bounded Action output across surfaces

Parity SHALL compare exact CLI streams including LF, exit and recursive final file effects against expectations. It SHALL compare Action status, exit, full JSON result, safe ordered annotations, omission behavior and output append with independent expectations. It MUST require both readers, Action-eligible checks for all four decisions, invalid usage and successful proposal creation even if all retained executions agree.

#### Scenario: Shared defect or unexpected write

- **WHEN** every surface agrees on the wrong verdict, loses a diagnosis or leaves an unexpected changed, added or deleted file
- **THEN** parity fails. Before/after file digests measure final effects, not transient changes, unchanged rewrites or arbitrary files elsewhere on the host.

#### Scenario: The display cap does not cap the decision

- **WHEN** an Action check has twelve findings
- **THEN** parity expects ten errors and one omission notice, but all twelve findings in the validated `result`, the correct `status` and matching `exit-code` and process exit. A truncated machine result, unexpected command or missing LF fails.

#### Scenario: Coverage reduced to easy cases

- **WHEN** the corpus drops a reader, an Action-eligible INVALID, INCOMPLETE, REGRESSION or PASS, the usage case or the proposal write
- **THEN** coverage fails rather than treating the remaining agreement as sufficient. Mismatch or refused input exits 1 and command misuse exits 2.
- **AND** these runs exercise the checkout entry and copied scripts under Node, not an installed registry package or a hosted runner.

### Requirement: Make availability and the worked comparison visible

The English README SHALL lead with the check a stable average can hide. It MUST show prerequisites, availability, a runnable checkout example, its intentional failure, the reviewed id mapping and the meaning of each status and exit near the commands. It SHALL use task headings, short instructions, descriptive links and textual outcomes rather than color alone. Prerequisites, trust boundaries and exit meanings MUST stay visible outside collapsed details.

#### Scenario: Choosing a distribution

- **WHEN** a reader compares checkout, npm acquisition, standalone verification and Action use
- **THEN** the README distinguishes the four paths. It does not claim a release, tag, installation, hosted run or provenance on the strength of configuration or local testing alone.

#### Scenario: A new npm package has no configured trusted publisher

- **WHEN** a maintainer assesses availability before first publication
- **THEN** the documented trusted-publisher setup requires an existing package. An authorized first staging can create the public `0.0.0-stage` placeholder without publishing the staged version or its contents.
- **AND** neither a registry lookup failure nor a placeholder proves name rights, a configured publisher or availability of the requested version. Do not assume a placeholder alone suffices to configure trust.

#### Scenario: A reader starts without an evaluator

- **WHEN** a reader has a checkout and Node 22 or later but no provider credentials or producer tools
- **THEN** the README gives a working directory, exact command and matching expected result using saved inputs. It distinguishes a deliberately failing example from an installation error and states what remains unavailable before publication.

#### Scenario: Totals mask an exchange

- **WHEN** the guides demonstrate the controlled Kenya recovery and Peru failure for both readers
- **THEN** they show the before and after assertions, explain why Promptfoo weighted accuracy stays 15/16 and DeepEval accuracy stays 3/4, and map the result's gain and three Peru findings to the reviewed checks. They do not claim that DeepEval used native weights.

### Requirement: Guide readers from native reports to a protected decision

The README MUST link the maintained guides. The guides SHALL cover both pinned producer versions and supported exports, trusted collection and review, explicit slots and rules, proposal creation, manual promotion and exception retirement, output limits, reason codes, check-only CI and troubleshooting. They MUST NOT imply automated promotion or migration from aggregate data.

#### Scenario: A user chooses an export

- **WHEN** a user follows either reader's guide
- **THEN** it shows how to obtain the supported native JSON, where the per-assertion evidence lives, what totals must reconcile and which facts require independent collection. It distinguishes Promptfoo component verdicts from aggregate thresholds, and a full DeepEval single-turn run from a cache or conversational export.
- **AND** the reader can distinguish a saved report from an aggregate summary, unsupported evidence, user-supplied assertion of trust or the comparator's own result.

#### Scenario: A reviewer prepares a reference

- **WHEN** a reader follows the onboarding example
- **THEN** it shows exact-byte receipts and controls, how `record` produces only an unapproved proposal, a numerical rule with direction, units, bound and millionths, and an independently approved noncritical failure. It explains why a fix does not silently retire that approval and why promotion requires fresh review.

#### Scenario: A check fails in CI

- **WHEN** a user looks up PASS/0, REGRESSION/1, INVALID/2 or INCOMPLETE/3
- **THEN** the guide gives a distinct next action, explains how to look up a reviewed id without logging raw content and links the protected Action example. It distinguishes invalid usage from an invalid comparison and does not suggest weakening policy to turn a check green.

#### Scenario: The hosted consumer proof ends at a read-only marker

- **WHEN** a protected hosted workflow exercises the Action and the output validation in the protected example
- **THEN** it must observe the downstream marker complete only after the comparison's `outcome` and `conclusion` are both `success`, exact PASS/0 outputs match a valid complete `result/2.0`, and validation and the gate job succeed.
- **AND** the marker must stay skipped for missing, skipped, cancelled or failed checks, and for malformed, conflicting or non-PASS outputs. A failed or missing validation also leaves it skipped.
- **AND** the marker only logs a test message. The proof grants no deployment permission and performs no deployment. Local replay does not establish the hosted result.

### Requirement: Keep examples and measurements reproducible

Repository checks SHALL exercise registered commands and compare their actual output, exit and files to the published examples. They MUST check documentation links, anchors, guide discoverability, supported syntax, Node minimum, Action metadata, result vocabulary and pins against the product. Published measurements MUST identify versions, corpus, reproduction command, reader-specific denominators, expected decisions and exact diagnoses.

#### Scenario: A published result draws on an earlier study

- **WHEN** a measurement cites historical prototype outcomes, edited inputs, unverified native support or unexecuted cases
- **THEN** it distinguishes each from observations of this implementation.

#### Scenario: The public walkthrough drifts

- **WHEN** a documented check changes one displayed tuple, uses a removed option, links a missing section or omits a required Action input
- **THEN** the corresponding documentation check fails. A new syntax or example requires extending the check, not bypassing it.

#### Scenario: Verdict agrees but evidence differs

- **WHEN** a replay gets INVALID/2 right but misses a separate summary contradiction or outstanding id
- **THEN** the measurement counts a status match but not an exact result match, with the same reader/case denominator. It does not report a producer guarantee, adoption outcome or financial benefit.

## REMOVED Requirements

### Requirement: Check parity outputs, effects and minimum coverage

**Reason**: The old checker expected a fenced report, uncapped annotations and a finding count. It rejected a correct capped display.
**Migration**: Parity MUST compare the complete structured decision separately from the capped display and cover the four mandatory outcomes.

#### Scenario: A correct capped display no longer fails parity

- **WHEN** the expected twelve findings produce ten annotations, one omission notice and all twelve findings in the result
- **THEN** parity accepts that display rather than requiring twelve annotations or an advisory-mode summary.
