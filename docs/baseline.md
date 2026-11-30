# Keeping the baseline

Part of the [evals-baseline documentation](../README.md#documentation).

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

## Recording again

`record` writes the baseline and nothing else. Nothing updates it automatically, not a pass and not
a failure. It changes when a person runs `record` and commits, which is the point: the baseline is
a deliberate statement about what good looks like, not a running average that drifts.

When no baseline exists, `record` writes one. When one exists, `record` replaces it only with
`--replace`. Without `--replace` it refuses, writes nothing and lists what would change, so you
cannot overwrite a baseline by accident. [A record that would change the baseline](situations.md#a-record-that-would-change-the-baseline)
shows the refusal and then `--replace`. If the old baseline would have reported findings against the
new run, they are listed under `replaced:` so you can see what you are accepting. If the new
baseline would be identical but for the timestamp and tool version, `record` prints `unchanged` and
leaves the file alone, and needs no `--replace`.

For a metric the baseline has not seen, `record` needs `--tolerance <n>` and stores that number.
For a metric it already holds, `record` keeps the stored tolerance, and `--tolerance` must either
be omitted or name that same number. [A tolerance that disagrees with the one the baseline
holds](situations.md#a-tolerance-that-disagrees-with-the-one-the-baseline-holds) shows the refusal.

`record` refuses, exits 3 and writes nothing when the run file cannot be read, has errored samples,
holds no cases, or holds no guardable metric; when an existing baseline cannot be read, because
recording over it would discard its tolerances; when no tolerance was given and a metric has none;
when `--tolerance` disagrees with a tolerance already held; when the new run would change an
existing baseline and `--replace` was not given; or when the baseline cannot be written.

Each refusal ends with `nothing written`. A refused `record` never leaves a partly-written file
behind, including when the disk fills mid-write: the baseline is written to a temporary file and
moved into place in one step, so you keep either the old file entire or the new one entire.

## Choosing a tolerance from your own noise

You do not need this to start. [Step 3](../README.md#set-it-up-on-your-own-tests) records at a tolerance of 0,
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
nothing. Here it is on the packaged example `run-good.json`, copied into a folder of your project as
[Examples by situation](situations.md) describes:

```text
$ cp -R node_modules/evals-baseline/fixtures/promptfoo evals-baseline-examples
$ cd evals-baseline-examples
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
