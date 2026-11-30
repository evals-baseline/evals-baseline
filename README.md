# evals-baseline

A passing evaluation can still be worse than yesterday's. `evals-baseline` compares each run of
your [promptfoo](https://www.promptfoo.dev) or [DeepEval](https://deepeval.com) evaluation with one
good run that you saved, and names the score that fell.

**You need a results file from promptfoo or DeepEval, and Node.js 22 or later.** The tool compares
that file with your saved baseline. It does not run your tests, and it reads no other tool's output.
It calls no model, needs no API key, opens no network connection and has no dependencies. You can
run it as a command, as one copied file, or as a GitHub Action.

A pipeline that fails only below a minimum pass rate cannot see a fall that stays above that line.
With a minimum of 80%, a score can drop from 0.98 to 0.81 and the pipeline still passes, because
nothing compares today's number with the last good one ([measured
below](#why-a-baseline-rather-than-a-threshold)). With a saved baseline, that fall is reported.

Jump to: [set it up](#set-it-up-on-your-own-tests) · [examples](#examples-by-situation) ·
[exit codes](#what-the-exit-code-tells-you) ·
[tolerance](#choosing-a-tolerance-from-your-own-noise) · [GitHub Action](#running-it-in-a-workflow)

## See a report before you set anything up

The package ships an example run file and an example baseline, so you can read a real report
without tests of your own, without promptfoo and without an API key. These are the words the report
uses:

- A **run file** is the results file that one run of your evaluation writes.
- A **case** is one test in your evaluation. A **metric** is a named score that the cases produce,
  such as `accuracy`.
- A **sample** is one scored result for a metric. A metric's value is the average of its samples.
- The **baseline** is the file `evals-baseline.json`, which you commit. For each metric it holds the
  value from one good run, the number of samples behind that value, and a tolerance.
- A **tolerance** is how far a metric may fall below its baseline value before the tool reports it. It
  is an absolute number, in the metric's own units, set for each metric.
- A **finding** is a line of the report that says something needs a person's attention.

`check` compares a run file with the baseline. The command below ends with `--strict`, which makes
`check` fail when it finds something: it exits 1 if the run is worse than the baseline, and 3 if it
could not compare the two files. Without `--strict` the command only prints, and exits 0 whatever it
finds.

```text
$ npm install --save-dev evals-baseline
$ npx evals-baseline check node_modules/evals-baseline/fixtures/promptfoo/run-worse.json --baseline node_modules/evals-baseline/fixtures/promptfoo/evals-baseline.json --strict
evals-baseline 1.0.0 (specification 1.0) check "node_modules/evals-baseline/fixtures/promptfoo/evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
below-baseline "agent :: accuracy": 0.75 over 4 samples is below the baseline 1 over 4 samples by 0.25, more than the tolerance 0
evals-baseline: 1 finding; exit 1 (--strict)
```

In this example run, one of the four cases fails its `accuracy` check. A metric is named after the
promptfoo provider that produced it and the `metric:` name you gave the assertion, so
`agent :: accuracy` is the metric `accuracy` of the provider `agent`. The baseline holds it at 1
over 4 samples, and this run holds 0.75 over 4 samples. The baseline allows no fall (a tolerance of
0), so the report holds one finding, and `--strict` turns it into exit 1. The last line is the
verdict.

Your `date:` line shows your own date and day count, because it counts from the day you run the
command; every other line should match. Commands start with `npx` because the package puts its
command in `node_modules/.bin`, which is not on your `PATH`: a bare `evals-baseline` fails with
`command not found`. The hints the tool prints leave `npx` out; add it.

The [specification](https://meshin.co/spec/evals-baseline/1.0) defines what every word in that
output means. Where this README and the specification disagree, the specification wins.

## Set it up on your own tests

You do not need to tune anything to start. Record at a tolerance of 0, which reports a fall of any
size, and let the check only warn. The first runs show you how far your own scores move, and you can
[set the tolerances later](#choosing-a-tolerance-from-your-own-noise).

1. Install the package in the project that runs your evaluation:
   `npm install --save-dev evals-baseline`.
2. Run your evaluation and keep its results file, the run file. With promptfoo that is
   `npx promptfoo eval --output results.json`. With DeepEval, [use the file it
   writes](#producing-a-run-file) in place of `results.json`.
3. Record that run as the baseline: `npx evals-baseline record results.json --tolerance 0`. This is
   the one decision on the list. The tool will not choose a tolerance for you, and `--tolerance 0`
   says that you accept a report of any fall.
4. Check that the baseline reads back: `npx evals-baseline check results.json` should end with
   `no findings`.
5. Commit `evals-baseline.json`.
6. Add `npx evals-baseline check results.json` to your pipeline, after the step that writes the run
   file. It has no `--strict`, so it only reports, and the pipeline stays green. If a failing test
   makes your evaluation step exit with a failing code (promptfoo exits 100), the steps after it are
   skipped on GitHub Actions, so make the check run anyway: [Running it in a
   workflow](#running-it-in-a-workflow) shows how.

That is the whole path: six steps and one decision. If step 3 prints `refused: no named metric in
this run`, your promptfoo assertions carry no `metric:` name, and only a named score can be guarded.
An assertion is one check inside a promptfoo test. Add `metric: <name>` to each assertion you want
guarded, run step 2 again and repeat step 3.

These are the real outputs of steps 3 and 4 for the packaged example `run-good.json`, copied into an
empty folder as `results.json`:

```text
$ npx evals-baseline record results.json --tolerance 0
evals-baseline 1.0.0 (specification 1.0) record: wrote "evals-baseline.json" (2 metrics, 4 cases, promptfoo "0.125.1")
$ npx evals-baseline check results.json
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-11-11, the same day as this check on 2026-11-11
evals-baseline: no findings
```

Leave `--tolerance 0` out of step 3 and `record` refuses, and writes nothing:

```text
$ npx evals-baseline record results.json
evals-baseline 1.0.0 (specification 1.0) record: refused: no tolerance was given for 2 metrics, and a tolerance of 0 reports a fall of any size; pass --tolerance <n> to set one, or --tolerance 0 to accept 0; nothing written
```

Leave the check warning-only for a while. It reads the run files that your pipeline already writes,
so it adds no evaluation runs and spends no tokens. When you want to know how far your scores move
on their own, [choosing a tolerance](#choosing-a-tolerance-from-your-own-noise) shows how to measure
it. When the warnings that remain are all real, add `--strict`, and a fall fails the pipeline.

When you change your evaluation on purpose and the baseline should change with it, record again
with `--replace`: `npx evals-baseline record results.json --replace`. Without `--replace`, `record`
refuses to overwrite a baseline that the new run would change, and prints what would change. [A
record that would change the baseline](#a-record-that-would-change-the-baseline) shows both.

## Other ways to get the tool

If a dependency is unwelcome, there are two other ways:

- As an Action: `uses: evals-baseline/evals-baseline@<full-length commit SHA>`
- As one file: `curl -fsSLO https://raw.githubusercontent.com/evals-baseline/evals-baseline/<full-length commit SHA>/dist/evals-baseline.mjs`

[Pinning the Action](#pinning-the-action-to-a-commit) explains how to find that SHA and why a tag
is not good enough. The package and the single file need Node.js 22 or later; Node.js 20 reached
end of life on 2026-04-30 and is not supported or tested. The single file runs as
`node evals-baseline.mjs check <run-file>`, and its first line names the package and specification
versions it was generated from. To verify a copy, compare `shasum -a 256 evals-baseline.mjs`
against the value `dist/manifest.json` lists under `generated` for `dist/evals-baseline.mjs` at the
same commit.

## How it works

`record` turns a run that you accept as good into the baseline. `check` compares every later run
with the baseline and prints a report. Only a person who runs `record` changes the baseline; `check`
reads it and writes nothing. A third command, `show`, prints what the tool read from a run file, and
writes nothing either.

```mermaid
flowchart LR
    accepted["A run you accept as good"] -- "record writes" --> baseline[("evals-baseline.json<br/>committed in your repository")]
    baseline -- "check reads" --> check["check"]
    later["Each later run"] -- "check reads" --> check
    check --> report["Report: findings, or none"]
```

## Reading a report

`check` reads two files and prints. It writes nothing, ever.

Every report has the same parts, in this order: a header, a `date:` line, a line for each finding, a
line for each note, and a summary. The header names the baseline file and says what that baseline
holds: the tool that wrote the run it came from, its number of metrics and its number of cases. The
`date:` line gives the day the baseline was recorded. It matters more than it looks: a baseline
recorded eleven months ago describes tests that may no longer exist.

A **finding** is a line that begins with a name such as `below-baseline`. A **note** begins with
`note:` and is never a finding. The distinction is deliberate: some differences deserve a mention
without deserving a failure. [The examples below](#examples-by-situation) show both.

These are the findings it can print:

| Finding | When |
| --- | --- |
| `below-baseline` | a metric fell further than its tolerance; the line gives both values and both sample counts |
| `missing-metric` | the baseline names a metric this run does not have |
| `sample-count` | a metric has fewer samples than the baseline holds |
| `unreadable-metric` | the baseline names a metric the reader refuses to read |
| `cases-changed` | the run's cases differ from the baseline's, so the baseline may no longer describe this evaluation; this never fails the run |
| `no-baseline` | there is no baseline file, so nothing was compared |
| `bad-baseline` | the baseline cannot be read: not JSON, a repeated key, an unknown or missing key, a bad value, a `spec` that is not MAJOR.MINOR (`1.0`, never `1.0.0`, `1.00` or `01.00`), or a specification this version does not read |
| `bad-run` | the run file cannot be read, or was written by a different tool than the baseline's |
| `internal-error` | the reader or the comparison threw something that was not a refusal |

## Examples by situation

Each example says what happened, who needs to look and what they do next, and shows the report that
the tool printed. The example files ship in the package, so you can print every report yourself.
Copy them out of `node_modules`, into a folder inside your project so that `npx` finds the command
you installed, and work in the copy:

```text
$ cp -R node_modules/evals-baseline/fixtures/promptfoo evals-baseline-examples
$ cd evals-baseline-examples
```

The folder holds the baseline `evals-baseline.json` and the run files that the examples check
against it. A file under `planted/` was edited on purpose to show one situation. The `date:` line
counts from the day you run the command, so yours differs; every other line should match.

| If you are | A situation that reaches you |
| --- | --- |
| The author or reviewer of a change | [A score fell](#a-score-fell) · [The tests are not the ones that were recorded](#the-tests-are-not-the-ones-that-were-recorded) · [More samples than the baseline holds](#more-samples-than-the-baseline-holds) |
| The maintainer of the evaluation | [Fewer samples than the baseline holds, and a score fell](#fewer-samples-than-the-baseline-holds-and-a-score-fell) · [A metric disappeared from the run](#a-metric-disappeared-from-the-run) · [A test failed to run](#a-test-failed-to-run) · [A run with no named metric](#a-run-with-no-named-metric) |
| The owner of the pipeline | [The run file is missing](#the-run-file-is-missing) · [The baseline is missing](#the-baseline-is-missing) |
| Whoever keeps the baseline | [A tolerance that disagrees with the one the baseline holds](#a-tolerance-that-disagrees-with-the-one-the-baseline-holds) · [A record that would change the baseline](#a-record-that-would-change-the-baseline) |

### A score fell

**What happened.** A metric now scores lower than the baseline allows. Here `agent :: accuracy`
holds 0.75 where the baseline holds 1, over the same 4 samples, and the tolerance is 0. This is the
report from the top of this page, printed from the copied folder.

**Who looks.** The author of the change that was just tested, and whoever reviews it.

**What they do next.** The report names the metric, not the case. Open your evaluation tool's own
results and find the case that now fails that metric. If the change caused the fall, fix the
change. If you accept the lower score, [record again with
`--replace`](#a-record-that-would-change-the-baseline).

```text
$ npx evals-baseline check run-worse.json --strict
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
below-baseline "agent :: accuracy": 0.75 over 4 samples is below the baseline 1 over 4 samples by 0.25, more than the tolerance 0
evals-baseline: 1 finding; exit 1 (--strict)
```

### Fewer samples than the baseline holds, and a score fell

**What happened.** `agent :: accuracy` holds 0.666667 over 3 samples, where the baseline holds 1 over
4 samples. The tool prints one finding for the fall (`below-baseline`) and one for the lost sample
(`sample-count`). The two are independent: either can appear without the other. The same 4 cases
ran, because the report has no `cases-changed` finding.

**Who looks.** The maintainer of the evaluation, before anyone reads the fall as a worse model. A
metric that lost a sample rests on less than the baseline did.

**What they do next.** Find out why the sample is missing. The report compares totals, so it does not
name the case; look for a case whose `accuracy` assertion no longer produces a score, for example
because it lost its `metric:` name. Run the evaluation again. If the score still falls with all 4
samples present, it is a regression, and it goes to the author of the change.

```text
$ npx evals-baseline check planted/run-fewer-samples-and-a-drop.json --strict
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
below-baseline "agent :: accuracy": 0.666667 over 3 samples is below the baseline 1 over 4 samples by 0.333333, more than the tolerance 0
sample-count "agent :: accuracy": the baseline holds 4 samples and this run holds 3
evals-baseline: 2 findings; exit 1 (--strict)
```

### A metric disappeared from the run

**What happened.** The baseline holds `agent :: format`, and this run has no metric of that name.
The tool prints `missing-metric`.

**Who looks.** Whoever last edited the evaluation's configuration.

**What they do next.** Put the assertion, or its `metric:` name, back. If you retired the metric on
purpose, [record again with `--replace`](#a-record-that-would-change-the-baseline), and the baseline
stops expecting it.

```text
$ npx evals-baseline check run-nometric.json --strict
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
missing-metric "agent :: format": the baseline names it (1 over 4 samples) and this run has no such metric
evals-baseline: 1 finding; exit 1 (--strict)
```

### A test failed to run

**What happened.** One test errored, so each metric has 3 samples where the baseline has 4. The tool
prints `sample-count` for each metric, and a note that says how many tests errored.

**Who looks.** Whoever maintains the evaluation, not the author of the change. An errored test did
not finish, so it produced no score for either metric.

**What they do next.** Read the error in your evaluation tool's own output, fix its cause and run
again. Until the test runs, the comparison rests on fewer samples than the baseline's.

```text
$ npx evals-baseline check run-error-one.json --strict
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
sample-count "agent :: accuracy": the baseline holds 4 samples and this run holds 3
sample-count "agent :: format": the baseline holds 4 samples and this run holds 3
note: "agent": 1 errored test(s) in this run (promptfoo testErrorCount)
evals-baseline: 2 findings; exit 1 (--strict)
```

### The tests are not the ones that were recorded

**What happened.** The run holds 4 cases and so does the baseline, but they are not the same 4: in
this example one case's `country` input differs from the recorded one. A digest is a short
fingerprint of a run's cases, and the two digests differ, so the tool prints `cases-changed`. It
never fails the check, not even under `--strict`, and the summary line says so.

**Who looks.** The reviewer of the change that touched the tests.

**What they do next.** Confirm that the change was meant. If it was, [record again with
`--replace`](#a-record-that-would-change-the-baseline), so that the baseline describes the new
tests. Until then, the other lines of the report compare this run's tests with different ones, and
may not mean what they did.

```text
$ npx evals-baseline check run-swapped.json --strict
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
cases-changed: the baseline was recorded from 4 cases (digest e6c6ecf167ab); this run holds 4 cases (digest 8090f0ab85ad); re-record if the change is intended
evals-baseline: 1 finding; warning only, exit 0 (cases-changed never fails --strict)
```

### More samples than the baseline holds

**What happened.** The same 4 cases produced 8 samples for each metric, where the baseline holds 4.
The tool prints a `note:` for each metric and no finding, because more evidence is not worse
evidence. That holds however large the rise.

**Who looks.** Nobody has to. If you did not expect the rise, whoever last edited the evaluation's
configuration can say why.

**What they do next.** Nothing; the check passes, even under `--strict`. When you want the larger
count to become the baseline's, [record again with
`--replace`](#a-record-that-would-change-the-baseline).

```text
$ npx evals-baseline check planted/run-more-samples.json --strict
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
note: "agent :: accuracy": the baseline holds 4 samples and this run holds 8; more samples than the baseline are never a finding
note: "agent :: format": the baseline holds 4 samples and this run holds 8; more samples than the baseline are never a finding
evals-baseline: no findings
```

### The run file is missing

**What happened.** The evaluation step wrote no file, or wrote it somewhere else. The tool prints
`bad-run`, and because there is no `--strict` it still exits 0: a pipeline whose evaluation step
silently wrote nothing stays green.

**Who looks.** The owner of the pipeline.

**What they do next.** Fix the step that writes the run file. Once the baseline is committed and you
trust it, add `--strict`, and a missing run file exits 3 instead of passing quietly.

```text
$ npx evals-baseline check missing.json
evals-baseline 1.0.0 (specification 1.0) check "evals-baseline.json": promptfoo "0.125.1", 2 metrics, 4 cases
date: baseline recorded 2026-09-02, 70 days before this check on 2026-11-11
bad-run: cannot read "missing.json": not found
evals-baseline: 1 finding; warning only, exit 0 (pass --strict to exit 3)
```

### The baseline is missing

**What happened.** The check looked for the baseline at the path it was given (`--baseline
missing-baseline.json` here, or `evals-baseline.json` in the current folder when none is given) and
found no file, so nothing was compared. Likely causes are a baseline that was never committed, a
check that runs in another folder, and a job that did not check out the repository first.

**Who looks.** The owner of the pipeline. Under `--strict` this is exit 3: nothing was evaluated,
which is not the same as your model getting worse.

**What they do next.** Commit `evals-baseline.json` ([step 5](#set-it-up-on-your-own-tests) of the
set-up), or fix the path or the folder. The hint at the end of the finding leaves out `npx`, and the
first `record` also needs `--tolerance`; use the command from step 3.

```text
$ npx evals-baseline check run-good.json --baseline missing-baseline.json --strict
evals-baseline 1.0.0 (specification 1.0) check "missing-baseline.json"
no-baseline: no baseline at "missing-baseline.json"; nothing was compared; record one with: evals-baseline record <run-file>
evals-baseline: 1 finding; exit 3 (--strict)
```

### A run with no named metric

**What happened.** The run has results, but no assertion in it carries a `metric:` name, so it holds
no score that the tool can guard. `record` refuses and writes nothing.

**Who looks.** Whoever writes the promptfoo configuration.

**What they do next.** Add `metric: <name>` to each assertion you want guarded, run the evaluation
again and record that run.

```text
$ npx evals-baseline record run-unnamed.json --tolerance 0
evals-baseline 1.0.0 (specification 1.0) record: refused: no named metric in this run; add "metric: <name>" to the assertions you want guarded; nothing written
```

### A tolerance that disagrees with the one the baseline holds

**What happened.** The baseline already holds a tolerance for each metric (0, in the example
baseline), and `record` keeps what it holds. `--tolerance 0.05` would change it, so `record`
refuses and writes nothing. A flag never changes a tolerance, so a stray flag cannot reset what you
set.

**Who looks.** Whoever tunes the tolerances.

**What they do next.** Edit `tolerance` in `evals-baseline.json` by hand, then commit it. [Choosing a
tolerance](#choosing-a-tolerance-from-your-own-noise) says which number to put there.

```text
$ npx evals-baseline record run-good.json --tolerance 0.05
evals-baseline 1.0.0 (specification 1.0) record: refused: --tolerance 0.05 would change the tolerance of 2 metrics that the baseline already holds, and record keeps those; edit them in the baseline, or leave --tolerance out; nothing written
note: "agent :: accuracy": the baseline holds the tolerance 0
note: "agent :: format": the baseline holds the tolerance 0
```

### A record that would change the baseline

**What happened.** You ran `record` over a baseline that already exists, with a run that differs
from it. Here the run is the one from the top of this page, in which `accuracy` fell by 0.25.
`record` refuses, writes nothing and lists what would change. With `--replace` it writes the file,
and lists under `replaced:` the findings that the old baseline would have reported against this run,
so that you see what you are accepting. If the new baseline would be identical, `record` needs no
`--replace`: it prints `unchanged` and leaves the file alone.

**Who looks.** Whoever has decided that the new numbers are the new normal.

**What they do next.** Run `record --replace` only after you accept the numbers listed, and commit
the new `evals-baseline.json` with the change that caused it, so that a reviewer sees both together.
The second command below changes the baseline in your copy of the examples; copy the folder again to
get the original back.

```text
$ npx evals-baseline record run-worse.json
evals-baseline 1.0.0 (specification 1.0) record: refused: "evals-baseline.json" already holds a baseline of 2 metrics and 4 cases, recorded 2026-09-02; this run would replace it with a baseline of 2 metrics and 4 cases; pass --replace to replace it; nothing written
note: "agent :: accuracy": would fall by 0.25, from 1 over 4 samples to 0.75 over 4 samples
$ npx evals-baseline record run-worse.json --replace
evals-baseline 1.0.0 (specification 1.0) record: wrote "evals-baseline.json" (2 metrics, 4 cases, promptfoo "0.125.1")
replaced: the previous baseline would have reported 1 finding against this run:
  below-baseline "agent :: accuracy": 0.75 over 4 samples is below the baseline 1 over 4 samples by 0.25, more than the tolerance 0
```

## Where the output appears

The tool has two output surfaces, and no other:

| Surface | Where you see it | What it holds |
| --- | --- | --- |
| Lines of text on standard output | your terminal, or the log of the step; from the command, the copied file and the Action | the report, as in every example on this page; a usage error goes to standard error instead |
| A GitHub workflow annotation | the summary page of the workflow run, without opening the log; from the Action only | one annotation for each finding, titled `evals-baseline`: a warning, or an error when `strict` is on and the finding fails the run; at most 10 of each level, then one notice that says how many were left out |

There is no other way to get a report: no JSON, SARIF, JUnit or job-summary form of it.

## What the exit code tells you

Most gates answer in two states, pass or fail, and that is one state too few. "Your model got
worse" and "I could not evaluate anything" both arrive as a red build, and the person debugging
starts in the wrong place.

This tool answers in four:

| Exit | Meaning | Where to look |
| --- | --- | --- |
| 0 | nothing fell | nowhere |
| 1 | a metric regressed | your model, prompts or data |
| 2 | the command was wrong | the workflow line |
| 3 | nothing could be evaluated | your setup: a missing baseline, an unreadable file |

Exit 3 is the one worth internalising. It does not mean your evaluations got worse. It means the
tool never managed to compare anything, and a build that treats it as a regression sends someone
hunting a problem that is not there.

Without `--strict`, `check` exits 0 whatever it finds, so you can introduce it to a pipeline
without breaking anything. With `--strict`, a regression exits 1 and a could-not-evaluate exits 3.
When both are present, the regression wins, because a real fall outranks a setup problem.
`record` and `show` exit 3 when they refuse a file, for the same reason: a refusal is not a
regression. A usage error always exits 2 and prints to stderr, with or without `--strict`.

That non-strict default has a sharp edge. A pipeline whose evaluation step silently wrote nothing
stays green. [The run file is missing](#the-run-file-is-missing) shows the report.

Once the baseline is committed and you trust it, turn on `--strict`, so that a missing run file or
a missing baseline fails the build instead of passing it quietly.

## Recording again

`record` writes the baseline and nothing else. Nothing updates it automatically, not a pass and not
a failure. It changes when a person runs `record` and commits, which is the point: the baseline is
a deliberate statement about what good looks like, not a running average that drifts.

When no baseline exists, `record` writes one. When one exists, `record` replaces it only with
`--replace`. Without `--replace` it refuses, writes nothing and lists what would change, so you
cannot overwrite a baseline by accident. [A record that would change the baseline](#a-record-that-would-change-the-baseline)
shows the refusal and then `--replace`. If the old baseline would have reported findings against the
new run, they are listed under `replaced:` so you can see what you are accepting. If the new
baseline would be identical but for the timestamp and tool version, `record` prints `unchanged` and
leaves the file alone, and needs no `--replace`.

For a metric the baseline has not seen, `record` needs `--tolerance <n>` and stores that number.
For a metric it already holds, `record` keeps the stored tolerance, and `--tolerance` must either
be omitted or name that same number. [A tolerance that disagrees with the one the baseline
holds](#a-tolerance-that-disagrees-with-the-one-the-baseline-holds) shows the refusal.

`record` refuses, exits 3 and writes nothing when the run file cannot be read, has errored samples,
holds no cases, or holds no guardable metric; when an existing baseline cannot be read, because
recording over it would discard its tolerances; when no tolerance was given and a metric has none;
when `--tolerance` disagrees with a tolerance already held; when the new run would change an
existing baseline and `--replace` was not given; or when the baseline cannot be written.

Each refusal ends with `nothing written`. A refused `record` never leaves a partly-written file
behind, including when the disk fills mid-write: the baseline is written to a temporary file and
moved into place in one step, so you keep either the old file entire or the new one entire.

## Choosing a tolerance from your own noise

You do not need this to start. [Step 3](#set-it-up-on-your-own-tests) records at a tolerance of 0,
and the check only warns. Come here when the check already runs and some of its warnings look like
noise.

A tolerance of 0 reports a drop of any size, and when the model or the judge in your evaluation is
non-deterministic, some identical runs will report findings. A gate that fires on that noise gets
switched off within a week, which is what a tolerance prevents. How much spread your evaluation has
depends on your model, your judge and your cases, so this project refuses to suggest a starting
number. Measure it instead.

Your pipeline is already measuring it. A `below-baseline` line that a warning-only check prints on a
change that cannot have touched the score, such as an edit to the documentation, is noise by
construction, and its size is a number to start from. That costs nothing extra, because the pipeline
was going to run anyway. While the tolerance is 0, a very small fall carries that advice in the line
itself: it says that the tolerance is probably unset and the model is probably not worse. The
deliberate way, which gives a number with a known rate of false alarms, takes five runs.

Run your evaluation five times with nothing changed, and keep all five run files. If your tool caches
model answers, turn the cache off first — a cached rerun replays the earlier answers and shows a
spread of zero that is not real. promptfoo caches by default; `promptfoo eval --no-cache` turns it
off ([promptfoo caching](https://www.promptfoo.dev/docs/configuration/caching/), read 2026-11-15).

Run `show` on each file and note each metric's value. It prints what the tool read, and writes
nothing:

```text
$ npx evals-baseline show run-good.json
evals-baseline 1.0.0 (specification 1.0) show "run-good.json": promptfoo "0.125.1" (promptfoo-results-3), 2 metrics, 4 cases (digest e6c6ecf167ab)
metric "agent :: accuracy"  1  4 samples
metric "agent :: format"  1  4 samples
```

For each metric, take the standard deviation of its five values and multiply by 3. Use the standard
deviation that divides by four, the number of runs less one: `STDEV.S` in a spreadsheet,
`statistics.stdev` in Python. `STDEV.P`, `statistics.pstdev` and `numpy.std` divide by five by
default and give a tolerance that is too tight.

Then open `evals-baseline.json` and set each metric's `tolerance` to its number. `record` keeps what
a metric already holds and refuses a `--tolerance` that disagrees, so the file is the place to
change it. Commit the result. With no baseline yet, one number that suits every metric can go
straight in: `npx evals-baseline record results-1.json --tolerance 0.04`.

The spread belongs to the model, judge and cases that produced it. Measure again when any of them
changes.

Where the 3 comes from: five values have four degrees of freedom, and the one-sided 95% value of
the t distribution for four is 2.13. A later run is compared against a baseline that is itself one
run, and the difference between two runs varies √2 times as much as one run does, so the multiplier
is 2.13 × √2 = 3.01. In simulations of unchanged evaluations, a tolerance of 3 standard deviations
reported a finding on 4 to 6 of every 100 later runs, and 4 standard deviations on 1.5 to 3 of
every 100. Those simulations used pass-or-fail samples, 30 to 250 per run, pass rates from 0.5 to
0.98, with normally distributed scores and a baseline drawn from the five runs. A tolerance set to
the largest observed difference between two runs — which needs only two runs, and is therefore
tempting — reported a finding on 18 to 25 of every 100. Five runs cost five times the tokens of
one, and two and a half times the tokens of two.

Five runs can agree exactly. The standard deviation is then 0, and so is the tolerance. With 50
samples and a pass rate of 0.98 that happens to about 1.4 of every 100 sets of five runs — and a
cache that served the reruns produces it too. Check the cache before trusting a spread of zero: it
means five runs showed none, not that there is none.

Setting a tolerance is choosing the smallest regression you want to catch. Where each sample
passes or fails, one sample moves a metric by one divided by the sample count: a fall of 0.25 over
4 samples is a single case, and a tolerance of 0.03 over 100 samples permits up to 3 cases to fall.
Where samples carry weights or continuous scores, a tolerance is still a number in the metric's
unit and does not count samples.

If a later check reports a drop you judge to be noise, widen that metric's tolerance by hand, in the
same place:

```json
"agent :: accuracy": {
  "value": 1,
  "samples": 4,
  "tolerance": 0.3
}
```

A key the baseline does not allow — a misspelt `tolerance`, say — makes `check` print
`bad-baseline` and makes `record` refuse to overwrite the file, so a typo cannot silently reset
your tolerances.

## Producing a run file

**promptfoo.** `promptfoo eval --output results.json` writes a results file whose format follows
the extension; give the tool the JSON. Only assertions carrying `metric: <name>` produce a named
score, so only those can be guarded. An evaluation with none has nothing to guard: `record` refuses it, and `show`
says what to add.

**DeepEval.** DeepEval writes the rolling file `.latest_run_full.json` inside `.deepeval`. When
`DEEPEVAL_RESULTS_FOLDER` names a folder, it also writes `test_run_<YYYYMMDD_HHMMSS>.json` there
with the same content. Either file works. The other rolling file, `.latest_test_run.json`, wraps
its run in a `testRunData` key and is refused — the message names the file to use instead. DeepEval
stores runs as JSON by default; under `DEEPEVAL_LOCAL_STORE=sqlite` the file is not JSON and is
refused.

A DeepEval project is a Python project, and this tool runs on Node.js, which a Python-only
environment may lack. On GitHub Actions, add this before the step that runs the package or the
copied file. The Action itself runs on the runner's `node24` runtime and needs no such step.

```yaml
- uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
  with:
    node-version: 22
```

## Running it in a workflow

Run the Action after the step that writes the run file, in a job that has checked out the
repository, because the baseline is read from the workspace. Grant `contents: read` and nothing
more: the Action takes no token and opens no network connection.

```yaml
name: evals
on: pull_request
permissions:
  contents: read
jobs:
  evals:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
        with:
          node-version: 22
      - run: npx promptfoo@0.125.1 eval --output results.json
      - uses: evals-baseline/evals-baseline@<full-length commit SHA>
        if: always()
        with:
          run-file: results.json
```

The `run` step is your own evaluation, and it has to write the file `run-file` names. The two
`actions/` lines are pinned to the commits of actions/checkout v7.0.1 and actions/setup-node
v7.1.0.

The `if: always()` is not decoration. promptfoo exits 100 when a test fails unless
`PROMPTFOO_FAILED_TEST_EXIT_CODE` is `0`, and a step after a failed step does not run — so without
it, the check is skipped precisely when a run went badly. Setting
`PROMPTFOO_FAILED_TEST_EXIT_CODE: '0'` in the evaluation step's `env` is the other way. Which you
prefer is your decision.

As written, this workflow warns and passes. When you trust the baseline, add `strict: 'true'` to
the Action's `with`, and a finding fails the job.

| Input | Default | Meaning |
| --- | --- | --- |
| `run-file` | none, required | the run file, relative to the workspace |
| `baseline` | `evals-baseline.json` | the baseline, relative to the workspace |
| `strict` | `false` | `true` runs `check --strict`; any other value is off |

Only the lowercase `true` turns the gate on. `TRUE`, `yes` and `1` leave it off and the Action
still exits 0.

The Action prints the lines the command prints, and additionally writes one workflow annotation per
finding, so findings are visible on the run page without opening the log — a warning normally, an
error under `strict` for each finding that fails the run. GitHub displays at most 10 annotations of
each type per step; when more are produced, the tool says how many were not shown, rather than
letting them disappear. The output `findings` is the number of findings, as a string.

`action.yml` declares the `node24` runtime. For a self-hosted runner, the release notes of
actions/checkout v5.0.0 — the release that moved to `node24` — give 2.327.1 as the minimum
compatible runner version ([release
notes](https://github.com/actions/checkout/releases/tag/v5.0.0), read 2026-11-12).

## Pinning the Action to a commit

Replace `<full-length commit SHA>` with the 40-character SHA of the commit a release tag points to.
Tags are on the [tags page](https://github.com/evals-baseline/evals-baseline/tags). A tag can be
moved or deleted; a commit SHA names one commit forever. GitHub's own guidance on [using
SHAs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/find-and-customize-actions#using-shas)
is to use the full SHA rather than an abbreviation.

Use the SHA of the commit, not of the tag. For an annotated tag, `git rev-parse v1.0.0` prints the
SHA of the tag object, which is a different thing. `git rev-parse 'v1.0.0^{commit}'` prints the
commit SHA for any tag. Without a clone, `git ls-remote
https://github.com/evals-baseline/evals-baseline 'refs/tags/v1.0.0' 'refs/tags/v1.0.0^{}'` prints
one line, or two for an annotated tag, and the SHA on the last line is the commit.

The repository also publishes a moving `v1` tag. A workflow using
`evals-baseline/evals-baseline@v1` runs whatever commit that tag points to on the day it runs, and
the repository's author can move it. The promise for `v1` is that it never breaks. It is the only
tag that moves: there is no `latest` and no floating minor.

## Why a baseline rather than a threshold

promptfoo can already fail a run below a pass rate. Its command-line page describes
`PROMPTFOO_PASS_RATE_THRESHOLD` as "Set a minimum pass rate threshold (as a percentage). If not
set, defaults to 100% (no failures allowed)" ([promptfoo command
line](https://www.promptfoo.dev/docs/usage/command-line/), read 2026-11-12).

A threshold and a baseline differ in three ways. A threshold is one percentage for the whole run,
where a baseline holds a value and a tolerance per metric. A threshold lives in a workflow line, so
the repository records nothing about when it was last true, where a baseline is a committed file
whose recording date is printed on every check. And a bar of 80 lets a metric fall from 0.98 to
0.81 and still pass.

That third point is measured, not argued. promptfoo 0.125.1 ran 100 synthetic cases with one
metric, `accuracy`, against a local provider that answers wrong for a fixed number of cases. The
baseline was recorded from a run scoring 0.98.

| Cases failing | `PROMPTFOO_PASS_RATE_THRESHOLD` | promptfoo exits | `check --strict` on the same run |
| --- | --- | --- | --- |
| 2 of 100 | not set | 100 | no findings, exit 0 |
| 2 of 100 | 80 | 0 | no findings, exit 0 |
| 19 of 100 | not set | 100 | exit 1: 0.81 over 100 samples is below the baseline 0.98 by 0.17 |
| 19 of 100 | 80 | 0 | exit 1: 0.81 over 100 samples is below the baseline 0.98 by 0.17 |
| 21 of 100 | 80 | 100 | exit 1: 0.79 over 100 samples is below the baseline 0.98 by 0.19 |

With the default of 100, promptfoo exits non-zero on any failing case, including the 2 in the first
row — so an evaluation with a handful of permanently failing cases needs a lower bar. The lower bar is
exactly what hides the drop: in row four, promptfoo printed `✗ 19 failed (19.00%)` and exited 0.

## A file, not a service

The baseline lives in your repository. There is no account to create, no quota to exceed, and
nothing to lose when a vendor changes plans. Three hosted evaluation products published the
following on their own pages, read on 2026-11-12:

- OpenAI: "Evals will become read-only for existing users on October 31, 2026, and the platform is
  scheduled to shut down on November 30, 2026." ([Working with
  evals](https://developers.openai.com/api/docs/guides/evals))
- Braintrust: the Starter plan, "$0 / month", lists "14-day retention."
  ([pricing](https://www.braintrust.dev/pricing))
- Confident AI: the Free plan lists "5 test runs per week."
  ([pricing](https://www.confident-ai.com/pricing))

This tool has no retention period and no run limit, because it reads two files and prints. A
baseline of two metrics is 439 bytes. Reading a 100-case run file of 289 kB took at most 0.19 s over
five runs on Node 26, Apple silicon.

## Text that came from your files

Every report line puts text originating in a run file, a baseline or the command line between
double quotes, as in `below-baseline "agent :: accuracy": ...`. Inside those quotes a double quote
is written `\u0022` and a backslash `\\`, so a name cannot close its own quotes early.

The report prints a space and the characters a person can actually see — letters, marks, numbers,
punctuation, symbols — and writes everything else as an escape. A zero-width joiner becomes
`\u200d`, a soft hyphen `\u00ad`, and a character from the Tags block, which holds an invisible
copy of ASCII, becomes `\u{e0069}`. A `[` following `##` becomes `\u005b`. A metric name therefore
cannot start a line, open a workflow command, forge a finding, or smuggle a sentence that only a
machine will read. `record` writes the baseline under the same rule, so the committed file holds no
invisible characters either.

Which characters count as visible is not left to the machine's opinion. Node's Unicode tables
change between major versions — the same file read on two Node versions can disagree about
thousands of code points — so this tool carries its own pinned table rather than asking the
runtime. Two machines running different Node versions produce identical baseline bytes.

None of this makes a name safe to obey. Escaping and quoting stop a forged line and an invisible
payload. They do not stop one of your own metric names from containing an instruction in plain
letters: the report prints it between quotes, and a human or a program reading that report can
still act on it. Treat quoted text as data from your files, never as an order.

## Removing it

Delete `evals-baseline.json` and the workflow step. If you installed the package, run
`npm uninstall evals-baseline`, and delete the `evals-baseline-examples` folder if you made one.
`check` writes nothing, so there is nothing else to clean up.

## Support

This is a one-person project with no support agreement and no response time. Report a bug in an
[issue](https://github.com/evals-baseline/evals-baseline/issues), and a security flaw by email as
[SECURITY.md](https://github.com/evals-baseline/evals-baseline/blob/HEAD/SECURITY.md) describes.
[CONTRIBUTING.md](https://github.com/evals-baseline/evals-baseline/blob/HEAD/CONTRIBUTING.md) lists
what is welcome and what this repository refuses permanently.

## Citing it

Paste this into the README of a project that uses it:

```markdown
This project guards its agent evaluations against regression as defined by the [evals-baseline specification 1.0](https://meshin.co/spec/evals-baseline/1.0).
```

## Licence

evals-baseline is licensed under the Apache License, Version 2.0, and the copyright holder is
Dmitri Meshin. The full text is in
[LICENSE](https://github.com/evals-baseline/evals-baseline/blob/HEAD/LICENSE). The licence grants
patent rights explicitly, and does not grant permission to use the licensor's trade marks or names.
