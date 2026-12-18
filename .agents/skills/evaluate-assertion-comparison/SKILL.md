---
name: "evaluate-assertion-comparison"
description: "Use to interpret the frozen assertion comparison study or replay its 1.x control offline on explicit request. For the local v2 product, use the spec map and OpenSpec verification skill."
---

# Review the historical assertion comparison

Follow [AGENTS.md](../../../AGENTS.md). For local 2.x questions use the [spec map](../../openspec/specs/README.md) and [verification skill](../openspec-verify/SKILL.md). The study's **DEFER** and the owner's later decision to implement v2 answer different questions.

## Interpret the study

1. Read the [proposal](../../openspec/changes/evaluate-assertion-comparison/proposal.md), design, deltas and tasks for the study's criteria. Keep the [saved-file replay](../../openspec/changes/evaluate-assertion-comparison/results.md), [native study](../../openspec/changes/evaluate-assertion-comparison/native-results.md) and [isolated prototype](../../openspec/changes/evaluate-assertion-comparison/prototype-results.md) separate. Each has its own inputs, controls and denominators.
2. Compare decisions, reasons, exact affected identities, gains and outstanding failures with the [frozen oracle](../../openspec/changes/evaluate-assertion-comparison/oracle.md). Separate measured behavior, hand predictions and unknowns. Count extra matching and exception logic separately from producer enforcement. Distinguish native exports from edits and setup costs from measured maintenance. Report gaps without revising the original labels, captures, ledgers or conclusions.

## Replay the 1.x control only on explicit request

1. Require a separate, unchanged checkout at the [pinned 1.x revision](../../openspec/specs/README.md#historical-evidence). Stop if that checkout or the requested phase's exact inputs are unavailable. Never switch the working tree, substitute today's CLI or recreate missing observations from a summary.
2. In temporary storage, preserve the frozen hashes, trial identities and multiplicities, directions, bounds, allowances, exceptions and expected outcomes for both readers. Keep each transformation separate. Any new comparison needs its own scope and independent review of expected results before either approach runs. Leave the study, product, fixtures, baselines and generated files untouched.
3. From the **pinned checkout root**, `node src/cli.mjs --version` must print `evals-baseline 1.0.0 (specification 1.0)`. This checks the version, not the revision. Set `candidate` and `baseline` to the absolute paths of the paired temporary inputs for that phase. Run `node src/cli.mjs check "$candidate" --baseline "$baseline" --strict` there only. Capture stdout, stderr and exit separately.
4. Account for every requested reader and pair, including unavailable cases. Keep raw strict, guarded one-sample metrics and manual or prototype outcomes distinct. Compare exact evidence, not just exit codes. Report differences separately from the frozen study. A replay neither proves current v2 behavior nor authorizes publication.
