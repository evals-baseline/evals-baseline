# Verification: assertion comparison 2.0.0

This is the initial local verification record, before the executable pin and exact candidate review on 2026-12-20 UTC. Use [release readiness](release-readiness.md) for the current candidate, digests and hosted results.

The initial local implementation matched all 59 conformance vectors. The checks below used saved reports, not new framework, provider or model runs. They concern that earlier checkout, not a published release or the earlier prototype.

## Reproduce the repository checks

Run from the repository root. The full run used Node.js 25.9.0 and npm 11.21.0. Paths below are repository-relative unless stated otherwise.

| Command | Observed result |
| --- | --- |
| `npm run build` | Regenerated both programs and `dist/manifest.json`. |
| `npm test` | 1,758/1,758 passed; none skipped or cancelled. |
| `node build/build.mjs --check` | All three files matched a fresh build. |
| `node build/guards.mjs` | Three guards checked both generated programs for import, network and dynamic-code violations. Neither file triggered a guard. |
| `node build/parity.mjs` | 159 executions matched expectations: 59 package entry, 59 isolated copy and 41 local Action. |

`fixtures/vectors.json` covers 23 distinct reader cases: 11 Promptfoo and 12 DeepEval. Different commands, formats and adapters are not independent cases. Parity checks expected streams, exit and final file effects, plus Action outputs and annotations where applicable. Agreement between programs alone would miss a shared bug.

The test total includes 33 behavioral mutations and 11 exact command transcripts. `test/mutation.test.mjs` requires the original and mutated commands to produce their respective expected behaviors. A syntax fault in the mutation harness was corrected, not counted as a detected behavior change. `test/surfaces/doc-transcripts.test.mjs` checks the documented commands against registered cases.

## Decisions and counterexamples

For **each reader**, `good` gave PASS/0, `worse` REGRESSION/1, `absent` INCOMPLETE/3 and `extra` INVALID/2. Promptfoo and DeepEval each matched **4/4 statuses with exits and 4/4 exact results**, including the offline-installed package. Exact results also require the expected findings, gains and outstanding IDs, with no extras. See `docs/why-a-baseline.md` for these four cases and the separate exchange.

For W02, run `node ../../../src/cli.mjs check candidate.json --treatment swap` from each of `fixtures/promptfoo/exchange` and `fixtures/deepeval/exchange`. Both compare a saved native reference with an edited candidate. Promptfoo 0.125.1 weighted accuracy stayed 15/16; DeepEval 4.3.3 `Accuracy` stayed 3/4. Each calculation excludes four format checks. Both returned REGRESSION/1: Peru (ID ending `07`) had `excess-loss`, `hard-breach` and `new-failure`; Kenya (`01`) was a gain. These are three reasons for one regression, not three failed assertions.

All four earlier counterexamples now give the expected evidence. Eight nearby controls kept their previous outcomes. Reproduce with `node --test test/match-coverage-v2.test.mjs test/match-surplus-v2.test.mjs test/promptfoo-partial-v2.test.mjs`.

| Prior defect | Required result | Test under `test/` |
| --- | --- | --- |
| A receipt claimed a throw for an absent optional diagnostic and the gate passed. | INVALID, with `invalid` on that ID. | `match-coverage-v2.test.mjs` |
| A fully identified same-name extra hid Kenya's loss. | `unexpected` plus all three Kenya findings. | `match-surplus-v2.test.mjs` |
| A null metric in France hid the absent Kenya case. | `unsupported` plus both missing Kenya slots. | `match-coverage-v2.test.mjs`, `promptfoo-partial-v2.test.mjs` |
| A malformed verdict hid an impossible zero assertion-pass count. | `invalid-verdict` plus `prompt-assertions-passed` for the seven known passes. | `promptfoo-partial-v2.test.mjs` |

## Installation and first use

- Pack with `npm pack --offline --ignore-scripts` and install the resulting tarball in a fresh consumer directory using `npm install --offline --ignore-scripts --no-audit --no-fund` with the tarball path. All 55 installed files matched, including 36 fixtures. The standalone digest matched the local manifest. Neither check authenticates a publisher.
- The README quick start matched all 218 output bytes through a pipe and a pseudo-terminal in the checkout, installed package and isolated copy. All exited 1 as documented. Changing the treatment without a matching receipt gave INVALID/2 with `binding`.
- On Node.js 22.22.2 and 24.22.1 the standalone printed `2.0.0`, exited 1 on the exchange and 0 on a clean case for each reader. The local Action on 24.22.1 preserved existing `GITHUB_OUTPUT` content and appended the passing result fields. These were smoke checks, not full suite runs on both versions.
- A separate walkthrough used only the public guides, saved Promptfoo exports, fresh IDs, a new treatment and simulated evidence. It declared four required and four diagnostic slots. `record` returned PROPOSED/0; repeating it exited 2 without changing the proposal's digest or metadata. Matching evidence passed. The worse candidate produced the three Kenya findings and REGRESSION/1. Appending one LF without changing the receipt gave INVALID/2 with `binding`; restoring the original bytes restored PASS/0.

## Documentation and OpenSpec

Local rendering used Pandoc's GitHub-flavored Markdown, approximate GitHub CSS and Chromium 157. Nine documents at 320, 375 and 1440 px had no page-wide overflow. At 320 px five secondary tables scrolled internally; long output also scrolled. The quick start, exit actions and four measured result cells remained visible. The review covered 101 repository links and 54 fragments. This was not GitHub's renderer or an ADHD usability study.

From `.agents`, follow `.agents/rules/openspec.md` for offline settings. `openspec validate --all --strict --no-interactive --json` passed 10/10 items: eight main specs and two separate changes. Compare `openspec show implement-assertion-v2 --type change --json --deltas-only` with the eight delta files, and inspect `openspec show implement-assertion-v2 --type change --diff`.

The parser matched 210 requirement operations and 404 scenarios, including removals. The projected eight specs passed strict validation with 115 requirements and 337 scenarios. The historical study stayed separate. The projection is not a sync or archive. The main specs still carry 1.x Purpose and evidence sections. On an explicit archive request, follow the archive handoff in `.agents/openspec/specs/README.md` to refresh all eight and their references.

## Limits of the evidence

The checker verifies supplied bindings, not identity or collection honesty. Only candidate bytes may cross into the protected working directory. The launcher must protect code, paths, controls, review history and the expected treatment. In CI it must supply only the intended candidate receipt.

As `docs/baseline.md` describes, each receipt binds exact bytes, treatment and profile. The collector must independently report the scorer, version, case revision and predicate digest for every planned slot, including diagnostics. A scorer throw can look like an ordinary failed zero. The collector must report such throws in `errors`; a hash cannot reveal them. The tests used simulated receipts, not a deployed collector. They do not establish support for other producer versions or every possible native export.

No remote CI, hosted Action, Windows run, npm publication or owner archive was part of this verification. It did not measure adoption, cost or maintenance savings.
