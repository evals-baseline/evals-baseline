# evals-baseline spec map

## Local assertion comparison

The owner approved `implement-assertion-v2` as a breaking replacement. This checkout contains [package 2.0.0](../../../package.json), not evidence of a release. In the [change store](../changes/), open `implement-assertion-v2` for `proposal.md`, `design.md`, `tasks.md` and the eight `specs/<capability>/spec.md` deltas. Read additions, replacements and removals alongside the corresponding main requirements. Check the source and independent expectations before claiming coverage.

**Before archive, all eight main specs still describe 1.x.** Their Purpose and Evidence by requirement sections intentionally refer to the [historical revision](#historical-evidence). The first column below opens those main specs. The other columns point to the local 2.x implementation and selected tests.

| Capability (1.x spec) | Local 2.x responsibility | Start with these cases |
| --- | --- | --- |
| [CLI](cli/spec.md) | [Commands](../../../src/command.mjs), [local files](../../../src/files.mjs) and [bounded JSON](../../../src/json.mjs) | [Arguments and effects](../../../test/cli-v2.test.mjs), [input limits](../../../test/inputs-v2.test.mjs) |
| [Promptfoo](promptfoo/spec.md) | [Component evidence](../../../src/promptfoo.mjs) and [native accounting](../../../src/promptfoo-totals.mjs) | [Profiles](../../../test/promptfoo-v2.test.mjs), [totals](../../../test/promptfoo-totals-v2.test.mjs) |
| [DeepEval](deepeval/spec.md) | [Single-turn metrics and summaries](../../../src/deepeval.mjs) | [Profiles](../../../test/deepeval-profile-v2.test.mjs), [metrics](../../../test/deepeval-v2.test.mjs) |
| [Baseline](baseline/spec.md) | [Plan](../../../src/controls.mjs), [verification](../../../src/verify.mjs) and [proposal creation](../../../src/record.mjs) | [Proofs](../../../test/controls-proof-v2.test.mjs), [recording](../../../test/controls-record-v2.test.mjs) |
| [Comparison](comparison/spec.md) | [Slot matching](../../../src/match.mjs), [exact numbers](../../../src/decimal.mjs) and [decision](../../../src/compare.mjs) | [Matching](../../../test/match-v2.test.mjs), [decisions](../../../test/decisions-v2.test.mjs), [precision](../../../test/precision-v2.test.mjs) |
| [Reporting](reporting/spec.md) | [Closed result](../../../src/result.mjs) and [human text](../../../src/render.mjs) | [Result validation](../../../test/result-v2.test.mjs), [privacy](../../../test/retained-privacy.test.mjs) |
| [GitHub Action](github-action/spec.md) | [Metadata](../../../action.yml), [runner adapter](../../../build/entries/action-main.mjs) and [output](../../../build/entries/action-lib.mjs) | [Runner](../../../test/surfaces/action.test.mjs), [annotations](../../../test/surfaces/action-annotations.test.mjs) |
| [Distribution](distribution/spec.md) | [Build](../../../build/build.mjs), [parity](../../../build/parity.mjs) and [bundle guards](../../../build/guards.mjs) | [Vectors](../../../test/vectors.test.mjs), [surface parity](../../../test/surfaces/parity.test.mjs), [guard violations](../../../test/surfaces/guards.test.mjs) |

**Shared contract.** The two CLIs support `record` and `check`; the Action checks only. Checking binds `manifest/2.0`, `policy/2.0` and `trust/2.0` to one reference and the expected treatment. The native readers supply observations. Matching and comparison produce one `result/2.0` for every surface. Use the [2.x refusal list](../../../CONTRIBUTING.md#what-this-repository-refuses-permanently) for changes in scope.

**Evidence limits.** Use the [local vectors](../../../fixtures/vectors.json) and [examples](../../../test/examples-v2.test.mjs) for checkout behavior. The [CI](../../../.github/workflows/ci.yml) and [release](../../../.github/workflows/release.yml) workflows describe configuration, not hosted execution, publication or trusted collection.

## Historical evidence

For the aggregate comparator, use a separate unchanged checkout at `a99e0ed5c2309cb95eed53db665bbf0e01ca1726` (package `1.0.0`, specification `1.0`). Resolve all 1.x product source paths, tests, vector IDs and refusal-list references against that revision, including its `CONTRIBUTING.md`. Files at the same paths in this checkout may have different contracts.

The [saved-file replay](../changes/evaluate-assertion-comparison/results.md), [native study](../changes/evaluate-assertion-comparison/native-results.md) and [isolated prototype](../changes/evaluate-assertion-comparison/prototype-results.md) remain frozen. Their **DEFER** decision does not veto the owner's later approval. The [oracle](../changes/evaluate-assertion-comparison/oracle.md) and [trust exercise](../changes/evaluate-assertion-comparison/evidence/native-trust.md) are historical inputs, not proof of current code, deployed custody or producer guarantees. Local drafts are not contract evidence.

## Archive handoff

Only on the owner's explicit request, follow the [archive skill](../../skills/openspec-archive/SKILL.md) for `implement-assertion-v2`. Until then, leave the main specs unsynced.

1. Reconcile all eight deltas. Requirement sync alone does not refresh the preambles. In **each** main spec replace Purpose and Evidence by requirement with the implemented 2.x scope, current source and named tests or vectors for every retained or new requirement. Remove obsolete references, including paths that still exist but changed meaning. Keep the pinned 1.x context here.
2. Update this map's version, table, evidence revision and links to the actual archive location. Update routing in `AGENTS.md` and OpenSpec config. Resolve links from moved artifacts, including the study and contribution-policy references in `documentation-research.md`, relative to their new directory. Keep the original study unchanged.
3. Check both Markdown links and inline paths, symbols and vector IDs against the correct revision. Verify all eight parsed requirement and scenario sets, the active store and archived change. Report remaining evidence gaps separately from validation.

**Local OpenSpec.** Start at the repository root and enter `.agents` (`cd .agents`). Run every `openspec` command from `.agents`, not from the repository root or `.agents/openspec`. Follow the [workspace rules](../../rules/openspec.md) for local settings and the [verification skill](../../skills/openspec-verify/SKILL.md) for checks. Run Git, Node.js and npm from the repository root.
