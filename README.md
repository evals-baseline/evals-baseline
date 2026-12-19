# evals-baseline

**Catch the AI answer that got worse, even when the overall score stayed the same.**

You're building an AI tutor. A student sends you a screenshot:

> **Student:** What's the capital of Kenya?
>
> **Tutor:** Mombasa.

You change the tutor's instructions, also called its *prompt*. You ask again. **Nairobi.** Fixed!

Before you ship, you give the tutor the same four-question quiz as yesterday.
It gets **three out of four** right, just like yesterday. So which one did it miss?

| Capital check | Saved reference | New candidate |
| --- | --- | --- |
| Kenya | Mombasa · failed | Nairobi · **fixed** |
| Peru | Lima · passed | Quito · **new failure** |

**Peru.** Yesterday the tutor said Lima. Today it says Quito.
When something that used to work breaks, that's a **regression**.

`evals-baseline` compares two saved AI test reports, one check at a time, offline.
It tells you what broke, what improved and which known problems remain.
**Getting Kenya right doesn't buy permission to get Peru wrong.**

[Run the example](#run-the-example) · [Read the result](#read-the-result) · [Use your own tests](#compare-your-own-results)

## Why AI needs evals

Ask the tutor for Peru's capital twice. You might get “Lima” and “The capital of Peru is Lima.”
Both are right. A test that expects exactly the same words would reject one.
But if you only try the question you just fixed, you miss what broke elsewhere.

An **eval** is a test you can repeat. Start with a real question, then write down what
a good answer must do. Each thing you check is an **assertion**.

An evaluator such as **Promptfoo** or **DeepEval** runs the tests and grades the answers.
Our Promptfoo quiz asks three questions about each answer. Here's how it grades “Quito” for Peru:

| Check | Does “Quito” pass? |
| --- | --- |
| Does it contain “Lima”? | **No** |
| Is it one capitalized word? | Yes |
| Does it start with an uppercase letter? | Yes |

“The capital of Peru is Lima” has the opposite problem. It names the right city but doesn't
fit the one-word answer box. Separate checks tell you **which part needs fixing**.

Save a run you've reviewed (the **reference**) and decide which changes you'll accept.
Together, that's your **baseline**. Now you can test a new version (the **candidate**)
against those rules instead of relying on yesterday's score or your memory.

## Run the example

**You only need Node.js 22 or later and a copy of this repository.** We've included the
rules and two saved reports, one edited to show the swap. You don't need a model, an API key,
Promptfoo or DeepEval. There's nothing to install with npm.

This is the **unreleased 2.0.0** checkout, not a registry release or a published Action pin.

1. **Check Node.js.** Open a terminal and type `node --version`. If it's missing or below 22, [install Node.js](https://nodejs.org/en/download).
2. **Get the example.** On [the repository page](https://github.com/evals-baseline/evals-baseline), choose **Code → Download ZIP** and unzip it. If you already have the files, skip this step.
3. **Open a terminal in that folder.** You should see `README.md`, `src` and `fixtures` together. This folder is the *repository root*.

From the repository root, copy this block. **Expect exit 1.**
If you see `REGRESSION (1)`, **the demo worked**. The checker caught the wrong answer for Peru.

```sh
cd fixtures/promptfoo/exchange
node ../../../src/cli.mjs check candidate.json --treatment swap
```

The first line opens the example folder. The second checks the new report, `candidate.json`.
We named this version `swap` because the wrong answer moved from Kenya to Peru.
`--treatment swap` tells the checker which version to expect.

**Can't find `cli.mjs`?** Run both lines in the same terminal, starting in the folder from step 3.
If you're already in `exchange`, run only the second line.

<details>
<summary>Compare your terminal with the full output</summary>

```text
REGRESSION (1)
candidate 00000000000000000000000000000007 excess-loss
candidate 00000000000000000000000000000007 hard-breach
candidate 00000000000000000000000000000007 new-failure
gain 00000000000000000000000000000001
```

</details>

## Read the result

**Three findings, one failed check.** The long numbers are IDs, not scores.
In the [list of checks][example-manifest], the ID ending in `07` is Peru's capital.

| Next to `07` | Why the checker stopped you |
| --- | --- |
| `excess-loss` | The score dropped more than the rule allows. |
| `hard-breach` | The reviewer marked this check as one that must pass. |
| `new-failure` | This answer used to be correct. Now it's wrong. |

The `01` gain is Kenya's capital. **Keep the Kenya fix, investigate Peru and rerun the whole quiz.**
Replaying these saved files will give the same result. To test a fix, run the evaluator again.

### How can a run pass with a wrong answer?

Stay in `exchange`. This time, compare yesterday's report with itself:

`node ../../../src/cli.mjs check reference.json --treatment reference`

You'll see **`PASS (0)`** and an `outstanding` ID ending in `01`.
Yesterday's tutor still gets Kenya wrong. In this example, a reviewer explicitly accepted
[that one known failure][known] as noncritical. It's still on the list to fix.
The exception doesn't cover Peru.

That's the difference between **“everything is correct”** and **“nothing broke our rules.”**
To [try a clean pass][clean] with nothing outstanding, start again at the repository root.

### What should I do with each result?

The number in parentheses is the *exit code* a script reads, not a count of errors.
Only `PASS` succeeds. If several apply, the first row wins.

| Result | What to do |
| --- | --- |
| `INVALID (2)` | Don't rely on this comparison. Check the command, files and which version ran. |
| `INCOMPLETE (3)` | Recover the missing report, score or pass/fail decision. Don't treat missing evidence as a zero. |
| `REGRESSION (1)` | Look up the ID in `manifest.json`, inspect the original answer and test the fix. |
| `PASS (0)` | The run met the rules. Keep any `outstanding` issues open. |

## When is a baseline worth keeping?

With four questions, you can spot the change yourself. Now imagine reviewing hundreds
of answers every time someone edits the prompt. Which decision do you want to repeat?

| Your rule | Yesterday's tutor | Today's tutor |
| --- | --- | --- |
| Get at least three capitals right | Pass | Pass |
| Get every capital right | Stop: Kenya | Stop: Peru |
| Allow only the reviewed Kenya exception | Pass, Kenya still open | **Stop: Peru is new** |

**If every check must pass, start there.** You may not need another tool.
[Promptfoo's viewer](https://www.promptfoo.dev/docs/usage/web-ui/) can already compare runs.
[DeepEval](https://deepeval.com/docs/evaluation-unit-testing-in-ci-cd) can already run tests in your build.

Use `evals-baseline` when you want to **make the same decision from saved files** on a laptop
and in automation. It checks what you planned to test, not just what happens to be in both reports.
If both reports skip Peru, comparing them side by side might look fine. A plan that requires Peru
won't let that omission pass.

The comparison opens no network connection. Downloading software and running the evaluations
are separate steps. They may need network access or credentials.
A comparison tells you **what changed in these runs**, not why it changed or how often it will happen.

## Compare your own results

Start with one question a user actually asked. For a support assistant, try
“Can I return a jacket after 20 days?” Suppose your store accepts returns for 30 days.
A reply can get the deadline right but leave the customer with no idea how to start a return.

Make those **two separate checks**. Now you can change the prompt to explain the next step
and still catch a new mistake about the deadline.

### 1. Decide what must stay true

Before running either version, put the expected checks in `manifest.json`.
Give each required check its own rule in `rules.json`. Which failures must always stop a release?
Which scores can slip a little? [Start with the example files][baseline] and [write the rules][rules].

### 2. Save and review the old version

**Before the first run**, set up a trusted process to observe which tests and scoring code run.
It must tie those observations to the exact report file. That's a [receipt][receipt].
The checker doesn't collect it for you, and you can't reconstruct it from the report alone.

Run today's prompt with [Promptfoo 0.125.1][promptfoo] or [DeepEval 4.3.3][deepeval].
Keep the original JSON report unchanged. Use the **same tool and version** for both runs.

[Try creating a proposal][propose] in a disposable copy of the example first.
`record` creates only `policy.proposed.json`. A reviewer approves and installs the matching `policy.json`, reference and `evals-trust.json` separately.
[Follow the review steps][handoff] before relying on a result.

### 3. Check the new version

Test the new prompt with the same checks. Call this version `prompt-b`.
Have the trusted process save its report as `candidate.json` and add its receipt to `evals-trust.json`.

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
The checker reports IDs, so you can look up the original answers privately.

### 4. Keep the fix

Back to the quiz. The tutor finally gets **all four capitals right**. You want a future
“Mombasa” to stop the release. Passing once won't do that: `check` never updates the baseline.

[Review a new reference and retire the Kenya exception][retire]. Until you do,
the old approval can still allow that mistake back in.

**Moving from 1.x?** Collect a fresh reference and review the plan.
An overall score cannot recover individual verdicts or approvals.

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

- **Local npm package:** keep the checker with your project's development dependencies.
- **GitHub Action:** [automate the decision in a protected workflow][github-action]. Pin a reviewed commit. The Action runs `check` only, on `node24`. It doesn't run the AI tests or approve a new reference.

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
