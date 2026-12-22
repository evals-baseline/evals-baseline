# Contributing

## What is welcome

Small fixes, clearer examples and counterexamples that make a wrong decision reproducible are
welcome. Start with the [README](README.md) and [examples by situation](docs/situations.md).
For security problems, use the [private reporting channel](SECURITY.md).

Include the exact commit, Node version, entry point, expected status, exit code and findings.
Use a minimal **synthetic** example, never a private run or credentials. Distinguish a native
export from an intentionally edited example. Say which facts the collector independently observed.

## What this repository refuses, permanently

Within 2.x: three entry points, two readers, two verbs and four check statuses. The package and
single file support `record` and `check`. The GitHub Action only checks. The two profiles are
`promptfoo@0.125.1` and `deepeval@4.3.3`.

The rule is fixed: an entry leaves the list only by a new major version of the specification, never by a pull request.

| Refused | Why |
| --- | --- |
| Hosted services, accounts or network access | The comparison runs locally on saved files. |
| Models, judges or paid APIs | Evaluation and collection happen upstream. |
| Telemetry, update checks or status APIs | No report data or usage signals leave the checker. |
| A third reader or neutral run format | Verify the evidence the two native profiles actually supply. |
| Statistical tests, retries or best-of selection | Each planned trial must stand on its own. |
| Global, relative or check-time allowances | Review one explicit absolute allowance per required slot. |
| Automatic promotion or approval | A new reference or exception needs a human decision. |
| Candidate-selected controls or proof | An exporter cannot vouch for its own execution. |
| Aggregate fallback or migration by inference | An average cannot reconstruct individual checks. |
| Multiple suites or merged references | One comparison has one manifest and one reference. |
| Time-based verdicts | The same evidence must not age into a different decision. |
| Advisory mode or failure switches | No flag, environment variable or configuration bypasses a non-pass. |
| Bots, comments or repository writes | The Action reports through the runner, not pull-request comments. |
| Additional report formats or a library API | Use the documented text or JSON command output, not another integration surface. |
| Moving aliases for the breaking change | Pin reviewed immutable bytes instead of silently changing behavior. |

For requests on this list, the one-line answer is:

> This is on the refusal list, which the specification fixes; changing it is a new major version of the specification, not a pull request.

## Changing the code

Use Node.js 22 or later. The comparator uses built-ins. You don't need model credentials,
Promptfoo or DeepEval to replay the saved corpus.

1. Write a failing test that changes an observable decision. Include a nearby case that should still pass. Check the exact status, exit, findings, gains and outstanding IDs, not just whether the process ran.
2. For a reader change, preserve the original export bytes. Keep edited negatives separate. Isolate the defect under test so an unrelated hash mismatch cannot hide it.
3. Test the smallest relevant cases first. `node --test test/examples-v2.test.mjs` covers the documented examples. Run `npm test` for the repository tests before proposing the change.
4. Change source, not generated files. The build uses `src/`, `build/entries/` and `build/lib/layout.mjs`. Run `npm run build` and keep `dist/action.mjs`, `dist/evals-baseline.mjs` and `dist/manifest.json` together.
5. Run `npm run build -- --check` to compare a fresh build with the checked-in artifacts. Run `npm run parity` to compare applicable package, standalone and local Action results with the saved expectations. Agreement among implementations alone is not enough.
6. Run `npm run guards` for repository safeguards. Never supply secrets or invoke live evaluators to make a saved-file test pass. Local Action tests do not prove a hosted runner is secure.

## Reading the hosted consumer checks

`Verify protected consumer` is red on every run, by design. Most of its scenario jobs hand the consumer
rule a forged or non-passing result and must fail, because refusing a result exits 1.
The `audit` job is the verdict. Its step summary on the run page says PASS or FAIL with the counts,
and a red `audit` job or a FAIL summary means a scenario deviated from the design.

`Verify protected consumer cancellation` is meant to end cancelled. Its jobs stall in a cancellation
window so the run can be cancelled while they stall. A run that ends failed with
`Cancellation window expired` was not cancelled in time.

## Changing the documentation

Keep [the README](README.md) short enough to scan. Show a reader what to run, the expected
result and the next action. Mark intentional nonzero exits before the command. Use public repository
links from the README so npm readers can open guides that aren't part of the package.

Use the registered fixture files, exact treatment and working directory. Keep transcript cases,
link checks, pin templates and finding tables aligned with `test/surfaces/`. Keep count denominators
explicit. Don't claim a published version, a real collection, hosted execution or measured performance
on the strength of a local fixture.

When a guard goes red, fix the document. Extend a guard when the documents change shape; do not relax one to get a change through.
