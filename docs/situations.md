# Examples by situation

Part of the [evals-baseline documentation](../README.md#documentation).

**Start each block at the v2 repository root** with Node.js 22 or later. Type only the lines
after `$`. The other lines are expected output. Every nonzero exit here is intentional.

[Clean pass](#a-clean-run) · [Known failure](#a-known-failure-remains) · [Regression](#a-score-fell) · [Missing evidence](#a-scorer-failed) · [Invalid input](#an-assertion-was-added)

The controls are local examples. The normal suites pair four capitals and four format checks.
Find the full ID in the [Promptfoo manifest](../fixtures/promptfoo/manifest.json) or
[DeepEval manifest](../fixtures/deepeval/manifest.json). The `exchange` directories have their own manifests.

## A clean run

For machine output, put `--json` last. This DeepEval candidate has all required scores and verdicts.

```text
$ cd fixtures/deepeval
$ node ../../src/cli.mjs check run-good-again.json --treatment good-again --json
{"schema":"result/2.0","status":"PASS","exit":0,"findings":[],"gains":[],"outstanding":[]}
```

**Next:** use the [exit code](exit-codes.md) for the decision. Keep the full result for diagnosis.
Do not parse individual words out of the terminal output.

## A known failure remains

Here the example receipt admits the reference file as a candidate too. Kenya's capital failed
in that reference. The [reviewed exception](../fixtures/promptfoo/exchange/policy.json)
permits this exact, unchanged noncritical failure.

```text
$ cd fixtures/promptfoo/exchange
$ node ../../../src/cli.mjs check reference.json --treatment reference
PASS (0)
outstanding 00000000000000000000000000000001
```

**Next:** keep the issue open. `PASS` means the policy held, not that every answer was right.
When fixed, [promote the fix and retire the exception](baseline.md#recording-again).

## Same average, different failure

The [README](../README.md#run-the-example) uses Promptfoo. This DeepEval example has the same
exchange: Kenya improves, but Peru starts failing. Only the candidate is edited for the demonstration.

```text
$ cd fixtures/deepeval/exchange
$ node ../../../src/cli.mjs check candidate.json --treatment swap
REGRESSION (1)
candidate 00000000000000000000000000000007 excess-loss
candidate 00000000000000000000000000000007 hard-breach
candidate 00000000000000000000000000000007 new-failure
gain 00000000000000000000000000000001
```

**Next:** inspect [Peru's rule](../fixtures/deepeval/exchange/policy.json). The accuracy average
stays at 75%, but the wrong answer moved to a previously passing case.
[See the calculation](why-a-baseline.md#one-fix-hides-a-different-failure).

## A score fell

Against a clean reference, this Promptfoo run answers Mombasa instead of Nairobi.

```text
$ cd fixtures/promptfoo
$ node ../../src/cli.mjs check run-worse.json --treatment worse
REGRESSION (1)
candidate 00000000000000000000000000000001 excess-loss
candidate 00000000000000000000000000000001 hard-breach
candidate 00000000000000000000000000000001 new-failure
```

**Next:** inspect the original answer privately. One slot failed three rules. Fix the change,
then collect a newly bound candidate. Don't rewrite the baseline to clear the failure.

## A scorer failed

Neither metric produced a usable score for Peru. A scorer error isn't a measured zero.

```text
$ cd fixtures/deepeval
$ node ../../src/cli.mjs check run-error-one.json --treatment error-one
INCOMPLETE (3)
candidate 00000000000000000000000000000007 unscored
candidate 00000000000000000000000000000008 unscored
```

**Next:** inspect the scorer's private logs. Restore both checks and collect a complete run.
If a scorer throw looked like an ordinary zero, the trusted collector must record the affected ID in `errors`.

## A metric disappeared

The candidate still has four cases, but none has a format result.

```text
$ cd fixtures/deepeval
$ node ../../src/cli.mjs check run-nometric.json --treatment nometric
INCOMPLETE (3)
candidate 00000000000000000000000000000002 missing
candidate 00000000000000000000000000000004 missing
candidate 00000000000000000000000000000006 missing
candidate 00000000000000000000000000000008 missing
```

**Next:** restore the four checks. For an intentional suite change, review a new manifest,
rules and reference together. Do not compare only the surviving checks.

## The report never arrived

Use a fresh checkout without a file named `missing.json`.

```text
$ cd fixtures/promptfoo
$ node ../../src/cli.mjs check missing.json --treatment worse
INCOMPLETE (3)
candidate - missing
```

**Next:** check where the evaluator wrote the report and what the launcher staged.
The dash means no particular slot. A present file with untrusted bytes is a different problem.

## An assertion was added

The candidate has the right receipt and the same four cases. Each case now has an extra
assertion that the manifest does not declare. The repeated run-level finding appears once.

```text
$ cd fixtures/promptfoo
$ node ../../src/cli.mjs check run-extra.json --treatment extra
INVALID (2)
candidate - unexpected
```

**Next:** check the selected suite. If the assertion belongs, review the expanded plan before
admitting it. A diagnostic slot still needs a unique selector and collection evidence.

## The treatment does not match

A real export alone cannot establish which variant produced it. These bytes have a receipt for
`worse`, not for `other`.

```text
$ cd fixtures/deepeval
$ node ../../src/cli.mjs check run-worse.json --treatment other
INVALID (2)
candidate - binding
```

**Next:** verify the intended treatment with the trusted launcher. Retrieve the exact bytes and
matching receipt, or collect them again. Don't try different treatment names to get a pass.
For other codes, use the [finding index](reading-a-report.md#the-findings-it-can-print).
