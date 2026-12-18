# Design

## Context

The owner approved the [breaking change](proposal.md#why) on the assumption that no existing users need a transition period. This is a product decision, not a finding about adoption, cost or readiness to release.

The frozen study is `evaluate-assertion-comparison` in the OpenSpec change store. Study filenames below are relative to that change. Its 1.x control requires a separate unchanged checkout at `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, not the local 2.0.0 CLI.

In `prototype-results.md` case W02, Kenya recovered and Peru started failing. Promptfoo accuracy stayed at 15/16 and DeepEval accuracy at 3/4. But the guarded 1.x alternative, using one sample per metric, and the paired prototype **both** matched 83/83 primary statuses per reader. The prototype matched the full expected report in only 81/83 Promptfoo and 82/83 DeepEval cases. The study (`results.md`) remains **DEFER** on its own criteria. It did not establish unique protection, lower maintenance cost or enforcement by both producers.

## Goals / Non-Goals

**Goals:** Compare two saved native exports offline against one reviewed plan. Identify every supported loss, gain and known failure by trial. Give the package, standalone CLI and Action the same decision and evidence requirements.

**Non-Goals:** Run evaluations, certify scorer quality, issue credentials, host a review service or promote references. Do not keep a 1.x engine, compatibility mode, automatic converter or reverse comparison. This change does not run another adoption or financial study, publish a package or move a release tag.

## Decisions

### Give each input an independent owner

- **Suite creator:** Define the suite revision, stable subjects, assertions, scorer definitions, trial identifiers and native selectors in `manifest.json`. Supply explicit `rules.json` for recording. Decide which checks matter, what each unit means and how much loss is acceptable. The comparator detects missing required slots even when absent on both sides. It cannot discover a check omitted from the plan and both reports or decide whether a scorer measures the intended behavior.
- **Trusted collector:** Observe the actual execution independently of the candidate. Bind each export's exact bytes, treatment and producer profile to a receipt. For every slot, including diagnostics, attest `id`, `scorer`, `version`, `caseRevision` and `predicateSha256`. Supply `errors` even when empty. A report label, a pinned generator or a digest computed from arbitrary submitted bytes proves none of this.
- **Reviewer:** Protect the reference, `policy.json` and immutable review history independently of the candidate. The offline allow-list `evals-trust.json` pins the manifest and policy hashes, names a local reference file and carries collection receipts and approval records. It is not a signature service. The study's trust exercise (`evidence/native-trust.md`) does not establish production custody.
- **Trusted launcher:** Protect the executable, runtime, environment, working directory, inputs, invocation and Action output channel. Stage only candidate report bytes from the untrusted side at a launcher-chosen path. Never run the gate from a candidate checkout or let it select controls, proof paths or the expected treatment. Pin one candidate receipt for this CI collection so an older valid result cannot be substituted. Multiple distinct named treatments are for local comparisons only.

`check <candidate-file> --treatment <name> [--json]` reads the three fixed controls from that protected directory. Require the exact `schema` values `manifest/2.0`, `policy/2.0` and `trust/2.0`. The trust anchor pins `manifestSha256` and `policySha256`. The policy independently pins `manifestSha256`, `referenceSha256` and `referenceTreatment`. Only `referenceFile` in the trust anchor selects the reference in that directory. Bind each receipt by `sha256`, `treatment` and `profile`, with mandatory `scorers` and `errors` arrays.

Hash and decode each file from the same bounded snapshot, never from separate opens. Whitespace changes the SHA-256 binding. A missing candidate file is incomplete; a present file without matching proof is invalid. Missing controls or reference are invalid. Only a verified manifest can supply public IDs. For an identified slot, distinguish `provenance` from `revision-mismatch`, `definition-mismatch` and `scorer-mismatch`. Never assign a definition mismatch to a guessed slot.

### Pair through the manifest, not through the other report

Each side must independently cover the nonempty required set exactly once. Diagnostics may appear once or not at all; they still count in native summaries. Reject duplicate IDs, identity tuples, selectors, ambiguous observations and extras. The reviewed identity includes case and revision, subject, metric, assertion, predicate digest, trial and scorer/version. Treatment varies independently. A missing trial cannot disappear through an inner join or be replaced by a different trial.

- **Promptfoo 0.125.1, results v3:** Match provider ID and label, test variables and the full component assertion. Reconcile positive weights, grades, sums, counts, verdicts and errors at their native scopes. A case pass does not override a component failure. Use the collector's error record to distinguish a thrown scorer reported as zero from a real failing grade.
- **DeepEval 4.3.3, single-turn:** Match input, expected output and metric name, threshold and strict mode. Reconcile score multisets with multiplicity, counters, errors and case verdicts. Do not infer success from a score without a verdict or turn an error into zero.

Compare structural values independent of object order and equivalent decimal spellings. Repeats need explicit trial data in Promptfoo variables or a DeepEval input suffix such as ` [trial=t2]`. Never pair by position, output or display name alone. Reject unsupported shapes, aggregate-only data, contradictory summaries and genuine scores accompanied by errors. Do not infer missing slots from an unreadable file.

### Make one forward decision per required trial

Use exactly one rule per required slot and none for diagnostics. Require an in-range score and a consistent native Boolean verdict. Apply numeric predicates and mandatory bounds to the original decimal, inclusive minimum for higher-is-better or maximum for lower-is-better. Boolean rules use bits, higher is better, zero allowance, and a minimum of one for hard checks or zero for noncritical checks. Reproduce producer arithmetic only to check native summaries.

For trend, round **each** operand once to the nearest millionth of its declared unit, ties toward positive infinity. Subtract candidate from reference for higher-is-better and reverse the subtraction for lower-is-better. Compare integer millionths: only loss **greater than** the allowance exceeds it. Never round the difference or use binary floats for policy decisions.

Report hard predicate failures or bound violations, pass-to-fail transitions and excess losses independently. A hard bit falling from one to zero produces all three findings. An approved failure that still fails stays outstanding with zero effective loss allowance. A fix or negative loss is a gain, even if an improved score still fails. No gain cancels a finding. This avoids producer-specific singleton transformations and a second run with reversed assumptions.

### Keep the decision separate from presentation

Invalid controls or reference suppress all performance conclusions, not independently observable input defects. Candidate defects do not erase valid comparisons elsewhere. Precedence is `INVALID/2` over `INCOMPLETE/3` over `REGRESSION/1` over `PASS/0`. Only missing, unscored or verdict-less candidate evidence is incomplete. Only `PASS` succeeds.

One Node.js core produces `result/2.0` with exactly `schema`, `status`, `exit`, `findings`, `gains` and `outstanding`. Sort distinct findings bytewise by `side`, `slot` and `code` (null before IDs). Sort and deduplicate each ID list separately. Use null for file-level or unknown identity. Never expose raw errors, paths, labels, prompts, scores or untrusted IDs. Human text and compact LF-terminated JSON render the same result.

Generate the standalone and Node 24 Action from the same logic. The Action requires `candidate` and `treatment`, calls the checker without a shell and validates the result and exit before publishing `status`, `exit-code` and `result`. Show at most ten error annotations and one omission notice without shortening `result`. Fail on any non-pass. Missing inputs or a malformed result fail closed without publishing a decision. Bundle guards scan imports, network access and dynamic code; these source checks are not a sandbox.

## Risks / Trade-offs

- **Custody failure:** A compromised launcher can replace evidence and checker together. Keep collection, approval and launch outside candidate control. The gate cannot detect dishonest scorers, selective reruns or rewritten review history.
- **Producer drift:** Narrow profiles reject unfamiliar exports. Use the study's frozen `oracle.md` for expected outcomes, not product input. Check exact findings as well as status through each entry point. Label edited cases separately from native observations in `native-results.md`; neither proves support for other versions.
- **Resource and privacy limits:** Bound local regular files before allocation and during reads: 8 MiB per export, 1 MiB per control including rules and proposed policy. Reject invalid UTF-8, duplicate decoded JSON keys, depth over 32, over 100,000 values per file, numeric tokens over 64 bytes, absolute exponents over 64 or more than 512 total slots. The same 512-ID budget spans findings, gains and outstanding IDs together. Above 256 KiB of compact UTF-8 result before LF, replace the whole report with a fixed invalid limit result. Never truncate to a partial pass. Creators still own access and retention for raw files.

## Migration Plan

Replace the invocation and controls together for 2.0.0. Collect a fresh native reference and reviewed plan; aggregate baselines cannot recover trial identities. `record <reference-file> --treatment <name>` exclusively creates `policy.proposed.json` with exact manifest and reference hashes and no exceptions. `PROPOSED` is neither verification nor installation.

Reviewers may approve only a failed noncritical required reference slot. Each exception names an immutable review ID independently bound to the slot, predicate, manifest and reference digests. Missing proof is unverified; changed bindings are stale. Neither authorizes the failure. Never rebind a review ID or waive a bound.

Promote the protected reference, policy and receipts together by explicit review. Remove fixed exceptions and obtain fresh approvals for changed bindings. Checking never updates them. Before promotion, recurrence against the same approved failing reference remains outstanding; after promoting the fix, recurrence is a new failure.

To roll back, restore the previous pinned executable, workflow invocation and matching protected input set as one unit. Never fall back to a different comparator on a failed check.
