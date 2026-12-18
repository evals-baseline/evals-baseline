# Reporting Specification

## Purpose

Define the text, ordering and process verdict for `check`, `show`, `record` and `--version`. [Comparison](../comparison/spec.md) defines the four metric rules and case digest. The command parser, file formats and GitHub Action annotations have separate contracts. Vector IDs below refer to `fixtures/vectors.json`.

### Evidence by requirement

- **Deliver line-oriented terminal output** — Evidence: `src/cli.mjs` (`ignoreClosedReader`), `src/command.mjs` (`cli`, `outcome`), `src/render.mjs` (`renderVersion`), `test/surfaces/broken-pipe.test.mjs`, `test/surfaces/surfaces.test.mjs`, `X-version`.
- **Distinguish missing files, refusals and internal errors**; **Report run failures against a readable baseline**; **Describe caught exceptions without a stack trace** — Evidence: `src/command.mjs` (`runCheck`, `examine`, `readInput`, `runShow`, `recordRun`), `src/describe.mjs` (`describeFinding`), `test/check-unreadable-baseline.test.mjs`, `test/command-check.test.mjs`, `test/command-record.test.mjs`.
- **Render a check in baseline context**; **Separate finding lines from notes and summary** — Evidence: `src/render.mjs` (`render`, `dayNumber`, `summaryText`), `src/command.mjs` (`runCheck`), `test/render.test.mjs`, `test/command-check.test.mjs`.
- **Explain findings and notes with their actual operands**; **Describe score and sample losses**; **Format numbers and count nouns** — Evidence: `src/describe.mjs` (`describeFinding`), `src/quantise.mjs` (`formatQuantised`), `test/describe.test.mjs`, `test/quantise.test.mjs`, `test/text-equivalence.test.mjs`.
- **Advise about small drops only at zero tolerance**; **Distinguish possible noise from a verdict** — Evidence: `src/describe.mjs` (`isFallInsideNoise`, `unsetToleranceSentence`), `test/describe-unset-tolerance.test.mjs`, `test/describe.test.mjs`.
- **Summarize all findings and choose a single verdict**; **Print the verdict and the effect of strict mode** — Evidence: `src/render.mjs` (`exitCodeOfFinding`, `strictExitCode`, `summaryText`), `test/exit-codes.test.mjs`, `test/render.test.mjs`, `test/command-check.test.mjs`.
- **Show what the reader could use**; **Separate show notes from whole-file refusal** — Evidence: `src/render.mjs` (`renderShow`), `src/command.mjs` (`runShow`), `test/render-show.test.mjs`, `test/command-show.test.mjs`.
- **Explain record decisions and preview refused replacements**; **Preview changes before replacing a baseline** — Evidence: `src/render.mjs` (`renderRecordRefusal`), `src/record.mjs` (`replaceRefusal`), `test/command-record-refusals.test.mjs`, `test/command-record-tolerance.test.mjs`, `test/command-record-replace.test.mjs`, `test/record-replace.test.mjs`.
- **Report successful writes and findings they replace**; **List findings against the previous baseline** — Evidence: `src/render.mjs` (`renderRecordUnchanged`, `renderRecordWritten`), `src/command.mjs` (`findingsReplaced`), `test/command-record.test.mjs`, `test/command-record-replace.test.mjs`.
- **Delimit data and make nonprinting text visible**; **Select printable code points**; **Escape nonprinting characters and command markers**; **Preserve visible text as untrusted data** — Evidence: `src/printable.mjs` (`datum`, `printable`, `printedRanges`), `test/datum.test.mjs`, `test/printable.test.mjs`, `test/printable-edition.test.mjs`, `test/printable-ink.test.mjs`, `test/support/printable-oracles.mjs`, `test/render-escape.test.mjs`, `test/command-check-escape.test.mjs`, `test/command-record-escape.test.mjs`.

## Requirements

### Requirement: Deliver line-oriented terminal output

The CLI SHALL write command reports to stdout as plain text, one LF after each line, without a separate JSON report or terminal styling. The banner is `evals-baseline <package version> (specification 1.0)` with the installed version substituted. A valid `--version` prints just the banner and exits 0. Usage errors SHALL instead use stderr, exit 2 and produce no report. A closed reader (`EPIPE` on stdout or stderr) does not change the selected exit code; other stream errors are not swallowed.

#### Scenario: Bad arguments are not failed comparisons

- **WHEN** the run operand is missing
- **THEN** only the usage line goes to stderr (`X-usage-no-run-file`).
- **AND** an unknown flag instead adds `evals-baseline: unknown flag "--frobnicate"` before usage for that flag (`X-usage-unknown-flag`). Neither result includes a finding or summary.

#### Scenario: A downstream process closes the pipe early

- **WHEN** the stdout reader closes during a strict regression or the stderr reader closes during a usage error
- **THEN** the selected exit remains 1 or 2 respectively, not a new verdict about the pipe. This does not guarantee the reader received the full report.

### Requirement: Distinguish missing files, refusals and internal errors

For `check`, the command SHALL first establish a readable baseline. A baseline failure ends examination before the run. Report one finding, not one per metric:

| Condition | ID and reported context |
| --- | --- |
| Baseline read returns `ENOENT` | `no-baseline`: path, nothing compared, hint to record one |
| Other baseline read failure with a string `error.code`, or baseline reader refusal | `bad-baseline`: path and failure code or reader problem |

#### Scenario: Neither file can be read

- **WHEN** the baseline is missing, even if the run is also missing
- **THEN** only `no-baseline` appears, without a date; the literal hint ends in `evals-baseline record <run-file>` (`S8-no-baseline-strict`). This hint omits the tolerance choice required for new keys.
- **AND** a zero-byte baseline instead reports `bad-baseline` with `not JSON`, not `no-baseline` or a quiet pass.

### Requirement: Report run failures against a readable baseline

A whole-run failure SHALL end examination before metric comparison and produce one finding, not one per metric:

| Condition | ID and reported context |
| --- | --- |
| Run read failure with a string `error.code`, including `ENOENT`, or run reader refusal | `bad-run`: path and failure code or reader problem |
| Run from the other tool | `bad-run`: run path and both tools with their shapes |

#### Scenario: File errors and reader problems use different wording

- **WHEN** either file fails to load
- **THEN** for a `cannot read` message, `ENOENT` prints as `not found`; other reported filesystem codes retain their spelling. A reader refusal prints the quoted path followed by its problem.

#### Scenario: The baseline succeeded before the failure

- **WHEN** the run is missing after a valid baseline was read
- **THEN** `bad-run: cannot read "no-such-run.json": not found` follows the baseline details and date in `S8-missing-run-file-strict`.
- **AND** refused JSON and a different tool also keep the baseline details but explain the specific refusal or mismatch (`S8-not-json-strict`, `S8-other-tool-strict`).

### Requirement: Describe caught exceptions without a stack trace

An unexpected exception caught during examination, including a read failure without a string `error.code`, SHALL produce one `internal-error`: quoted message, or string form of a non-Error throw, not a stack trace. An exception caught inside `show` or `record` instead appears in that verb's refusal. These are not guarantees about errors outside the command's catch boundaries, such as an output stream failure.

#### Scenario: Examination throws unexpectedly

- **WHEN** a reader throws an unexpected range error during a check
- **THEN** the report labels it `internal-error`, not malformed input or missing metrics; the exception wording can depend on the runtime (`S11-reader-throws-a-range-error-strict`).

### Requirement: Render a check in baseline context

`render` SHALL print the banner followed by ` check ` and the quoted baseline path. Only if a baseline was read, append `: `, its tool, quoted version or `version unknown`, metric count and case count. Then print a `date:` line for that baseline. Use the recorded UTC calendar date and the check's UTC date, not elapsed 24-hour periods. Report the same day, days before or days after using Gregorian calendar differences. Age and future dates do not alter the verdict.

#### Scenario: Time advances with the same inputs

- **WHEN** a baseline recorded on `2026-09-02` is checked on `2026-11-11` and `2027-11-11`
- **THEN** the date line says `70 days before` and `435 days before` respectively, without changing the score finding (`S2-promptfoo-one-case-wrong-strict`, `S7-promptfoo-one-case-wrong-a-year-later-strict`).

#### Scenario: Midnight and clock skew

- **WHEN** the recorded instant is `2026-11-10T23:59:59.999Z` and the check day is `2026-11-11`
- **THEN** the report says `1 day before this check on 2026-11-11`.
- **AND** a record on the check day says `the same day as`; a date one day ahead says `1 day after`. None adds a finding.

### Requirement: Separate finding lines from notes and summary

After the header and any date, render every finding in comparison order, every note in note order prefixed by `note: `, then one summary. The internal result SHALL expose the printed finding lines in `findings` and only the non-advisory subset in `failing`, regardless of strict mode. Neither list contains the header, date, notes or summary. These lists are not an additional CLI output format.

#### Scenario: Sample losses accompany a provider error

- **WHEN** the report includes two `sample-count` findings and one `run-error` note
- **THEN** the findings precede the note and the summary. Both lists contain the two sample losses but not the provider error (`S4-promptfoo-provider-error-strict`).

### Requirement: Explain findings and notes with their actual operands

`describeFinding` SHALL begin a finding with its exact ID, a space and quoted key when present, then `: `. A key is not omitted just because it is empty.

| ID | Content |
| --- | --- |
| `cases-changed` | Baseline and run counts and digests, then advice to re-record if the change is intended |
| `missing-metric` | Baseline value over its samples and the absence of that key in this run |
| `unreadable-metric` | The reader's reason for refusing the guarded key |

#### Scenario: A missing key and a refused key need different explanations

- **WHEN** the run omits `agent :: format` but the baseline names it
- **THEN** `missing-metric "agent :: format":` reports `1 over 4 samples` in `S1-promptfoo-format-removed-strict`. A refused key instead gets the reader's reason, as in `S9-deepeval-lower-is-better-named-strict`.

### Requirement: Describe score and sample losses

The report SHALL explain score and sample losses separately, even for the same key.

| ID | Content |
| --- | --- |
| `below-baseline` | Run value and samples, baseline value and samples, drop and tolerance, with the small-drop wording when applicable |
| `sample-count` | How many samples the baseline holds and how many this run holds |

#### Scenario: Two rules explain one regression

- **WHEN** `Accuracy` falls from 1 over four samples to `0.666667` over three at tolerance 0
- **THEN** `below-baseline "Accuracy":` reports the two spans and drop `0.333333` before `sample-count "Accuracy": the baseline holds 4 samples and this run holds 3` (`S4-deepeval-fewer-samples-and-a-drop-strict`).

### Requirement: Format numbers and count nouns

The report SHALL use plain decimals for quantized scores, drops and tolerances, with a leading zero for fractions, up to six fractional digits and no trailing fractional zeros, empty point, exponent or negative zero. Use singular count nouns only for one, except literal reader and note text such as `metric(s)` and `sample(s)`.

#### Scenario: A fractional drop exceeds the allowance by one millionth

- **WHEN** the drop and tolerance in millionths are `20001` and `20000`
- **THEN** the report prints `0.020001` and `0.02` (`S2b-promptfoo-0.899999-strict`).

#### Scenario: All five note kinds carry different information

- **WHEN** comparison supplies all five kinds of notes
- **THEN** `metrics-only-in-run` gives the full number of `metric(s) only in this run, not compared (rule 3)` and the sorted quoted keys. It prints at most ten keys followed by `, and N more` if needed.
- **AND** `more-samples` gives the key and both counts; `run-error` repeats the reader's error text; `refused-metric` says the quoted key cannot be read and why; `tool-version-changed` names the tool and both quoted versions. The internal kind strings are not printed as finding IDs.
- **AND** notes alone end in `evals-baseline: no findings` (`S3-deepeval-metrics-added-strict`, `S4-promptfoo-more-samples-strict`, `S9-deepeval-lower-is-better-not-named-strict`).

### Requirement: Advise about small drops only at zero tolerance

For `below-baseline`, the description SHALL use the special advice only when the quantized tolerance is zero and the drop is strictly less than 8,400 millionths (`0.0084`). Keep the key, both scores and counts, drop and zero tolerance. The advice changes neither ID nor exit code.

#### Scenario: The threshold is exclusive

- **WHEN** a drop of `0.008399` exceeds zero tolerance
- **THEN** the advice appears and the finding still fails strict mode with 1. At `0.0084` the ordinary comparison sentence appears instead.

#### Scenario: A nonzero allowance has already been chosen

- **WHEN** the drop is `0.000002` and tolerance is `0.000001`
- **THEN** the ordinary `below-baseline` sentence applies despite the small drop. A drop equal to that tolerance has no finding and no advice.

### Requirement: Distinguish possible noise from a verdict

The special advice SHALL suggest an unset tolerance and possible noise, not proof of either. It recommends rerunning the unchanged suite to measure variation per metric, setting tolerances in the baseline and consulting the README. It says to treat the drop as real if zero was intentional.

#### Scenario: The user intentionally accepts no drop

- **WHEN** a drop of `0.000001` exceeds an intentional zero tolerance
- **THEN** the advice still appears but tells the user to treat the drop as real. It does not silently raise the tolerance.

### Requirement: Summarize all findings and choose a single verdict

For a rendered check, the ordinary exit SHALL be 0. `--strict` SHALL select the first applicable row below. Severity depends on IDs, not the order or number of lines.

| Priority | Any finding in this group | Strict exit |
| --- | --- | --- |
| First | `missing-metric`, `below-baseline`, `sample-count` | 1 |
| Second | `unreadable-metric`, `no-baseline`, `bad-baseline`, `bad-run`, `internal-error` | 3 |
| Otherwise | Only `cases-changed`, or no findings | 0 |

#### Scenario: A confirmed regression outranks an incomplete check

- **WHEN** a check finds `cases-changed`, `unreadable-metric` and `sample-count`
- **THEN** the report counts three findings and two failing lines. Strict mode exits 1, not 3. Without `sample-count` the strict exit is 3 even though some keys could be compared.

### Requirement: Print the verdict and the effect of strict mode

The summary SHALL count every finding, including advisory ones, but never notes. Use `evals-baseline: no findings` for zero. Otherwise start with `evals-baseline: N finding` or `evals-baseline: N findings`. For a nonzero strict verdict `C`, append `; exit C (--strict)` in strict mode, or `; warning only, exit 0 (pass --strict to exit C)` in ordinary mode. With only advisory findings, append `; warning only, exit 0 (cases-changed never fails --strict)` in either mode.

#### Scenario: Ordinary mode reports failure without failing the process

- **WHEN** there is no baseline
- **THEN** the ordinary report names the problem and suggests strict exit 3; strict mode actually exits 3 (`S8-no-baseline`, `S8-no-baseline-strict`). A confirmed drop instead maps to 0 and 1 respectively (`S2-promptfoo-one-case-wrong`, `S2-promptfoo-one-case-wrong-strict`).

#### Scenario: Advisory is not the same as absent

- **WHEN** only `cases-changed` appears
- **THEN** it remains in `findings` but not `failing`, the summary counts one finding and both modes exit 0 (`S5-promptfoo-case-swapped-strict`). Exit 0 alone does not establish an unchanged run.

### Requirement: Show what the reader could use

A readable `show` SHALL exit 0 and print the banner, `show`, quoted run path, tool and version, parenthesized shape, readable metric count, case count and parenthesized digest. Next print one line per readable metric in reader order: `metric "key"  value  N samples`, with two spaces between fields after the key. There is no check summary.

#### Scenario: The run is readable even though one metric is not

- **WHEN** DeepEval supplies readable `Accuracy` and `Format` but refuses `Failure rate`
- **THEN** the header says `deepeval version unknown (deepeval-test-run), 2 metrics, 4 cases (digest c8663ee8bc8a)` and two metric lines precede the reason for the refusal (`S9-deepeval-lower-is-better-show`).
- **AND** even if all keys are individually refused, the reasons replace generic empty-run advice; this is not a whole-file refusal.

### Requirement: Separate show notes from whole-file refusal

Follow the readable metrics with per-key refusal notes, then reader error notes. Only when both readable and refused sets are empty, add the tool's no-metric advice. A whole-file failure SHALL instead print a single banner line with `show: refused: ` and the reason, and exit 3.

#### Scenario: Show cannot open a missing run

- **WHEN** the command receives `ENOENT` for `missing.json`
- **THEN** the banner is followed by `show: refused: cannot read "missing.json": not found`, not a metric list or check summary.

#### Scenario: No metric has a valid sample

- **WHEN** the reader returns neither metrics nor refusals
- **THEN** promptfoo advice suggests adding `"metric: <name>"` to assertions to guard; DeepEval advice says there is no metric with a valid sample. Reader errors remain notes, not a failed `show`.

### Requirement: Explain record decisions and preview refused replacements

A refused `record` SHALL exit 3 and print the banner followed by `record: refused: `, the reason and `; nothing written`. Report the specific cause supplied by the command, including read or write failures. When supplied, follow with `note:` lines for omitted keys (`"key" not recorded: reason`), held tolerances or the replacement preview. This is a report of the command outcome, not a guarantee of atomic filesystem writes.

#### Scenario: The candidate cannot be recorded

- **WHEN** the run has errored samples
- **THEN** the refusal joins the error descriptions with `; ` and advises fixing them and rerunning, before tolerance advice (`S13-promptfoo-record-errored-sample`, `S9-deepeval-score-only-record`).
- **AND** without those errors, a no-case refusal takes priority over missing metrics. For a nonempty case set, distinguish every metric refused, with a reason for each, from no named or valid metric, with the tool's no-metric advice (`S13-promptfoo-record-no-named-metric`).

#### Scenario: A tolerance is missing or would change held values

- **WHEN** new keys have no tolerance choice
- **THEN** the refusal counts the affected metrics without naming their keys and explains `--tolerance <n>` and explicit `--tolerance 0` (`S13-promptfoo-record-unset-tolerance`).
- **AND** if `0.05` conflicts with two held tolerances of `0.02`, the refusal advises editing the baseline or omitting the flag and gives one note per conflict, naming the key and its held tolerance (`S13-promptfoo-record-tolerance-conflict`).

### Requirement: Preview changes before replacing a baseline

For an otherwise recordable replacement without consent, the refusal SHALL name the held path, old counts and date, candidate counts and `--replace`. Preview changes to the tool and case digest and then changes across the sorted union of metric keys: additions, removals with their held tolerances, quantized rises or falls with both spans, or a sample-only change. Omit unchanged metrics. Preview changes even within tolerance; this is not the check finding list.

#### Scenario: Replacement would lower a score

- **WHEN** a proposed replacement changes `agent :: accuracy` from 1 to `0.75` over four samples without `--replace`
- **THEN** a preview note says it would fall by `0.25` and shows both spans, not a `below-baseline` finding (`S13-promptfoo-record-refused-over-regression`).

### Requirement: Report successful writes and findings they replace

A successful `record` SHALL exit 0. After the banner, `record: unchanged:` names the quoted path, says it already holds these values and was not rewritten, and gives the original recorded day. `record: wrote` names the quoted path, metric count, case count, tool and version. Both variants include any `not recorded` notes for refused keys.

#### Scenario: The numbers did not change

- **WHEN** a rerun is identical or only bumps the source version
- **THEN** `record` prints `unchanged` with the old date (`S13-promptfoo-record-identical`, `S13-promptfoo-record-version-bump`). A refused additional metric still receives a `not recorded` note, as it also does on a fresh write (`S9-deepeval-lower-is-better-record`).

### Requirement: List findings against the previous baseline

After writing over a previous baseline, if comparing that baseline with the run yields findings, the report SHALL print `replaced: the previous baseline would have reported N finding(s) against this run:` with the actual singular or plural noun. Indent each finding description by two spaces in comparison order. Do not include comparison notes, an empty `replaced:` section or a check summary. Neither `record` nor `show` populates the check's `findings` or `failing` lists.

#### Scenario: A replacement succeeds despite previous findings

- **WHEN** the user permits the replacement over the `0.25` drop
- **THEN** the write line precedes `replaced:` and the indented `below-baseline` description (`S13-promptfoo-record-over-regression`).
- **AND** a replacement over a case change and two sample losses counts all three, while a replacement across tools prints the one `bad-run` mismatch. These are findings against the old baseline, not failed writes.

### Requirement: Delimit data and make nonprinting text visible

The text renderer SHALL use `datum` to delimit untrusted strings such as paths, keys, version strings and exception messages with double quotes. Inside that span, print a literal quote as `\u0022` and double a literal backslash. For non-string data in diagnostics, numbers, booleans and null use JSON spellings without enclosing quotes; arrays and objects use quoted, escaped JSON text. Reader and error reasons may quote data, but MUST NOT quote the entire reason as one field.

#### Scenario: A reader reason contains an object

- **WHEN** the invalid weight total is `{"a":1}`
- **THEN** the reason includes `"{\u0022a\u0022:1}"`. Reader problems and error descriptions can contain quoted data inside ordinary prose; the entire reason is not itself one quoted field.

### Requirement: Select printable code points

`printable` SHALL apply the pinned Unicode 15.1 repertoire to report text, including complete lines. Allow ASCII space and letters, marks, numbers, punctuation and symbols, except default-ignorable code points and seven additional blank characters: U+2800, U+FFFC, U+13441, U+13442, U+16FE4, U+11D45 and U+11D97.

#### Scenario: An apparent space is a blank symbol

- **WHEN** a name contains both ASCII space and U+2800
- **THEN** the ASCII space stays visible as a space but the report spells the blank symbol `\u2800`.

### Requirement: Escape nonprinting characters and command markers

`printable` SHALL escape code points outside the allowed repertoire with lowercase hex digits: four digits after `\u` for the basic multilingual plane, including lone surrogates, or `\u{...}` beyond it. Also escape `[` immediately after `##` as `\u005b`. Reapplying `printable` to the rendered text does not double these escapes.

#### Scenario: A name tries to add a report line or change terminal state

- **WHEN** a key contains a line feed followed by `::error::pwned` and an escape character before `[31m`
- **THEN** the text contains `\u000a::error::pwned\u001b[31m` on the original prefixed line, both as a note and as a finding (`S10-hostile-metric-note-strict`, `S10-hostile-metric-finding-strict`).
- **AND** a key starting with `::error` still follows `metric "` in `show`; `##[stop-commands]` becomes `##\u005bstop-commands]`. U+0085, U+009B, U+2028 and U+202E are escaped (`S16-hostile-names-show`).

### Requirement: Preserve visible text as untrusted data

This text convention differs from JSON file escaping and from GitHub Action annotation encoding. The report SHALL preserve visible data, including sentences that resemble instructions. It does not decide whether that text is trustworthy.

#### Scenario: Invisible and visible instructions remain data

- **WHEN** a name contains tag U+E0069, a zero-width joiner, soft hyphen and variation selector U+FE0F
- **THEN** the report exposes them as `\u{e0069}`, `\u200d`, `\u00ad` and `\ufe0f` (`X-injection-hidden-sentence-check`).
- **AND** ordinary visible words remain inside the quoted name. Embedded quotes and a trailing backslash cannot close the span as raw input (`X-injection-plain-sentence-show`, `X-injection-quote-and-backslash-show`).
