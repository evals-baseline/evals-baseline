# Proposal

## Why

A passing average can hide one newly failing check behind an unrelated fix. The owner chose a single assertion-level gate before onboarding users, without requiring a financial comparison or 1.x migration period.

## What Changes

- **BREAKING** Replace aggregate baselines with a protected manifest, native reference, explicit per-trial rules and independent collection and review evidence.
- **BREAKING** Compare every required assertion directly, in one direction. Report gains and outstanding exceptions separately from blocking findings. Remove aggregate, strict and reverse workflows rather than maintain two engines.
- **BREAKING** Apply the same offline verifier, decision, privacy and resource limits to the package, standalone program and GitHub Action. Separate invalid input, incomplete evidence and measured regression.
- Give readers runnable examples, measured counterexamples, a safe manual recording and review process and a short troubleshooting path for each outcome.

## Capabilities

### New Capabilities

None. The eight existing capabilities own the replacement contract.

### Modified Capabilities

- `cli`: replace verbs, options, file loading, and exit behavior.
- `baseline`: define reviewed identity, exact bindings, per-slot rules, protected receipts, exceptions and manual promotion.
- `promptfoo`: read and reconcile versioned component-level evidence.
- `deepeval`: read and reconcile versioned single-turn metrics.
- `comparison`: compare required trials independently and enforce reference admissibility.
- `reporting`: publish one bounded, private decision and stable diagnoses.
- `github-action`: expose the verified check and reject every non-pass.
- `distribution`: ship one offline engine with reproducible artifacts, examples and parity checks.

## Impact

The local package targets 2.0.0. A 1.x baseline lacks the information needed to create a trusted manifest or approve a failure. Users must review the original suite, native reports and policy; there is no conversion path. Nothing publishes, promotes a reference or edits Git history automatically. The [design](design.md#context) separates the owner's approval from the earlier experiment. Its results do not establish production coverage, deployed trust, maintenance cost or user outcomes.
