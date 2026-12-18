# Publication readiness: evals-baseline 2.0.0

**NO-GO.** The corrected working copy passed local verification. It is not a reviewed release commit. Native Windows, hosted v2 CI, a protected hosted consumer, release pins and npm publisher evidence are still missing. The owner authorized verification only. This review did not push, tag, dispatch a workflow, exchange tokens, stage or publish. The [initial local run](verification.md) remains historical. See the [readiness checks](tasks.md#5-publication-readiness-checks) and [external prerequisites](tasks.md#6-release-prerequisites).

## Evidence for the working copy

These SHA-256 values identify local 2.0.0 bytes, **not Git revisions**. Reproduce from an isolated copy without credentials, Git data, private drafts or caches. Recheck affected evidence after any change.

| Input or artifact | SHA-256 |
| --- | --- |
| Tested source set | `515e4113e24a759e5d93b7dfc8a29086a7b1c8c50dfcee7853376f56de7fd1cd` |
| `src/cli.mjs` | `726990c7d627abe3af199398a55dede29e8b3c3d9ac87ffc9462ed31d8a89876` |
| `dist/evals-baseline.mjs` | `3fb9de2a5233280be7ccfb77a2a81d30e212ac9988b9230bc1bf216f87a82f9d` |
| `dist/action.mjs` | `6f67a69e1290b9ee802d250bc564c8b52cee2f06444fc9fa018e302643d1b898` |
| `dist/manifest.json` | `0ccd4bf1ba37d61da9312104ffa01b6bd299e7037dfa4d2b21b880ae9646d081` |
| `evals-baseline-2.0.0.tgz` | `9219d6222ed71cd6dcb03a8ba2da4e732d3ba61f39691dc995b7db67c81bb630` |

**Final local matrix.** Run `npm ci`, `npm test`, `node build/build.mjs --check`, `node build/parity.mjs` and `node build/guards.mjs` in order. All five exited 0 in each ARM64 environment: Debian 12 containers on Node 22.24.0 (npm 10.9.9), 24.24.0 and 26.15.1, and macOS on 24.24.0 (npm 11.21.3 except Node 22). Each ran **1,948/1,948** tests, none skipped or cancelled, including 33 behavioral mutations and 11 transcripts. This was not hosted Ubuntu CI.

Separately, both CLIs matched stdout, stderr and exit in **126/126** calls: those three Linux runtimes plus macOS 22.0.0, 22.24.0, 24.24.0 and 26.15.1. For each CLI, check the version and both readers: good-again PASS, exchange REGRESSION (three reasons on 07 and gain 01), extra INVALID `unexpected`, wrong treatment INVALID `binding`.

**Package.** On macOS ARM64, Node 25.9.0 and npm 11.21.0, two separate `npm pack --offline --ignore-scripts` runs produced identical tarballs: 55 files, 40,975 compressed and 397,196 unpacked bytes. Every file matched source. Thirteen exclusions covered bundles, Action files, tests and drafts. Checks covered Apache-2.0 text, author, repository, ESM, Node ≥22, no dependencies or library entry, v3 source lock and installation integrity. From a fresh sibling consumer run `npm install --save-dev --offline --ignore-scripts --no-audit --no-fund ../evals-baseline/evals-baseline-2.0.0.tgz`. The bin link resolved to `src/cli.mjs` mode 0755. All 16 installed checks matched (good, worse, absent, extra × two readers × human/JSON), as did proposal creation, overwrite refusal, packed README examples and nine documented situations.

## Fresh evaluations and corrected decisions

Local deterministic providers and scorers ran before the fixes, without online models or telemetry. The final CLI replayed the unchanged, hash-checked exports offline. Predictions covered status, exit, findings, gains, outstanding IDs and file effects before comparison. Independent execution logs supplied profile, treatment, trial, case revision, scorer/version, predicate digest and throws. Test receipts bound exact bytes, not inferred labels. This simulated protected collection, not a production collector or signer.

Follow [baseline setup](../../../../docs/baseline.md) in a protected directory. Run `evals-baseline record reference.json --treatment pilot`, review separately, then `evals-baseline check candidate.json --treatment clean --json` with the intended treatment and receipt per case. Three records produced proposals only and refused overwrite. The recipes reproduce the comparisons, not byte-identical fresh exports.

- **Promptfoo 0.125.1, Node 25.9.0:** `promptfoo eval -c config.json -o run.json --no-cache --no-write --no-share --max-concurrency 1`. Two trials with required route and recall, zero allowed loss and diagnostic tone. Seven primary runs (14 provider calls, 42 scorer outcomes) plus two repeats; **17/17 predictions matched**. Clean passed. Genuine route failure and a throw both gave producer exit 100 and false/0. The grade gave REGRESSION/1 (`excess-loss`, `hard-breach`, `new-failure`); the observed throw in `errors` gave INCOMPLETE/3 `unscored`. Omitting the throw gave regression, not PASS. Swapping recall 1 and 0.75 preserved totals but exposed loss and gain. A diagnostic throw passed; requiring it made the same bytes incomplete. An independent loss survived a throw. Repeated exports changed hashes and rejected old receipts.
- **DeepEval 4.3.3, Python 3.15.2:** synchronous `evaluate` on parcels A/B/C, expected blue/amber/red, JSON `zone` equality, threshold 0.5, zero loss, A noncritical, B/C hard. Eight runs, 24 calls, seven exports; **12/12 predictions matched twice**. With `ignore_errors=True`, the native error had no score and needed no receipt override. C alone was INCOMPLETE; with B broken all four findings survived. With `False`, `JSONDecodeError` stopped collection at exit 1: no export or receipt. Repairing approved A while breaking B regressed despite unchanged 2/3 totals. Unchanged A passed outstanding; fixing A passed with a gain. Missing proof produced `unverified-approval` and `unapproved`.

**Adversarial controls.** Of 208 predeclared cases (106 Promptfoo, 102 DeepEval), 200 had a unique digest/treatment binding, six intentionally lacked one and two duplicated it. Cases included malformed or manipulated reports, missing/repeated trials, stale receipts and diagnostic errors. Status and exit improved from 204 to **208/208**; exact findings from 202 to **206/208** (105/106 and 101/102). In each reader a duplicate treatment failed earlier than predicted: `control:null:invalid`, not `candidate:null:binding`. Both were INVALID/2. The original predictions stand. The disclosure canary stayed redacted.

Four decisions changed to INVALID/2. Contradictory protected receipts claimed scorer throws for a Promptfoo provider outage (`failureReason: 2`, `gradingResult: null`, no scored component). Three diagnostic cases had falsely passed (candidate 07, reference 07, candidate 07+08). One required case had been INCOMPLETE; 07 is now invalid and 08 remains unscored. This required bad protected evidence, not candidate bytes alone. Restoring the permissive matcher caused five decision failures across `test/match-coverage-v2.test.mjs` and `test/promptfoo-v2.test.mjs`; clean and restored runs passed 198/198.

## Performance and limits

Darwin 25.3.0 ARM64, Node 25.9.0, Python 3.15.2. Expand the Kenya good/good-again fixtures with distinct `vars.trial` or input suffixes, two hard bits per trial, rebuilt summaries and independent synthetic receipts. Run `node evals-baseline.mjs check candidate.json --treatment candidate --json` in each collection. Time from `perf_counter_ns` before `posix_spawn` through `wait4` for that child, including startup, reads and exit, excluding generation, staging and independent checks. Divide the child's Darwin `ru_maxrss` bytes by 1,048,576. After one untimed warmup per row, interleave three rounds: ascending, descending with readers reversed, then 256/512/8/64. All 24 timed checks passed. Medians are independent; no cold-cache control, CPU pinning or latency guarantee.

| Reader | Slots | Reference/candidate bytes, excluding controls | Wall ms, median (range) | Peak RSS MiB, median |
| --- | ---: | ---: | ---: | ---: |
| Promptfoo | 8 | 9,434/9,434 | 44.49 (40.75–53.33) | 56.27 |
| Promptfoo | 64 | 60,330/60,330 | 60.73 (51.35–65.90) | 63.92 |
| Promptfoo | 256 | 234,986/234,986 | 66.42 (64.69–74.78) | 82.03 |
| Promptfoo | 512 | 468,202/468,202 | 77.70 (73.84–88.19) | 95.61 |
| DeepEval | 8 | 1,848/1,849 | 47.89 (47.55–64.04) | 54.91 |
| DeepEval | 64 | 12,866/12,867 | 49.57 (43.87–71.63) | 62.23 |
| DeepEval | 256 | 50,778/50,779 | 58.18 (52.93–61.66) | 69.08 |
| DeepEval | 512 | 101,594/101,595 | 59.65 (58.41–67.12) | 73.48 |

Another 74 untimed cases covered scorer mismatch and last-slot loss at each size, 511+1 versus 511+2 slots, 8 MiB exports and 1 MiB controls at and one byte over, depth 32/33, values 100,000/100,001, number bytes 64/65 and exponent magnitude 64/65 at both signs. At 512 slots and 8 MiB, first- and last-slot losses each yielded the expected three findings. Unbound whitespace gave `binding`; rebinding above the cap gave `limit`.

## Guides, Action and release workflow

**Onboarding.** Two independent agents used public guides alone before correction, with synthetic inputs and simulated controls, not fresh collections. The copied Promptfoo CLI used `record anchor.json --treatment routing-a` and `check candidate.json --treatment routing-b --json`: reordering passed, wrong trial regressed, bad count/scorer or changed newline was invalid, missing/unscored was incomplete. The installed DeepEval CLI used `record helpdesk-before.json --treatment desk-v1` and `check candidate.json --treatment desk-v2 --json`. The reader combined syntax from `docs/exit-codes.md` with examples for boundary, missing trial, stale/unverified review, partial gain with outstanding debt and full repair. Both got PROPOSED then overwrite refusal. Operators still supply controls manually.

`node --test test/surfaces/doc*.test.mjs` passed 553/553. Twelve guide states included three accepted cases (template, uniform synthetic full pin, exact registry-only example) and nine rejected mixed, shortened, missing or stale variants. Seventeen README definitions, seven anchors and 23 fixture references resolved locally. `blob/HEAD` is not a release pin. Synthetic pins do not prove remote availability.

**[Action consumer](../../../../docs/github-action.md).** On macOS Node 24.22.1, 70 local processes included 57/57 main checks across all decisions, append behavior, ten annotations plus notice and absent versus unwritable output. Of 15 captured outputs, six authorized and nine denied. On Linux ARM64 Node 24.23, Bash 5.2.15 and 4,096-byte pages, `RESULT` previously hit a 131,064-byte value ceiling. A real 262,144-byte failure with 2,909 findings now sends an empty verifier input and denies instead of failing to launch with `E2BIG`. At 262,145 bytes the Action emitted a 138-byte INVALID `limit`. A valid 35,928-byte PASS with 512 overlapping gain/outstanding IDs verified.

The real shell verifier with modeled GitHub expressions produced ten markers, 90 exit-1 denials, two cancellation skips and one pre-shell `E2BIG` for deliberately forged oversized success in 103 cases. Later failure/cancellation left eight confirmations. Of 30 job/marker combinations only completed success plus `verified=1` qualified. Missing, skipped, cancelled, malformed, duplicate and conflicting results blocked confirmation. A forged but structurally valid PASS replacing the channel was accepted: validation does not authenticate the launcher or output channel. Confirmation is not deployment.

**[Release workflow](../../../../.github/workflows/release.yml).** Every route requires the same-commit CI matrix, not just Node 24. Only the `stage` job has `id-token: write`. Tag pushes and tag dispatches check the package version and `main` ancestry before CI and can then stage. Non-tag dispatch skips both tag checks and can exchange an OIDC token for a dry run after CI.

`node --test test/surfaces/workflow.test.mjs` passed 63/63. Guards rejected 19/19 additional checkout, staging and OIDC mutations plus 11/11 prior ones. Parsed scenarios blocked 60/60 missing, unsuccessful, skipped or cancelled dependencies across three routes and exercised 12 version/ancestry cases. `actionlint` 1.7.12 accepted the workflows and synthetic-pin guide, rejected two syntax errors but accepted nine syntactically valid policy violations. None of these tests exercised the hosted controller.

## Evidence required before publication

Read-only checks on 2026-12-18 at 01:03–01:06 UTC found only unprotected `main` at `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, version 1.0.0, spec 1.0. The [hosted CI run](https://github.com/evals-baseline/evals-baseline/actions/runs/49025908034) tested v1. No tags, releases or v2 checks were visible. Local author/committer checks matched and pre-commit rejected a synthetic mismatch. That does not prove pre-push identity enforcement, authenticated push or v2 validation: hooks examined the selected index or outgoing tip without the OpenSpec store at v1.

Public npm metadata, latest, tags, 1.0.0 and 2.0.0 tarballs and attestations returned 404. Metadata for npm itself and the Promptfoo 0.125.1 attestation were reachable. A 404 establishes neither name rights, availability, history nor private stage state.

1. Complete native Windows installation, paths, output and exit checks (5.9). Establish npm rights and decide first publication separately (6.5). [Trusted publishing prerequisites](https://docs.npmjs.com/cli/v11/commands/npm-trust/#prerequisites) require an existing package. [First staging](https://docs.npmjs.com/staged-publishing/) creates a public `0.0.0-stage` placeholder. Do not assume a bootstrap or provenance path works.
2. Review and pin an immutable implementation commit **before** the release documentation commit. Verify real links, package instructions, Action and standalone bytes. Independently review the exact final candidate on main, reproduce it cleanly and match packaged implementation and artifacts to the reviewed pin (6.1–6.2).
3. Rerun hosted Ubuntu CI with Node 22, 24 and 26 on that exact candidate. Prove matrix failures block staging and exercise the real consumer on a protected hosted controller, including denials (6.3–6.4). Recheck any changed bytes.
4. Verify the target publisher and staging rights independently. When feasible and separately authorized, rehearse non-tag OIDC without staging. Token exchange alone proves no staging right. Do not tag before review and publisher checks (6.6).
5. Only with separate authorization, tag and stage. Independently inspect staged version, integrity and signed provenance against the approved workflow and commit. Owner approval with two-factor authentication publishes (6.7). Only afterward, with approval, verify the public exact-version install, provenance, both readers and pinned hosted Action (6.8).
