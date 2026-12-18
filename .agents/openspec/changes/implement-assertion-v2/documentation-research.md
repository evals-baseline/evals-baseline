# README research: show the missed failure first

Lead with the decision: **Which check started failing, even though the total stayed the same?** Explain that the comparator reads saved results offline. That promise does not cover installation or running the evaluation.

The earlier prototype's W02 example illustrates the difference. Kenya’s recovery offset Peru’s failure in the total.

| Capital check | Reference | Candidate |
| --- | --- | --- |
| Kenya (`KE.cap`) | Failed | Passed |
| Peru (`PE.cap`) | Passed | Failed |

Promptfoo’s weighted accuracy stayed at 15/16. DeepEval’s accuracy stayed at 3/4. **Peru regressed.** The independent 2.0.0 replay reproduced that exchange for both readers with native references and edited candidates. Don't describe the candidates as live collections.

## Make it easy to resume

- Use task headings: **Run the example**, **Compare your reports**, **Read the result**. Put one topic in each paragraph. Prefer whitespace and a few task links to badges, animation or a second index. [W3C focus](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o5-user-focus/) and [concise text](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o3p05-succinct-text/) are supplemental guidance, not proof of WCAG conformance or ADHD usability.
- [GitHub generates an outline from headings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes). Link longer guides and help with descriptive relative links. [Collapse](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-collapsed-sections) optional report internals, never prerequisites, trust boundaries or exit meanings.
- Keep [tables](https://www.w3.org/WAI/tutorials/tables/tips/) narrow, one fact per cell. [Leave a blank line before each table](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-tables). Name outcomes in words, [not color alone](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), and [explain the numbers](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o3p13-numerical-alternatives/).

## Teach one complete run

1. [State requirements first](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o4p07-step-instructions/). Start with saved fixtures, not a model or login. Name the trusted reference, reviewed rules and candidate. Tell readers the example intentionally fails, as [pytest does](https://docs.pytest.org/en/stable/getting-started.html). Separate copyable commands from output. Explain the ID and action before long machine-readable lines.
2. Offer two separate export guides. [Promptfoo JSON](https://www.promptfoo.dev/docs/configuration/outputs/#json-output) exposes `gradingResult?.componentResults`; a [weighted threshold](https://www.promptfoo.dev/docs/configuration/expected-outputs/#setting-a-score-requirement) can override individual verdicts. [DeepEval local storage](https://deepeval.com/docs/evaluation-local-backend-storage#json-default) distinguishes `DisplayConfig(results_folder=...)` from CLI `DEEPEVAL_RESULTS_FOLDER`. Identify the JSON run file, not a cache. Logged-in runs can also upload results. Document only verified versions, formats and additional comparator inputs.
3. Adapt [Ruff’s exit guide](https://docs.astral.sh/ruff/linter/#exit-codes) into **Result | What to do**. Put the exit beside the status. Distinguish a regression from missing evidence or invalid input. Like [Jest snapshot review](https://jestjs.io/docs/snapshot-testing), investigate before replacing the reference.

## Report what was measured

Publish the repeatable command, versions, corpus and counts per reader. Separate correct verdicts from exact findings. In the 2.0.0 replay, `good`, `worse`, `absent` and `extra` matched 4/4 statuses and 4/4 exact results for each profile. The full replay covered 59 vectors, 23 reader cases and 159 local executions. Those counts describe fixture coverage, not model quality.

In the original 375 px rendering, the last column hid the exact denominator and the next action. Long transcript lines also hid the treatment and reason codes. Use **Reader | Status | Exact**, two-column exit tables and short shell continuations. This is a layout observation, not user testing.

## Sources after archiving

Repository-root paths stay independent of the OpenSpec change directory: `CONTRIBUTING.md` defines the transcript conventions, `fixtures/vectors.json` supplies the replay cases, and `fixtures/promptfoo/exchange/` and `fixtures/deepeval/exchange/` hold the examples. `docs/why-a-baseline.md` gives the arithmetic and counting rule. Run `node build/parity.mjs` at the repository root.

The earlier `evaluate-assertion-comparison` change's `prototype-results.md` (W02) and the local draft `docs/assertion-level-comparison.md` are background only. They are not prerequisites for a shared checkout. Temporary screenshots and replay logs are not archival sources. Use the saved corpus and guides rather than links into a change directory or a temporary folder.
