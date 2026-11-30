# What the exit code tells you

Part of the [evals-baseline documentation](../README.md#documentation).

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
stays green. [The run file is missing](situations.md#the-run-file-is-missing) shows the report.

Once the baseline is committed and you trust it, turn on `--strict`, so that a missing run file or
a missing baseline fails the build instead of passing it quietly.
