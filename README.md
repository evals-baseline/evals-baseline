# evals-baseline

[![CI](https://github.com/evals-baseline/evals-baseline/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/evals-baseline/evals-baseline/actions/workflows/ci.yml)

A passing evaluation can still be worse than yesterday's. `evals-baseline` compares each run of
your [promptfoo](https://www.promptfoo.dev) or [DeepEval](https://deepeval.com) evaluation with one
good run that you saved, and names the score that fell.

A pipeline that fails only below a minimum pass rate cannot see a fall that stays above that line.
With a minimum of 80%, a score can drop from 0.98 to 0.81 and the pipeline still passes, because
nothing compares today's number with the last good one ([measured][why-a-baseline]). With a saved
baseline, that fall is reported.

The package ships an example run file and an example baseline, so you can read a real report
without tests of your own, without promptfoo and without an API key:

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

**You need a results file from promptfoo or DeepEval, and Node.js 22 or later.** The tool compares
that file with your saved baseline. It does not run your tests, and it reads no other tool's output.
It calls no model, needs no API key, opens no network connection and has no dependencies. You can
run it as a command, as one copied file, or as a GitHub Action.

Jump to: [set it up](#set-it-up-on-your-own-tests) · [examples by situation][situations] ·
[exit codes][exit-codes] · [GitHub Action][github-action] · [all documentation](#documentation)

## About the example report

`check` compares a run file with the baseline. The command above ends with `--strict`, which makes
`check` fail when it finds something: it exits 1 if the run is worse than the baseline, and 3 if it
could not compare the two files. Without `--strict` the command only prints, and exits 0 whatever it
finds.

Your `date:` line shows your own date and day count, because it counts from the day you run the
command; every other line should match. Commands start with `npx` because the package puts its
command in `node_modules/.bin`, which is not on your `PATH`: a bare `evals-baseline` fails with
`command not found`. The hints the tool prints leave `npx` out; add it.

[Reading a report][reading-a-report] explains each part of a report and defines the words it uses:
run file, case, metric, sample, baseline, tolerance and finding. The
[specification](https://meshin.co/spec/evals-baseline/1.0) defines what every word in that output
means. Where the README, the pages in `docs/` and the specification disagree, the specification
wins.

## Set it up on your own tests

You do not need to tune anything to start. Record at a tolerance of 0, which reports a fall of any
size, and let the check only warn. The first runs show you how far your own scores move, and you can
[set the tolerances later][choosing-a-tolerance].

1. Install the package in the project that runs your evaluation:
   `npm install --save-dev evals-baseline`.
2. Run your evaluation and keep its results file, the run file. With promptfoo that is
   `npx promptfoo eval --output results.json`. With DeepEval, [use the file it
   writes][producing-a-run-file] in place of `results.json`.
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
   workflow][workflow] shows how.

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
on their own, [choosing a tolerance][choosing-a-tolerance] shows how to measure it. When the
warnings that remain are all real, add `--strict`, and a fall fails the pipeline.

When you change your evaluation on purpose and the baseline should change with it, record again
with `--replace`: `npx evals-baseline record results.json --replace`. Without `--replace`, `record`
refuses to overwrite a baseline that the new run would change, and prints what would change. [A
record that would change the baseline][record-refused] shows both.

## Other ways to get the tool

If a dependency is unwelcome, there are two other ways: the tool as a GitHub Action, and the tool as
one file that you copy into your repository. [The GitHub Action and the single file][github-action]
shows both, pinned to a commit. The package and the single file need Node.js 22 or later; Node.js 20
reached end of life on 2026-04-30 and is not supported or tested.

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

## Documentation

- [Examples by situation][situations]: the report for each situation, who looks at it and what they
  do next.
- [Reading a report][reading-a-report]: what each part of a report means, every finding it can
  print, and how text from your files is quoted.
- [What the exit code tells you][exit-codes]: what exits 0, 1, 2 and 3 mean, and what `--strict`
  changes.
- [The GitHub Action and the single file][github-action]: a workflow, the Action's inputs, pinning
  to a commit, and the copied file.
- [Keeping the baseline][keeping-the-baseline]: producing a run file, recording again, and choosing
  a tolerance.
- [Why a baseline rather than a threshold][why-a-baseline]: the measurement, and why the baseline is
  a file in your repository.

## Removing it

Delete `evals-baseline.json` and the workflow step. If you installed the package, run
`npm uninstall evals-baseline`, and delete the `evals-baseline-examples` folder if you made one.
`check` writes nothing, so there is nothing else to clean up.

## Support

This is a one-person project with no support agreement and no response time. Report a bug in an
[issue](https://github.com/evals-baseline/evals-baseline/issues), and a security flaw by email as
[SECURITY.md][security] describes. [CONTRIBUTING.md][contributing] lists what is welcome and what
this repository refuses permanently.

## Citing it

Paste this into the README of a project that uses it:

```markdown
This project guards its agent evaluations against regression as defined by the [evals-baseline specification 1.0](https://meshin.co/spec/evals-baseline/1.0).
```

## Licence

evals-baseline is licensed under the Apache License, Version 2.0, and the copyright holder is
Dmitri Meshin. The full text is in [LICENSE][licence]. The licence grants patent rights explicitly,
and does not grant permission to use the licensor's trade marks or names.

[situations]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md
[record-refused]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/situations.md#a-record-that-would-change-the-baseline
[exit-codes]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/exit-codes.md
[github-action]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/github-action.md
[workflow]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/github-action.md#running-it-in-a-workflow
[reading-a-report]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/reading-a-report.md
[keeping-the-baseline]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md
[producing-a-run-file]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#producing-a-run-file
[choosing-a-tolerance]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/baseline.md#choosing-a-tolerance-from-your-own-noise
[why-a-baseline]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/docs/why-a-baseline.md
[security]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/SECURITY.md
[contributing]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/CONTRIBUTING.md
[licence]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/LICENSE
