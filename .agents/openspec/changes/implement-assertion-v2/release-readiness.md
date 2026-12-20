# Publication readiness: evals-baseline 2.0.0

**NO-GO for publication, 2026-12-20 UTC.** The Windows and release-candidate verification gates (5.9 and 6.1–6.4) passed. The [checklist](tasks.md#6-release-prerequisites) is at **36/40**. Gates 6.5–6.8 and human release approval remain open. No release workflow, OIDC exchange, npm staging, publication or deployment was part of this verification. The OpenSpec change stays active.

## Reviewed pin and candidate

- **P, executable pin:** [`0cce8cc961eda88044679d3fb49e8f72898aecfe`](https://github.com/evals-baseline/evals-baseline/commit/0cce8cc961eda88044679d3fb49e8f72898aecfe). The first pin review rejected [`8b47a08f133e40ffeebf0c032b989add7a13d798`](https://github.com/evals-baseline/evals-baseline/commit/8b47a08f133e40ffeebf0c032b989add7a13d798) after finding two Promptfoo order defects. Adding the largest term first could drop forty small contributions, causing false PASS for score or weight summaries declared as `1` and false INVALID for `1.000000000000004`. An excess duplicate placed last could hide `invalid-score` or `invalid-verdict` without changing INVALID/2. P corrects both without widening the 16ε slack. In isolated copies, `test/promptfoo-order-v2.test.mjs` went from 14/25 passing on the rejected revision to 25/25 with P's fixes.
- **C, final candidate on `main`:** [`229ec3c1c6cab26955223f17f21b5a9149f424d7`](https://github.com/evals-baseline/evals-baseline/commit/229ec3c1c6cab26955223f17f21b5a9149f424d7). A separate independent AI review of exact C and its parent P found no material blocker. It inspected code and configuration, not hosted runs or rebuilt bytes. C retains P's executable sources, fixtures, Action, bundles and package rules; only `README.md` differs among the 55 packed files. Human approval is still required.

A later commit that records this evidence is not C. Use C for any future staging only after the separate prerequisites and approval. If a different SHA is chosen, repeat the candidate-specific review, byte reproduction and hosted gates for that SHA; do not carry C's results forward.

### Guides, downloads and local installation

On exact C, 562/562 documentation tests and all three static guards passed. Nineteen public GitHub URLs from the README and Action guide resolved, including the ZIP redirect; 22 rendered GitHub fragments and 71 local anchor uses matched. The `HEAD` guide links resolved to C at the time and can move. The release guide and workflow examples pin the earlier P rather than pinning C to itself:

- [Action metadata](https://github.com/evals-baseline/evals-baseline/blob/0cce8cc961eda88044679d3fb49e8f72898aecfe/action.yml) selects `node24` and [the reviewed Action bundle](https://github.com/evals-baseline/evals-baseline/blob/0cce8cc961eda88044679d3fb49e8f72898aecfe/dist/action.mjs).
- [Standalone script](https://raw.githubusercontent.com/evals-baseline/evals-baseline/0cce8cc961eda88044679d3fb49e8f72898aecfe/dist/evals-baseline.mjs) and [manifest](https://raw.githubusercontent.com/evals-baseline/evals-baseline/0cce8cc961eda88044679d3fb49e8f72898aecfe/dist/manifest.json) matched the tracked and rebuilt bytes. All 289 files in the [P source ZIP](https://github.com/evals-baseline/evals-baseline/archive/0cce8cc961eda88044679d3fb49e8f72898aecfe.zip) matched P, and packing the extracted ZIP reproduced the P tarball, not C's tarball.
- A clean local install of the C tarball matched all 55 files, bin link and lockfile integrity. It and the downloaded P standalone each passed 20 exact CLI calls covering both readers, all four statuses, proposal creation and file effects. The README demo produced REGRESSION/1 with the three expected findings and gain, and its reference produced PASS/0 with the outstanding id. The [README at C](https://github.com/evals-baseline/evals-baseline/blob/229ec3c1c6cab26955223f17f21b5a9149f424d7/README.md) keeps local tarball instructions. `npm install --save-dev --save-exact evals-baseline@2.0.0` remains conditional on publication; no registry install was demonstrated.

### Reproduced bytes

Independent tracked exports matched GitHub's file paths, modes and blobs for P and C. Fresh builds matched the three committed `dist/` files. The manifest's source digest was recomputed from 16 module hashes in build order. These SHA-256 values identify bytes, not Git revisions:

| Input or artifact | SHA-256 |
| --- | --- |
| Source set at P and C, 16 modules | `0549fe4dff78d9fdccd8f3c2eee01ea1b93e58995ebc1b0f049f1891a35c6197` |
| `dist/action.mjs` | `ba1668cf551742742b6ed03e41c90604ec4dd889c856330b355f8debebe2f29f` |
| `dist/evals-baseline.mjs` | `e14f53c1f9495023d1de57e1c591c9ae81f5ff8b435348493d6974eaa4a20013` |
| `dist/manifest.json` | `3881b5a902a9a5eab21fceee4ace5745ce88443eb7e1efa7ac9f8e4952ded43b` |
| C `evals-baseline-2.0.0.tgz`, macOS and Linux | `7a83c94213d9bbbc2e85dc7a9dab19536a21cd6620fc68314b6fddf7531504d8` |

The C tarball is **44,409 bytes compressed, 407,475 bytes unpacked, 55 regular files**: 16 source modules, 18 fixtures per reader, `README.md`, `LICENSE` and `package.json`. Only `src/cli.mjs` has mode `0755`; the other 54 files have `0644`. Its SHA-512 integrity (SRI) is `sha512-jxQEnIZdW19VeszSDL295x2Bt5GpZfVP7TCK+Uj2xAT8tMsUhhGkGvtKAkceXKQEkalhwX6GsvCY1RGGm4vrqQ==`.

Separate macOS ARM64 packs (Node 25.9.0, npm 11.21.0) and two independent Debian 12 ARM64 packs (Node 24.23.0, npm 11.21.3) matched byte for byte. From the repository root, set `candidate` to the full C SHA and `scratch` to an empty directory outside the checkout. Export with `git -c tar.umask=0022 archive --format=tar "$candidate" | tar -xpf - -C "$scratch"`. In the export, use separate empty npm caches and run `npm pack --ignore-scripts --offline --no-audit --no-fund --json` before `node build/build.mjs --check`. Compare tarballs with `cmp` and SHA-256 with `shasum -a 256` or `sha256sum`. Check the pack JSON against the 55 expected members and the SRI above. This is not a hosted or staged tarball digest. The hosted Node 24 CI job used the same npm version but did not record a tarball digest.

### Hosted Windows and release matrix

All linked runs here are attempt 1 on 2026-12-20 UTC, with workflow SHA C. The [Windows run](https://github.com/evals-baseline/evals-baseline/actions/runs/50637653588) passed on protected `windows-latest` for Node 22.24.0, 24.24.0 and 26.15.1. Each runtime passed all eight combinations of installed `evals-baseline.cmd` or standalone, Promptfoo or DeepEval, and relative or absolute paths with Unicode and spaces. All 24 case summaries covered four statuses and exits, exact stdout/stderr and file effects, CRLF receipt binding, recording and overwrite refusal. Install used the local tarball, not the registry.

Windows reported `sha512-4NC/m1l+ZnXcE4ftcuQBIEXC0zzEnulkn6hwmwbSk5SyUEgQxO3ht/l3zDXr8uTeONeX9woVLr7YhHRsGoVe5A==` in all three jobs. In a scratch export only, changing `src/cli.mjs` from `0755` to `0644` reproduced the exact Windows SRI with all 55 payloads unchanged; restoring `0755` reproduced the macOS and Linux bytes. The local tar comparison differed only in that member's header mode and checksum. The Windows jobs logged SRI, not source modes or tar headers, so the reproduction does not show where the mode changed on Windows.

The [main CI run](https://github.com/evals-baseline/evals-baseline/actions/runs/50637349327) passed on hosted Ubuntu for Node 22.24.0, 24.24.0 and 26.15.0. Each job passed 2,006/2,006 tests, compared the fresh build, checked all 59 parity vectors and passed static guards. The protected matrix runs exercised the staging condition separately, with a read-only marker in place of npm:

| Protected run | Observed gate inputs | Observed marker |
| --- | --- | --- |
| [Real reusable CI](https://github.com/evals-baseline/evals-baseline/actions/runs/50637670553) | Called `ci.yml` at C. All three Ubuntu cells passed the real checks (2,006/2,006 tests each) and emitted C. | Completed; printed `Matrix accepted` with C. |
| [Node 24 omitted](https://github.com/evals-baseline/evals-baseline/actions/runs/50637670534) | Control omitted the Node 24 job. Aggregate succeeded; only Node 22 and 26 emitted C. | Skipped, zero steps. |
| [Node 24 failed](https://github.com/evals-baseline/evals-baseline/actions/runs/50637670497) | Control failed Node 24 after its commit check. All three outputs still named C; aggregate failed. The run is red by design. | Skipped, zero steps. |
| [Node 24 stale](https://github.com/evals-baseline/evals-baseline/actions/runs/50637670485) | All three control jobs succeeded; only Node 24 checked out and emitted the rejected `8b47a08…` revision instead of C. | Skipped, zero steps. |

Each run's verdict job passed. The positive run compared the proof conditions with the [release workflow at C](https://github.com/evals-baseline/evals-baseline/blob/229ec3c1c6cab26955223f17f21b5a9149f424d7/.github/workflows/release.yml), which requires success and matching evidence from each cell for either staging route. Only the positive run called the real reusable CI. The other runs changed the test matrix, not production CI. A job named `stage` here was an echo-only marker; none exercised release tag checks, OIDC, actual staging or publishing.

### Protected hosted consumer

The [consumer run](https://github.com/evals-baseline/evals-baseline/actions/runs/50637794246) is red by design. Its audit job passed: only `after-check` completed among 34 downstream marker jobs; the other 33 skipped without steps. The workflow, validator and protected fixture controls came from C. GitHub downloaded the Action from P. The real DeepEval PASS/0 produced a downstream marker only after the comparison step's `outcome` and `conclusion` were both `success`, validation accepted the matching complete `result/2.0`, and the gate job succeeded. Real Action REGRESSION/1, INVALID/2 and INCOMPLETE/3 were denied, as was a masked real regression. Missing or skipped steps and missing, skipped or failed validation did not allow the marker.

The run used 23 injected output cases after a real PASS, not 23 native report outcomes. These checked malformed or conflicting payloads, a failed outcome with a successful conclusion and intact PASS/0 outputs, and a 262,144-byte failure result. The large case reached validation and was denied without a launch error. A separate late-failure job produced `verified=1` but still could not run its downstream job. The protected fixtures prove this comparison and gate, not production collection, arbitrary runner security or deployment.

The [cancellation run](https://github.com/evals-baseline/evals-baseline/actions/runs/50637659035) was deliberately cancelled while three jobs were stalled: an injected comparison stall, an injected validation stall and a real verified PASS stalled afterward. All three downstream jobs were cancelled with zero steps, not skipped by an ordinary denial. No downstream marker ran. Both proofs ended at a log-only marker with no deployment permission or deployment.

After the runs, the four temporary verification refs and their two dedicated rulesets were removed and checked absent. `main` remained at C with its protection unchanged. The linked run records are the evidence, not the temporary branches.

## Evidence required before publication

Start at [tasks 6.5–6.8](tasks.md#6-release-prerequisites). The earlier registry observation below does not settle ownership or current availability.

1. **6.5 — Name and existence:** Confirm npm name rights and whether the package exists. A 404 proves neither rights nor availability. [Trusted publishing prerequisites](https://docs.npmjs.com/cli/v11/commands/npm-trust/#prerequisites) require an existing package. If it does not exist, the owner must decide separately how to create it and obtain provenance; [first staging](https://docs.npmjs.com/staged-publishing/) creates a public `0.0.0-stage` placeholder.
2. **6.6 — Trusted publisher:** Verify the configured publisher and staging permissions. Only with separate approval, rehearse non-tag OIDC against the reviewed workflow and candidate C and verify that nothing staged. Token exchange alone does not prove staging rights.
3. **6.7 — Staged bytes and approval:** Only after separate authorization for C, independently compare the actual staged version and tarball integrity with the reviewed C Linux bytes above. Verify signed provenance against the approved commit and workflow before the owner makes a separate two-factor publication decision. Neither the local tarball nor the Windows SRI substitutes for that check.
4. **6.8 — Public smoke checks:** After separately authorized publication, obtain approval to install the exact public version and verify integrity, provenance, both readers and the pinned hosted Action.

## Historical evidence before the candidate review

The local observations below predate P and C and do not certify either commit. The [initial local run](verification.md) also remains historical.

### Evidence for the working copy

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

### Fresh evaluations and corrected decisions

Local deterministic providers and scorers ran before the fixes, without online models or telemetry. The final CLI replayed the unchanged, hash-checked exports offline. Predictions covered status, exit, findings, gains, outstanding IDs and file effects before comparison. Independent execution logs supplied profile, treatment, trial, case revision, scorer/version, predicate digest and throws. Test receipts bound exact bytes, not inferred labels. This simulated protected collection, not a production collector or signer.

Follow [baseline setup](../../../../docs/baseline.md) in a protected directory. Run `evals-baseline record reference.json --treatment pilot`, review separately, then `evals-baseline check candidate.json --treatment clean --json` with the intended treatment and receipt per case. Three records produced proposals only and refused overwrite. The recipes reproduce the comparisons, not byte-identical fresh exports.

- **Promptfoo 0.125.1, Node 25.9.0:** `promptfoo eval -c config.json -o run.json --no-cache --no-write --no-share --max-concurrency 1`. Two trials with required route and recall, zero allowed loss and diagnostic tone. Seven primary runs (14 provider calls, 42 scorer outcomes) plus two repeats; **17/17 predictions matched**. Clean passed. Genuine route failure and a throw both gave producer exit 100 and false/0. The grade gave REGRESSION/1 (`excess-loss`, `hard-breach`, `new-failure`); the observed throw in `errors` gave INCOMPLETE/3 `unscored`. Omitting the throw gave regression, not PASS. Swapping recall 1 and 0.75 preserved totals but exposed loss and gain. A diagnostic throw passed; requiring it made the same bytes incomplete. An independent loss survived a throw. Repeated exports changed hashes and rejected old receipts.
- **DeepEval 4.3.3, Python 3.15.2:** synchronous `evaluate` on parcels A/B/C, expected blue/amber/red, JSON `zone` equality, threshold 0.5, zero loss, A noncritical, B/C hard. Eight runs, 24 calls, seven exports; **12/12 predictions matched twice**. With `ignore_errors=True`, the native error had no score and needed no receipt override. C alone was INCOMPLETE; with B broken all four findings survived. With `False`, `JSONDecodeError` stopped collection at exit 1: no export or receipt. Repairing approved A while breaking B regressed despite unchanged 2/3 totals. Unchanged A passed outstanding; fixing A passed with a gain. Missing proof produced `unverified-approval` and `unapproved`.

**Adversarial controls.** Of 208 predeclared cases (106 Promptfoo, 102 DeepEval), 200 had a unique digest/treatment binding, six intentionally lacked one and two duplicated it. Cases included malformed or manipulated reports, missing/repeated trials, stale receipts and diagnostic errors. Status and exit improved from 204 to **208/208**; exact findings from 202 to **206/208** (105/106 and 101/102). In each reader a duplicate treatment failed earlier than predicted: `control:null:invalid`, not `candidate:null:binding`. Both were INVALID/2. The original predictions stand. The disclosure canary stayed redacted.

Four decisions changed to INVALID/2. Contradictory protected receipts claimed scorer throws for a Promptfoo provider outage (`failureReason: 2`, `gradingResult: null`, no scored component). Three diagnostic cases had falsely passed (candidate 07, reference 07, candidate 07+08). One required case had been INCOMPLETE; 07 is now invalid and 08 remains unscored. This required bad protected evidence, not candidate bytes alone. Restoring the permissive matcher caused five decision failures across `test/match-coverage-v2.test.mjs` and `test/promptfoo-v2.test.mjs`; clean and restored runs passed 198/198.

### Performance and limits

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

### Guides, Action and release workflow

**Onboarding.** Two independent agents used public guides alone before correction, with synthetic inputs and simulated controls, not fresh collections. The copied Promptfoo CLI used `record anchor.json --treatment routing-a` and `check candidate.json --treatment routing-b --json`: reordering passed, wrong trial regressed, bad count/scorer or changed newline was invalid, missing/unscored was incomplete. The installed DeepEval CLI used `record helpdesk-before.json --treatment desk-v1` and `check candidate.json --treatment desk-v2 --json`. The reader combined syntax from `docs/exit-codes.md` with examples for boundary, missing trial, stale/unverified review, partial gain with outstanding debt and full repair. Both got PROPOSED then overwrite refusal. Operators still supply controls manually.

`node --test test/surfaces/doc*.test.mjs` passed 553/553. Twelve guide states included three accepted cases (template, uniform synthetic full pin, exact registry-only example) and nine rejected mixed, shortened, missing or stale variants. Seventeen README definitions, seven anchors and 23 fixture references resolved locally. `blob/HEAD` is not a release pin. Synthetic pins do not prove remote availability.

**[Action consumer](../../../../docs/github-action.md).** On macOS Node 24.22.1, 70 local processes included 57/57 main checks across all decisions, append behavior, ten annotations plus notice and absent versus unwritable output. Of 15 captured outputs, six authorized and nine denied. On Linux ARM64 Node 24.23, Bash 5.2.15 and 4,096-byte pages, `RESULT` previously hit a 131,064-byte value ceiling. A real 262,144-byte failure with 2,909 findings now sends an empty verifier input and denies instead of failing to launch with `E2BIG`. At 262,145 bytes the Action emitted a 138-byte INVALID `limit`. A valid 35,928-byte PASS with 512 overlapping gain/outstanding IDs verified.

The real shell verifier with modeled GitHub expressions produced ten markers, 90 exit-1 denials, two cancellation skips and one pre-shell `E2BIG` for deliberately forged oversized success in 103 cases. Later failure/cancellation left eight confirmations. Of 30 job/marker combinations only completed success plus `verified=1` qualified. Missing, skipped, cancelled, malformed, duplicate and conflicting results blocked confirmation. A forged but structurally valid PASS replacing the channel was accepted: validation does not authenticate the launcher or output channel. Confirmation is not deployment.

**[Release workflow](../../../../.github/workflows/release.yml).** Every route requires the same-commit CI matrix, not just Node 24. Only the `stage` job has `id-token: write`. Tag pushes and tag dispatches check the package version and `main` ancestry before CI and can then stage. Non-tag dispatch skips both tag checks and can exchange an OIDC token for a dry run after CI.

`node --test test/surfaces/workflow.test.mjs` passed 63/63. Guards rejected 19/19 additional checkout, staging and OIDC mutations plus 11/11 prior ones. Parsed scenarios blocked 60/60 missing, unsuccessful, skipped or cancelled dependencies across three routes and exercised 12 version/ancestry cases. `actionlint` 1.7.12 accepted the workflows and synthetic-pin guide, rejected two syntax errors but accepted nine syntactically valid policy violations. None of these tests exercised the hosted controller.

### Registry and v1 repository snapshot, 2026-12-18 UTC

Read-only checks on 2026-12-18 at 01:03–01:06 UTC found only unprotected `main` at `a99e0ed5c2309cb95eed53db665bbf0e01ca1726`, version 1.0.0, spec 1.0. The [hosted CI run](https://github.com/evals-baseline/evals-baseline/actions/runs/49025908034) tested v1. No tags, releases or v2 checks were visible. Local author/committer checks matched and pre-commit rejected a synthetic mismatch. That does not prove pre-push identity enforcement, authenticated push or v2 validation: hooks examined the selected index or outgoing tip without the OpenSpec store at v1.

Public npm metadata, latest, tags, 1.0.0 and 2.0.0 tarballs and attestations returned 404. Metadata for npm itself and the Promptfoo 0.125.1 attestation were reachable. A 404 establishes neither name rights, availability, history nor private stage state.
