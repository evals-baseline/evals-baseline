# Reading a report

Part of the [evals-baseline documentation](../README.md#documentation).

## The words the report uses

- A **run file** is the results file that one run of your evaluation writes.
- A **case** is one test in your evaluation. A **metric** is a named score that the cases produce,
  such as `accuracy`.
- A **sample** is one scored result for a metric. A metric's value is the average of its samples.
- The **baseline** is the file `evals-baseline.json`, which you commit. For each metric it holds the
  value from one good run, the number of samples behind that value, and a tolerance.
- A **tolerance** is how far a metric may fall below its baseline value before the tool reports it. It
  is an absolute number, in the metric's own units, set for each metric.
- A **finding** is a line of the report that says something needs a person's attention.

## The parts of a report

`check` reads two files and prints. It writes nothing, ever.

Every report has the same parts, in this order: a header, a `date:` line, a line for each finding, a
line for each note, and a summary. The header names the baseline file and says what that baseline
holds: the tool that wrote the run it came from, its number of metrics and its number of cases. The
`date:` line gives the day the baseline was recorded. It matters more than it looks: a baseline
recorded eleven months ago describes tests that may no longer exist.

A **finding** is a line that begins with a name such as `below-baseline`. A **note** begins with
`note:` and is never a finding. The distinction is deliberate: some differences deserve a mention
without deserving a failure. [The examples](situations.md) show both.

## The findings it can print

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

## Where the output appears

The tool has two output surfaces, and no other:

| Surface | Where you see it | What it holds |
| --- | --- | --- |
| Lines of text on standard output | your terminal, or the log of the step; from the command, the copied file and the Action | the report, as in every example in [Examples by situation](situations.md); a usage error goes to standard error instead |
| A GitHub workflow annotation | the summary page of the workflow run, without opening the log; from the Action only | one annotation for each finding, titled `evals-baseline`: a warning, or an error when `strict` is on and the finding fails the run; at most 10 of each level, then one notice that says how many were left out |

There is no other way to get a report: no JSON, SARIF, JUnit or job-summary form of it.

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
