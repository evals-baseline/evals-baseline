# evals-baseline

**The average stayed the same. Which check broke?**

`evals-baseline` compares two saved Promptfoo or DeepEval runs offline. It tells you which
assertion started failing, which one improved and which results you still need.

| Capital check | Saved reference | New candidate |
| --- | --- | --- |
| Kenya | Mombasa · failed | Nairobi · **fixed** |
| Peru | Lima · passed | Quito · **new failure** |

In this controlled example, Kenya's fix hides Peru's failure in both averages.
Promptfoo's weighted accuracy stays **15/16**. DeepEval's accuracy stays **3/4**.
Only Kenya's original failure had approval. **The check blocks Peru's regression.**

[Run the example](#run-the-example) · [Use your own results](#set-it-up-on-your-own-tests) · [Fix a failed check][situations] · [Run in CI][github-action]

## Run the example

**You need this v2 checkout and Node.js 22 or later.** No install, evaluator, model or API key.
This is the **unreleased 2.0.0** checkout, not a registry release or a published Action pin.

From the repository root, copy this block. **Expect exit 1.** The example fails on purpose.

```sh
cd fixtures/promptfoo/exchange
node ../../../src/cli.mjs \
  check candidate.json \
  --treatment swap
```

**Fix Peru (`07`).** Kenya improved (`01`), but it cannot cancel Peru's new failure.
Those are the last two digits of the IDs in the full output:

```text
REGRESSION (1)
candidate 00000000000000000000000000000007 excess-loss
candidate 00000000000000000000000000000007 hard-breach
candidate 00000000000000000000000000000007 new-failure
gain 00000000000000000000000000000001
```

## About the example report

**Three findings, one failed check.** In the [example manifest][example-manifest],
the ID ending in `07` is Peru's capital. It lost more than allowed (`excess-loss`), broke a
mandatory rule (`hard-breach`) and used to pass (`new-failure`). The `01` gain is Kenya's capital.
The reference is a saved Promptfoo export. The candidate was edited to swap the two answers'
outcomes. The controls are examples, not proof of a live collection.
[Try the same exchange in DeepEval][exchange].

The first line tells you where to start. Only `PASS` succeeds.

| Result | What to do |
| --- | --- |
| `INVALID (2)` | Check the command, files, identities and totals. |
| `INCOMPLETE (3)` | Recover the missing report, score or verdict. |
| `REGRESSION (1)` | Look up the ID and inspect the change. |
| `PASS (0)` | Review any outstanding failures. |

If several apply, the first row wins. A missing score can coexist with a measured loss.
[Read all findings][reading-a-report] before deciding who should act.

## How it works

An **assertion** checks one property, such as the capital, not just whether the answer looks like a name.
A **slot** identifies one assertion on one case, subject and trial. Each run must cover every required
slot exactly once. The checker compares the matched slots, not just the rows both runs happen to share.

| Question | What answers it? |
| --- | --- |
| Did this answer meet its target? | The evaluator's verdict and score. |
| Did accuracy change overall? | The aggregate. In the example it did not. |
| What regressed since review? | The paired assertions. A gain cannot cancel a loss. |
| Did a check vanish from both files? | The independent list of required slots. |

## Set it up on your own tests

**Protect the comparison before trusting it.** Run from a directory controlled by the reviewer,
not a pull-request checkout. The candidate may supply report bytes only. It must not choose the
program, rules, proof, file paths or expected treatment. A treatment names the version or variant tested.

1. **Define the checks.** List the expected slots in `manifest.json` and one rule per required slot in `rules.json`. Start with [a worked policy][rules].
2. **Save both runs.** Use [Promptfoo 0.125.1][promptfoo] or [DeepEval 4.3.3][deepeval], the same profile for both. A trusted collector records what ran and binds the exact files to it.
3. **Review the reference.** `record` creates only `policy.proposed.json`. A reviewer approves and installs the matching `policy.json`, reference and `evals-trust.json` separately. [See the complete handoff][handoff].
4. **Check the candidate.** In that directory, with a verified standalone copy, the file `candidate.json` and a protected receipt for `prompt-b`, run:

```sh
node evals-baseline.mjs \
  check candidate.json \
  --treatment prompt-b --json
```

The result names reviewed IDs, not prompts, answers, paths or raw errors. `check` never updates the
reference. **Moving from 1.x?** Collect a fresh reference and review the plan. An aggregate baseline
cannot recover individual verdicts or approvals.

## Other ways to get the tool

- **Local npm package:** run `npm pack --ignore-scripts` in the reviewed checkout. From a protected sibling project, use `npm install --save-dev ../evals-baseline/evals-baseline-2.0.0.tgz` if the checkout is named `evals-baseline`. Both example suites are under `node_modules/evals-baseline/fixtures/`.
- **One file:** [verify and copy the standalone program][single-file]. It needs Node.js 22 or later, not the source tree.
- **GitHub Action:** [pin a reviewed commit and stage the evidence][github-action]. Check only, on `node24`.

For the local package, run from the protected project root with the prepared files from step 4.
The explicit path runs the installed version without fetching another one.

```sh
./node_modules/.bin/evals-baseline --version
./node_modules/.bin/evals-baseline \
  check candidate.json \
  --treatment prompt-b --json
```

Comparison uses Node built-ins and opens no network connection. Acquiring software, running the
evaluation and provisioning CI are separate operations. They may need network access or credentials.

## Reproduce the comparison

**Both readers matched all four statuses and all four exact results.** We replayed the
[four worked cases][replay] in the saved 2.0.0 corpus, one case per status per reader.

| Reader | Status | Exact |
| --- | ---: | ---: |
| Promptfoo 0.125.1 | 4/4 | 4/4 |
| DeepEval 4.3.3 | 4/4 | 4/4 |

**Status** checks the decision and exit. **Exact** also checks every finding, gain and outstanding ID.
Each case counts once per reader, not once per output format or program.

Run `node build/parity.mjs` from the checkout root to replay the full corpus.
[See the arithmetic behind 15/16 and 3/4][why-a-baseline]. Replay measures agreement with saved
expectations, not model quality or a hosted runner.

## Documentation

- [Keep a baseline][baseline] · exports, rules, receipts and manual approval
- [Examples by situation][situations] · commands for clean, missing, failing and untrusted results
- [Read a report][reading-a-report] · IDs, JSON, every reason code and size limits
- [Interpret exit codes][exit-codes] · mixed findings and command errors
- [Run in GitHub Actions][github-action] · protected workflow, outputs and standalone copy
- [Compare a threshold, an average and a baseline][why-a-baseline] · evidence and limits

**Historical note:** `docs/assertion-level-comparison.md` was a local proposal for a future major
version, not a feature of 1.x. Use the guides above for v2.

## Removing it

Remove the check and its required CI status together. Remove the copied file or run
`npm uninstall evals-baseline` in the consuming project. Retain or dispose of reports and protected
review history according to your own policy.

## Support

[Report a bug](https://github.com/evals-baseline/evals-baseline/issues) with a synthetic example.
[Report security flaws privately][security]. This is a one-person project without a response-time
guarantee. [Contributing][contributing] covers changes and project limits.

## Citing it

Name `evals-baseline`, the exact version and commit you ran, and the reviewed suite revision.
A pass describes those checks on those files, not the quality of an agent in general.

## Licence

[Apache License, Version 2.0][licence]. Copyright 2026 Dmitri Meshin.

[baseline]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md
[reading-a-report]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/reading-a-report.md
[situations]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md
[github-action]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/github-action.md
[exit-codes]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/exit-codes.md
[why-a-baseline]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/why-a-baseline.md
[exchange]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md#same-average-different-failure
[example-manifest]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/fixtures/promptfoo/exchange/manifest.json
[rules]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#write-the-rules
[promptfoo]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#promptfoo
[deepeval]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#deepeval
[handoff]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#review-and-promote
[single-file]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/github-action.md#the-single-file
[replay]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/why-a-baseline.md#replay-four-decisions
[security]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/SECURITY.md
[contributing]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/CONTRIBUTING.md
[licence]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/LICENSE
