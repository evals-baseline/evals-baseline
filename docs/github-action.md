# The GitHub Action and the single file

Part of the [evals-baseline documentation](../README.md#documentation).

**Use the Action to check a prepared run, not to collect or approve it.** To run outside GitHub,
[copy one file](#the-single-file). The package and the copy need Node.js 22 or later. The Action
uses `node24`; a self-hosted runner needs version 2.327.1 or later for that runtime.

## Pinning the Action to a commit

`evals-baseline/evals-baseline@0cce8cc961eda88044679d3fb49e8f72898aecfe` is pinned to the reviewed
commit's full 40-character lowercase hexadecimal SHA, without angle brackets.
Use the commit itself, not an abbreviated hash, tag object, version alias, branch or moving tip.
Review [`action.yml`](https://github.com/evals-baseline/evals-baseline/blob/0cce8cc961eda88044679d3fb49e8f72898aecfe/action.yml),
the source, [Action bundle](https://github.com/evals-baseline/evals-baseline/blob/0cce8cc961eda88044679d3fb49e8f72898aecfe/dist/action.mjs)
and [digests](#the-single-file) together. Until your runner can fetch that commit from GitHub,
use the verified local copy instead.

## Running it in a workflow

The example assumes a **dedicated, private evidence repository**. A trusted launcher stages one
complete collection in a protected `main` commit and dispatches that exact snapshot. It controls
the workflow, dispatch permissions, checked-out commit, paths and intended treatment. Enforce those
restrictions outside this YAML. A branch-name test alone does not protect an editable workflow.

At the repository root it places `manifest.json`, `policy.json`, `evals-trust.json`, the reference
named by `referenceFile` and the regular file `candidate.json`. Only the last file's **contents**
may come from the candidate. The trusted collector must have independently observed the run for
`prompt-b` and supplied its protected receipt. [Prepare those files](baseline.md#review-and-promote).
In `evals-trust.json`, put only [that collection's receipt](https://github.com/evals-baseline/evals-baseline/blob/0cce8cc961eda88044679d3fb49e8f72898aecfe/docs/baseline.md#what-a-receipt-proves)
in `candidates`. Follow the [protected folder setup](https://github.com/evals-baseline/evals-baseline/blob/0cce8cc961eda88044679d3fb49e8f72898aecfe/docs/baseline.md#who-supplies-what).

Do not check out a pull request here or run its scripts on the trusted runner. Use an isolated,
fresh workspace. If storing reports in Git history is inappropriate, stage them privately through
your own trusted launcher instead. GitHub fetches the Actions and checkout over the network.
The comparison itself needs no API token, model credentials or network calls.

This check-only example uses the runner's `node` command to verify a `PASS`. The second job
only prints a confirmation. It requires **both** a successful `compare` job and the `verified`
marker from the validation step. Never use `always()` or `continue-on-error` to grant permission.

```yaml
name: Check collected assertions
on: workflow_dispatch
permissions:
  contents: read
jobs:
  compare:
    runs-on: ubuntu-latest
    outputs:
      verified: ${{ steps.verify.outputs.verified }}
    steps:
      - name: Require the protected snapshot
        run: test "$GITHUB_REF" = refs/heads/main
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          ref: ${{ github.sha }}
          persist-credentials: false
      - id: compare
        uses: evals-baseline/evals-baseline@0cce8cc961eda88044679d3fb49e8f72898aecfe
        with:
          candidate: candidate.json
          treatment: prompt-b
      - id: verify
        if: ${{ !cancelled() }}
        env:
          OUTCOME: ${{ steps.compare.outcome }}
          CONCLUSION: ${{ steps.compare.conclusion }}
          STATUS: ${{ steps.compare.outputs.status }}
          CODE: ${{ steps.compare.outputs.exit-code }}
          RESULT: >-
            ${{ steps.compare.outcome == 'success' && steps.compare.conclusion == 'success' &&
            steps.compare.outputs.status == 'PASS' && steps.compare.outputs.exit-code == '0' &&
            steps.compare.outputs.result || '' }}
        run: |
          node <<'NODE'
          const { OUTCOME, CONCLUSION, STATUS, CODE, RESULT, GITHUB_OUTPUT } = process.env;
          const deny = () => { console.error('No verified PASS'); process.exit(1); };
          if (OUTCOME !== 'success' || CONCLUSION !== 'success' ||
              STATUS !== 'PASS' || CODE !== '0' || !RESULT) deny();
          let result;
          try { result = JSON.parse(RESULT); } catch { deny(); }
          const { gains, outstanding } = result ?? {};
          const valid = ids => Array.isArray(ids) && ids.every((id, i) =>
            typeof id === 'string' && /^[0-9a-f]{32}$/.test(id) && (!i || ids[i - 1] < id));
          if (!valid(gains) || !valid(outstanding)) deny();
          if (new Set([...gains, ...outstanding]).size > 512) deny();
          const expected = { schema: 'result/2.0', status: 'PASS', exit: 0,
            findings: [], gains, outstanding };
          if (RESULT !== JSON.stringify(expected)) deny();
          require('node:fs').appendFileSync(GITHUB_OUTPUT, 'verified=1\n');
          NODE
  after-check:
    needs: compare
    if: needs.compare.result == 'success' && needs.compare.outputs.verified == '1'
    runs-on: ubuntu-latest
    permissions: {}
    steps:
      - run: echo 'Comparison verified.'
```

A failure result can reach 256 KiB, too large for one Linux environment variable. The expression
passes `RESULT` only for an apparent success. GitHub compares strings without regard to case, so
Node checks the exact values and compact JSON before writing the marker. A valid `PASS` fits in
36 KiB: at most 512 distinct IDs, each allowed in both `gains` and `outstanding`.

Limit log access to people allowed to see the slot IDs. Do not interpolate untrusted
values into a shell script. The checkout action needs read access; the comparator doesn't need
write access and never posts a comment.

## Inputs

| Input | Default | Meaning |
| --- | --- | --- |
| `candidate` | none, required | Launcher-selected path to the native candidate export. |
| `treatment` | none, required | Expected candidate treatment from the protected job, here `prompt-b`. |

Use nonblank values. There is no input for a baseline path, policy, proof, tolerance or advisory
mode. The Action uses the same protected working-directory files as the CLI's `check` command.

## Outputs

| Output | Meaning |
| --- | --- |
| `status` | `PASS`, `REGRESSION`, `INVALID` or `INCOMPLETE`. |
| `exit-code` | Comparison exit as text: `0`, `1`, `2` or `3`, respectively. |
| `result` | Full compact [`result/2.0` JSON](reading-a-report.md#where-the-output-appears), including gains and outstanding IDs. |

**Only `PASS` succeeds.** A non-pass fails the step. The Action emits at most ten error annotations
for findings and a notice when it omits more. Use `result` for the complete decision, not the
annotation count. It writes outputs through the runner's `GITHUB_OUTPUT` channel. Protect that
channel from other processes. Without a working transport, do not assume outputs are available.

Downstream automation must require a completed successful comparison, matching status, exit and
valid result. Treat skipped, cancelled, missing or inconsistent results as no decision, never a pass.
Local parity exercises the adapter, not GitHub's hosted transport or the safety of your runner.

## When the evaluator fails first

Promptfoo normally exits 100 on failed tests. A later ordinary step in that job may never run.
Keep collection separate. If you need ordinary assertion failures to reach the checker, set
`PROMPTFOO_FAILED_TEST_EXIT_CODE` to `0` **only for the Promptfoo evaluation**. Preserve its report,
verify collection succeeded and do not hide process errors. This is not a checker option.
`always()` lets a reporting step inspect a failed comparison; it does not undo an earlier failure.

## The single file

Use `dist/evals-baseline.mjs` from the reviewed checkout. Once GitHub hosts the
[same commit as the Action](#pinning-the-action-to-a-commit), you can download both files instead:

- Program: `https://raw.githubusercontent.com/evals-baseline/evals-baseline/0cce8cc961eda88044679d3fb49e8f72898aecfe/dist/evals-baseline.mjs`
- Build manifest: `https://raw.githubusercontent.com/evals-baseline/evals-baseline/0cce8cc961eda88044679d3fb49e8f72898aecfe/dist/manifest.json`

For example, run these commands in a new, empty folder you control. Stop if either download fails.

```bash
base=https://raw.githubusercontent.com/evals-baseline/evals-baseline/0cce8cc961eda88044679d3fb49e8f72898aecfe/dist/
curl -fsS "${base}evals-baseline.mjs" -o evals-baseline.mjs &&
curl -fsS "${base}manifest.json" -o build-manifest.json
```

Run `shasum -a 256 dist/evals-baseline.mjs` from the checkout root or `shasum -a 256 evals-baseline.mjs`
in the download folder. Compare the hash with `generated["dist/evals-baseline.mjs"]` in the
**independently reviewed** `dist/manifest.json` at that commit. Stop on a mismatch.
Two downloads from an untrusted source cannot establish authenticity. The build manifest
(saved as `build-manifest.json` above) is not your suite's `manifest.json`.

| File in the reviewed checkout | SHA-256 |
| --- | --- |
| `dist/evals-baseline.mjs` | `e14f53c1f9495023d1de57e1c591c9ae81f5ff8b435348493d6974eaa4a20013` |
| `dist/action.mjs` | `ba1668cf551742742b6ed03e41c90604ec4dd889c856330b355f8debebe2f29f` |

For the Action, check `shasum -a 256 dist/action.mjs` against `generated["dist/action.mjs"]` in that same manifest.

Copy only the verified program into the protected collection directory. With the files and treatment
from the workflow above, run:

```sh
node evals-baseline.mjs \
  check candidate.json \
  --treatment prompt-b --json
```

The copy also supports `record` in a separate [review workspace](baseline.md#propose-a-reference).
Keep it outside candidate control and repeat verification on every update.
