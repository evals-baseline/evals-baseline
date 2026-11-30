# Examples by situation

Part of the [evals-baseline documentation](../README.md#documentation).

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

## A score fell

**What happened.** A metric now scores lower than the baseline allows. Here `agent :: accuracy`
holds 0.75 where the baseline holds 1, over the same 4 samples, and the tolerance is 0. This is the
report from [the front page](../README.md), printed from the copied folder.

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

## Fewer samples than the baseline holds, and a score fell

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

## A metric disappeared from the run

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

## A test failed to run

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

## The tests are not the ones that were recorded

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

## More samples than the baseline holds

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

## The run file is missing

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

## The baseline is missing

**What happened.** The check looked for the baseline at the path it was given (`--baseline
missing-baseline.json` here, or `evals-baseline.json` in the current folder when none is given) and
found no file, so nothing was compared. Likely causes are a baseline that was never committed, a
check that runs in another folder, and a job that did not check out the repository first.

**Who looks.** The owner of the pipeline. Under `--strict` this is exit 3: nothing was evaluated,
which is not the same as your model getting worse.

**What they do next.** Commit `evals-baseline.json` ([step 5](../README.md#set-it-up-on-your-own-tests) of the
set-up), or fix the path or the folder. The hint at the end of the finding leaves out `npx`, and the
first `record` also needs `--tolerance`; use the command from step 3.

```text
$ npx evals-baseline check run-good.json --baseline missing-baseline.json --strict
evals-baseline 1.0.0 (specification 1.0) check "missing-baseline.json"
no-baseline: no baseline at "missing-baseline.json"; nothing was compared; record one with: evals-baseline record <run-file>
evals-baseline: 1 finding; exit 3 (--strict)
```

## A run with no named metric

**What happened.** The run has results, but no assertion in it carries a `metric:` name, so it holds
no score that the tool can guard. `record` refuses and writes nothing.

**Who looks.** Whoever writes the promptfoo configuration.

**What they do next.** Add `metric: <name>` to each assertion you want guarded, run the evaluation
again and record that run.

```text
$ npx evals-baseline record run-unnamed.json --tolerance 0
evals-baseline 1.0.0 (specification 1.0) record: refused: no named metric in this run; add "metric: <name>" to the assertions you want guarded; nothing written
```

## A tolerance that disagrees with the one the baseline holds

**What happened.** The baseline already holds a tolerance for each metric (0, in the example
baseline), and `record` keeps what it holds. `--tolerance 0.05` would change it, so `record`
refuses and writes nothing. A flag never changes a tolerance, so a stray flag cannot reset what you
set.

**Who looks.** Whoever tunes the tolerances.

**What they do next.** Edit `tolerance` in `evals-baseline.json` by hand, then commit it. [Choosing a
tolerance](baseline.md#choosing-a-tolerance-from-your-own-noise) says which number to put there.

```text
$ npx evals-baseline record run-good.json --tolerance 0.05
evals-baseline 1.0.0 (specification 1.0) record: refused: --tolerance 0.05 would change the tolerance of 2 metrics that the baseline already holds, and record keeps those; edit them in the baseline, or leave --tolerance out; nothing written
note: "agent :: accuracy": the baseline holds the tolerance 0
note: "agent :: format": the baseline holds the tolerance 0
```

## A record that would change the baseline

**What happened.** You ran `record` over a baseline that already exists, with a run that differs
from it. Here the run is the one from [the front page](../README.md), in which `accuracy` fell
by 0.25.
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
