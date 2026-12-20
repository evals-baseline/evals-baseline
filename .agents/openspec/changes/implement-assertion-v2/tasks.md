# Tasks

[Historical local verification](verification.md) · [Current candidate evidence](release-readiness.md) · [Resume on another machine](resume.md)

## 1. Scope and red tests

- [x] 1.1 Record the owner's decision, study limits, protected deployment, breaking contract and non-goals in the proposal and design. Keep previous findings historical.
- [x] 1.2 Specify changes for all eight capabilities and gather primary-source guidance for examples and accessible documentation.
- [x] 1.3 Add failing tests before implementation. The original CLI rejected `--treatment` in both readers' public checks and lacked the v2 JSON decoder for the decision and precision tests.

## 2. Trusted inputs and one decision

- [x] 2.1 Bound regular-file reads and JSON parsing; reject duplicate keys, invalid bytes and numeric/resource overflow. Prove exact predicates and millionth rounding at both signs.
- [x] 2.2 Validate closed controls, independent collection receipts, immutable approval tuples and explicit proposal recording. Exercise substitution, changed reviews, unsupported controls and identity drift.
- [x] 2.3 Extract Promptfoo components and reconcile case, prompt and run summaries, with negative specimens for malformed grades, errors and weighting.
- [x] 2.4 Extract DeepEval single-turn metrics and reconcile verdicts, multisets and counts, with negative specimens for missing verdicts, score/error contradictions and unsupported shapes.
- [x] 2.5 Match reviewed slots on both sides and adjudicate only unambiguous evidence. Cover repeats, hidden exchanges, bad references, diagnostics, combined failures, gains and outstanding exceptions.
- [x] 2.6 Close result codes, ordering, privacy and size bounds. Exercise malformed consumer inputs, conflicting exits and status precedence.

## 3. Product and guidance

- [x] 3.1 Replace the 1.x CLI, Action, package and standalone entry points. Remove old aggregate code and flags, not independent build, disclosure or safety checks.
- [x] 3.2 Regenerate reviewed public examples, vectors and reproducible distribution. Verify installed and copied programs and Action agreement against independent expectations.
- [x] 3.3 Update README, user guides and contributor guidance. Publish measured examples with denominators, input provenance and trust limits. Exercise documented commands, Markdown and navigation.

## 4. Evidence

- [x] 4.1 Run the repository checks, including reproducibility, guards and parity, and record actual results and residual limitations. No publication, release, cost study or production trust claim.
- [x] 4.2 Verify OpenSpec strictly, check parsed requirements and scenarios against the change files, and leave the completed change ready for owner review rather than auto-archiving it.

## 5. Publication readiness checks

- [x] 5.1 Run fresh Promptfoo 0.125.1 evaluations for clean, regressed and genuinely throwing scorers. Compare unedited exports and independently observed receipts with predictions.
- [x] 5.2 Run fresh DeepEval 4.3.3 single-turn evaluations for clean, regressed and genuinely throwing metrics. Check actual exports, observed receipts and any collection failure separately.
- [x] 5.3 Challenge both readers with missing, malformed, duplicated, ambiguous or manipulated reports, altered controls and diagnostic errors. Check for false passes, missing findings and disclosures.
- [x] 5.4 Measure comparison latency and peak memory at increasing suite sizes. Report units, repetitions, resource ceilings and behavior at the boundaries.
- [x] 5.5 Have independent readers set up unfamiliar projects from public guides alone. Record commands, outcomes, missing instructions and any assistance needed.
- [x] 5.6 Trace two offline npm packs to source bytes. Verify contents, permissions, license, metadata, lockfile, integrity, installed CLI, examples and standalone digests.
- [x] 5.7 Exercise both CLIs and readers on macOS, including the Node.js 22.0.0 floor and current 22, 24 and 26 lines. Record exact runtime versions and decisions.
- [x] 5.8 Exercise both CLIs and readers on Linux with Node.js 22, 24 and 26. Distinguish local processes or containers from hosted CI.
- [x] 5.9 Exercise both CLIs and readers on Windows with a real Windows runtime. Check installation, paths, output bytes and exits. [Hosted evidence](release-readiness.md#hosted-windows-and-release-matrix).
- [x] 5.10 Rehearse release wording and consistent full commit pins in a disposable guide set. Exercise links, examples and guards, including mixed or shortened pins.
- [x] 5.11 Exercise the local Node 24 Action and documented consumer for all four decisions, output failures, annotation limits and missing, skipped, cancelled, malformed or conflicting results.
- [x] 5.12 Inspect CI and release triggers, permissions, version and commit checks, matrix dependencies and staging order. Identify paths that could stage before verification.
- [x] 5.13 Check actual registry versions, distribution tags, available provenance, repository refs and workflow runs read-only. Separate older artifacts from evidence for this candidate.
- [x] 5.14 After the corrections below, rerun local tests, build checks, parity and guards. Record the GO or NO-GO decision with measured results, unresolved defects and missing evidence.
- [x] 5.15 Start with failing Promptfoo cases on both sides. Reject protected scorer throws attributed solely to a provider outage with no scored component as INVALID/2 for required and diagnostic slots. Preserve outages without claims and genuine scorer throws.
- [x] 5.16 Test the documented deployment gate against false approvals and Linux launch failures. Require completed success, PASS/0 and a valid matching result. Handle the full 262,144-byte result without passing it in a single environment variable or argument.
- [x] 5.17 Reproduce the guide cutover failures. Accept coherent unreleased templates and simulated released guides with one full commit pin and the exact package version. Reject mixed states, short or conflicting pins and wrong registry versions. Keep the live guides unreleased.
- [x] 5.18 Demonstrate the missing release dependency. Require the entire Node.js 22, 24 and 26 verification matrix on the same commit before staging. Test that absent, failed, skipped or cancelled jobs cannot authorize staging.

## 6. Release prerequisites

The verification below applies to the [reviewed candidate C](release-readiness.md#reviewed-pin-and-candidate). Gates 6.5–6.8 and human approval remain pending. The completed gates do not authorize a release.

- [x] 6.1 Verify release-ready documentation and guards together against a real reviewed v2 pin. Confirm package instructions, Action references, standalone downloads and links resolve to the intended artifacts.
- [x] 6.2 Obtain independent review of the exact final commit on main. Reproduce the source, bundles and package from a clean checkout and match their digests to reviewed bytes.
- [x] 6.3 Require successful hosted Ubuntu CI on that commit for Node.js 22, 24 and 26 before staging. Verify that a missing or failed matrix job blocks staging.
- [x] 6.4 Prove on a protected hosted runner that only a completed, successful Action with consistent PASS/0 and valid result permits downstream work. Missing, skipped, cancelled, malformed, conflicting and non-pass cases must block it. The proof used a read-only marker, not deployment.
- [ ] 6.5 Confirm npm name rights and package existence before configuring trust. If the package does not exist, require a separate owner decision on first creation and provenance: first staging creates a public placeholder. A 404 proves neither availability nor ownership.
- [ ] 6.6 Verify the configured npm trusted publisher and staging permission through independent configuration review and a real non-tag OIDC rehearsal on the reviewed workflow and commit. Confirm no package was staged. Token exchange alone does not prove staging permission.
- [ ] 6.7 Before manual publication approval, independently match the staged version, tarball integrity and signed provenance to the approved commit and workflow. Require a separate owner decision with two-factor authentication.
- [ ] 6.8 Only after separately authorized publication, obtain approval for public smoke checks. Install the exact registry version in a clean consumer, verify integrity and provenance, and exercise both readers and the pinned hosted Action against known outcomes.
