# Proposal: Evaluate assertion-level comparison

## Why

A fixed mean can hide the loss of a required property, even in a strict check with zero tolerance. Keep 1.x and test whether native checks plus protected single-observation metrics solve that problem more cheaply than a new comparator.

**[Current decision: defer the major](prototype-results.md).** Keep 1.x authoritative. The isolated experiment did not establish full equivalence, a unique protection or a maintenance advantage.

## What Changes

- The original authorization covered an offline **fixture study only**. Freeze the [independent oracle](oracle.md) before replay. Challenge it against the native rows, not against either comparator's output.
- The fixture and native studies compared unchanged 1.x and producer-assisted strict 1.x with a **paper prediction**. A separate isolated study measured a paired prototype against protected strict, including a reverse probe where available. Give the alternatives the same saved bytes within each trial.
- Separate measured behavior from calculations, constructed examples and missing evidence. Record [Promptfoo evidence](evidence/promptfoo.md), [DeepEval evidence](evidence/deepeval.md) and [results and recommendation](results.md), including exact identities, diagnoses, setup and upkeep after a predicate revision.
- Stop if the simpler option suffices. Defer if the evidence cannot decide. Consider a new specification major only for a reproducible gap or material maintenance cost it actually removes. Require a separate owner decision before implementation or a public contract change.
- **BREAKING, conditional only:** the proposed major would require a protected inventory, reviewed policy and native reference instead of treating a baseline of means as assertion evidence. It would check individual trials in either direction and fail on every non-pass. These deltas describe the proposal, **not** approval to implement, adopt or ship it.

## Capabilities

### New Capabilities

- `assertion-inputs`: Bound and authenticate the inputs through protected collection records, map both native exports to a reviewed inventory and reconcile supplied summaries.
- `assertion-decisions`: Admit a reference, apply exact predicates, bounds and directional loss per trial, and limit exceptions to reviewed failures.
- `assertion-reporting`: Preserve independent findings in one bounded, private result with deterministic status, exit and surface behavior.
- `assertion-adoption`: Make the oracle-first comparison, maintenance test, owner decisions, portability, shadow review and rollback mandatory gates.

### Modified Capabilities

None. The [current specification](../../specs/README.md) remains authoritative for 1.x. Do not merge these deltas into it as a record of the experiment.

## Impact

The original study used saved Promptfoo and single-turn DeepEval reports, local temporary copies and the existing tool. It authorized no installation, model, API, network, live evaluation or paid run.

The owner separately authorized isolated package installation, deterministic local runs of Promptfoo 0.125.1 and DeepEval 4.3.3, and recording the [native results](native-results.md) in OpenSpec. Only package installation used the network. The runs used no external evaluation, real model or external API. They supplement the [original results](results.md) without changing the decision to defer. Any new collection requires separate explicit owner authorization.

The separate [prototype authorization](prototype-results.md) covered temporary experimental code, the comparison and recording its evidence. It did not authorize product implementation, contract changes, archiving or release. Saved-input replay and comparison stay offline. No study adds a tracked dependency or changes product code, package, fixtures, baselines, generated programs, defaults or interfaces.

A future major would affect producers, reviewers, consumers, both readers, the decision core and all three existing delivery surfaces. The [design](design.md) identifies unresolved wire and provenance choices, costs and stop conditions. The [tasks](tasks.md) separate evidence collection from unapproved work. No new public verb, flag, Action input, artifact transport or release is implied.
