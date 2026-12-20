# evals-baseline

**Catch a new failure even when the overall score stays the same.**

`evals-baseline` checks saved **Promptfoo** or **DeepEval** grades against a plan you've reviewed.
It compares two reports offline, check by check. It doesn't run or grade your AI.

[Run the example: Node.js 22+, no install](#run-the-example) · [Read the result](#read-the-result) · [Already have reports?](#compare-your-own-results)

## Why AI needs evals

A student sends you a screenshot of your AI tutor:

> **Student:** What's the capital of Kenya?
>
> **Tutor:** Mombasa.

You change the tutor's instructions (its *prompt*) and ask again. **Nairobi.** Fixed!
But the same prompt guides every answer. You repeat yesterday's quiz.
Still **three out of four** right. Would you ship the change?

Only two answers changed between yesterday's run (the **reference**) and today's (the **candidate**):

| Capital check | Saved reference | New candidate |
| --- | --- | --- |
| Kenya | Mombasa · failed | Nairobi · **fixed** |
| Peru | Lima · passed | Quito · **new failure** |

**Not yet.** Peru is a **regression**: something that worked before just broke.

An **eval** is a repeatable test. “Lima” and “The capital of Peru is Lima” are both correct,
but only one is a single word. Use separate checks (**assertions**) for facts and format.

Promptfoo or DeepEval runs and grades the quiz. Your reviewed reference and rules form the **baseline**.

## Run the example

You need **Node.js 22 or later** and a copy of this repository. The reports and rules are included.
No model, API key, npm install, Promptfoo or DeepEval needed.

You can use this **2.0.0** checkout or [pack it locally](#other-ways-to-get-the-tool) before npm publication.
The reviewed GitHub commit doesn't tell you whether npm has that version.

1. Run `node --version` in a terminal. If it's missing or below 22, [install Node.js](https://nodejs.org/en/download).
2. Use your reviewed local copy, or download and unzip the [reviewed v2 snapshot](https://github.com/evals-baseline/evals-baseline/archive/0cce8cc961eda88044679d3fb49e8f72898aecfe.zip) once GitHub hosts that commit.
3. Open the *repository root* in your terminal. That's the folder containing `README.md`, `src` and `fixtures`.

From the repository root, copy this block. **Expect exit 1.**
If you see `REGRESSION (1)`, **the demo worked**. The checker caught Peru's wrong answer.

```sh
cd fixtures/promptfoo/exchange
node ../../../src/cli.mjs check candidate.json --treatment swap
```

You name just `candidate.json`. The folder, not the candidate, supplies the plan, policy, trusted records and reference.
`--treatment swap` identifies the version we edited to move the mistake from Kenya to Peru.

```text
REGRESSION (1)
candidate 00000000000000000000000000000007 excess-loss
candidate 00000000000000000000000000000007 hard-breach
candidate 00000000000000000000000000000007 new-failure
gain 00000000000000000000000000000001
```

**Can't find `cli.mjs`?** Start both lines in the same terminal at the repository root.
If you're already in `exchange`, run only the second line.

## Read the result

**Three findings, one failed check.** The long numbers are check IDs specific to this example.

1. In [the plan][example-manifest], the ID ending in `07` is Peru's capital. Two checks share the metric `accuracy`: one looks for `Lima` (`contains`), the other for an uppercase first letter.
2. Find `Capital of Peru?` in [the candidate][example-candidate]. Its `response.output` is `Quito`. Under `gradingResult.componentResults`, only the Lima check failed.

Quito passed both formatting checks. Why three findings?

| Finding for `07` | What happened |
| --- | --- |
| `excess-loss` | The score dropped more than the rule allows. |
| `hard-breach` | The reviewer marked this check as one that must pass. |
| `new-failure` | This answer used to be correct. Now it's wrong. |

The `01` gain is Kenya's capital. **Keep that fix and investigate Peru.**
Rerun the quiz to test a fix. Replaying saved files won't change the result.

### How can a run pass with a wrong answer?

Stay in `fixtures/promptfoo/exchange`. Compare yesterday's report with itself:

```sh
node ../../../src/cli.mjs check reference.json --treatment reference
```

```text
PASS (0)
outstanding 00000000000000000000000000000001
```

**`PASS` means the run met the rules.** The reviewer accepted [Kenya's mistake][known] as noncritical.
It's still `outstanding`. The exception doesn't cover Peru.

The demo's [trusted records][example-trust] already allow these exact bytes as candidate `reference`.
`check` can't grant that permission.

Once the tutor gets all four right, [review a new reference and retire the Kenya exception][retire].
Otherwise the old approval can still let “Mombasa” back in. `check` never updates your baseline.

### What should I do with each result?

The number in parentheses is the *exit code* a script reads, not a count of errors.
Only `PASS` succeeds. If several apply, the first row wins.

| Result | What to do |
| --- | --- |
| `INVALID (2)` | Don't rely on the result. Check the [command][command-errors] or [look up the finding][findings]. |
| `INCOMPLETE (3)` | Recover the missing report, score or pass/fail decision. [Check for a failed scorer][scorer]. Missing isn't zero. |
| `REGRESSION (1)` | Look up the ID in `manifest.json`, inspect the answer and test the fix. |
| `PASS (0)` | Keep any `outstanding` issues open. |

**Seeing `candidate - binding`?** The dash means there's no individual check to look up.
[Verify the intended treatment][binding] and retrieve the original report bytes and matching receipt.
Don't try different names until one passes.

Try two unedited reports from the repository root: [a Promptfoo score drop][worse] or
[a clean DeepEval pass][clean].

## When is a baseline worth keeping?

Yesterday the tutor missed Kenya. Today it missed Peru. Which rule would you use?

| Release rule | Yesterday | Today |
| --- | --- | --- |
| At least 3 correct | Pass | Pass |
| All 4 correct | Stop | Stop |
| Allow only the reviewed Kenya mistake | Pass | **Stop** |

If every check must pass, keep your existing tests.
[Promptfoo's viewer](https://www.promptfoo.dev/docs/usage/web-ui/) can compare runs.
[DeepEval](https://deepeval.com/docs/evaluation-unit-testing-in-ci-cd) can run tests in your build.

Use `evals-baseline` to **apply the same reviewed rules locally and in automation**.
It also checks the plan. If *both* reports skip a required question, the run can't pass.

The comparison opens no network connection. Downloading software and running evaluations
are separate steps. They may need network access or credentials.
The result tells you **what changed in these runs**, not why or how often it happens.

## Compare your own results

### I already have reports. Can I use them?

Check both files against the [native report formats][formats]. Keep your suite's test cases,
expected answers and scoring definitions, not just the JSON.

A trusted process must **independently observe** the tests and scoring code during collection.
Its [receipt][receipt] ties that evidence to the exact file. The report alone can't supply it afterward.

- **Approved baseline?** Reuse the reference and its approvals for the same plan and rules. Each candidate needs its own receipt.
- **Missing evidence?** Set up observation before collection, then rerun the affected version. Don't edit the JSON.
- **Moving from 1.x?** Collect a fresh reference and review the plan. An overall score cannot recover individual verdicts or approvals.

### 1. Decide what must stay true

A customer asks, “Can I return a jacket after 20 days?” Your assistant answers,
“Yes, you have 30 days.” That's correct, but how does the customer start a return?

Make **two checks**: keep the 30-day deadline correct and explain the next step.
Put both in `manifest.json`. [Write a rule for each][rules] in `rules.json`. Make the deadline mandatory.
Use the [working folder and file list][folder] to see who supplies each file.

Use the same evaluator and version for both runs. Match each check by:

- [Promptfoo 0.125.1][promptfoo]: provider, variables (`vars`) and assertion.
- [DeepEval 4.3.3][deepeval]: input, expected output and metric.

### 2. Save and review the old version

With observation in place, run the old prompt and keep its original report.
A reviewer may accept the missing next step for now as a noncritical exception.

[Try recording a proposal][propose] in a disposable copy of the example.
`record` creates only `policy.proposed.json`. A reviewer approves and installs the matching `policy.json`, reference and `evals-trust.json` separately.
[Follow the review steps][handoff] before relying on a result.

### 3. Check the new version

Suppose `prompt-b` now says, “Start in Orders within 14 days.” It fixed the next step
but broke the deadline. The expected result is **`REGRESSION (1)`**.

Run the same tests. Have the trusted process save `candidate.json` and add its receipt to
`evals-trust.json`. `--treatment` names the expected version. It doesn't remap checks.

**Don't let the change under test set its own rules.** Use a reviewer-controlled folder,
not a pull-request checkout. The candidate may supply report bytes only.
It must not choose the program, rules, proof, file paths or expected treatment.
If you can't protect collection and review independently, don't use the result to approve a release.

Put [a verified copy of the standalone tool][single-file] in that folder with `manifest.json`,
`policy.json`, `evals-trust.json`, the reference report and `candidate.json`. Then run:

```sh
node evals-baseline.mjs \
  check candidate.json \
  --treatment prompt-b --json
```

Leave off `--json` to read the result like the quiz. Keep it for scripts.

Aim for “You have 30 days. Start the return in Orders.” Then rerun both checks.

## What if an answer still passes but gets worse?

Suppose your evaluator scores an answer from 0 to 1. Higher is better.
You require **at least 0.80** and allow a drop of **at most 0.02** from the reference.

| Before → after | Decision | Why |
| --- | --- | --- |
| 0.90 → 0.88 | Pass | The drop is exactly the allowance. |
| 0.90 → 0.87 | Stop | Both scores pass, but the drop is too large. |
| 0.80 → 0.79 | Stop | The drop is small, but the answer no longer passes. |

In [the numeric rule][rules], `allowedLoss` uses millionths: `20000` means `0.02`.
Each planned trial stands on its own. A better second try can't erase a bad first one.
[See what happens just past the limit][boundaries].

## Other ways to get the tool

- **npm registry:** Only once 2.0.0 is published on npm, run `npm install --save-dev --save-exact evals-baseline@2.0.0` in your project instead of steps 1 and 2 below.
- **Local npm package:** keep the checker with your project's development dependencies.
- **Standalone:** [verify a single file][single-file] from the reviewed checkout or download it once GitHub hosts that commit.
- **GitHub Action:** [automate the decision in a protected workflow][github-action] once your runner can fetch the reviewed commit. The Action runs `check` only, on `node24`. It doesn't run the AI tests or approve a new reference.

<details>
<summary>Install and run the local npm package</summary>

1. In a reviewed copy of this repository named `evals-baseline`, run `npm pack --ignore-scripts`.
2. In a reviewer-controlled project next to that folder, run `npm install --save-dev ../evals-baseline/evals-baseline-2.0.0.tgz`.
3. From that project's root, with the files prepared for `prompt-b`, run the commands below. The explicit path uses the installed copy without downloading another one.

```sh
./node_modules/.bin/evals-baseline --version
./node_modules/.bin/evals-baseline \
  check candidate.json \
  --treatment prompt-b --json
```

Both example suites are under `node_modules/evals-baseline/fixtures/`.

</details>

## Reproduce the comparison

### Why didn't the score change?

In each example, the candidate was edited to fix Kenya and break Peru.
These saved reports are for practice, not proof of a live collection.
France and Japan stayed correct. Only the location of the mistake changed.

- Promptfoo's weighted accuracy stays **15/16**. Each capital is worth one point. Four checks for an uppercase first letter are worth three points each. All four pass both times. That's 3 + 12 points out of 16.
- DeepEval's accuracy stays **3/4**. Only the four capitals count toward that average.

The scores measure different things. Compare **before and after within each tool**, not one
tool against the other. [Try the same swap in DeepEval][exchange] or [check the arithmetic][why-a-baseline].

### Did the checker reach the expected decisions?

We replayed [four saved cases][replay] with version 2.0.0, one case per status per reader.
Both readers matched all four statuses and all four exact results.

| Reader | Status | Exact |
| --- | ---: | ---: |
| Promptfoo 0.125.1 | 4/4 | 4/4 |
| DeepEval 4.3.3 | 4/4 | 4/4 |

**Status** checks the decision and exit. **Exact** also checks every finding, gain and outstanding ID.
Each case counts once per reader, not once per output format or program.

Run `node build/parity.mjs` from the repository root to replay the full set of saved cases.
This tests agreement with expected results, not model quality or a hosted runner.

## Documentation

| I want to… | Start here |
| --- | --- |
| Practice with a pass, a regression or missing evidence | [Examples by situation][situations] |
| Prepare my first real comparison | [Create and review a baseline][baseline] |
| Look up a message or check ID | [Read a report][reading-a-report] |
| Decide when a script should stop | [Interpret exit codes][exit-codes] |
| Check pull requests automatically | [Run in GitHub Actions][github-action] |
| Understand what averages miss | [Compare thresholds, averages and baselines][why-a-baseline] |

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
[clean]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md#a-clean-run
[known]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md#a-known-failure-remains
[propose]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#propose-a-reference
[example-manifest]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/fixtures/promptfoo/exchange/manifest.json
[example-candidate]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/fixtures/promptfoo/exchange/candidate.json
[example-trust]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/fixtures/promptfoo/exchange/evals-trust.json
[worse]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md#a-score-fell
[folder]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#who-supplies-what
[formats]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#producing-a-run-file
[binding]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md#the-treatment-does-not-match
[findings]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/reading-a-report.md#the-findings-it-can-print
[command-errors]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/exit-codes.md#command-errors
[scorer]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md#a-scorer-failed
[rules]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#write-the-rules
[promptfoo]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#promptfoo
[deepeval]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#deepeval
[handoff]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#review-and-promote
[receipt]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#what-a-receipt-proves
[retire]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#recording-again
[boundaries]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/why-a-baseline.md#a-passing-score-can-still-fall-too-far
[single-file]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/github-action.md#the-single-file
[replay]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/why-a-baseline.md#replay-four-decisions
[security]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/SECURITY.md
[contributing]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/CONTRIBUTING.md
[licence]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/LICENSE
