# The GitHub Action and the single file

Part of the [evals-baseline documentation](../README.md#documentation).

Two ways to run the tool do not use the npm package:

- As an Action: `uses: evals-baseline/evals-baseline@<full-length commit SHA>`
- As one file: `curl -fsSLO https://raw.githubusercontent.com/evals-baseline/evals-baseline/<full-length commit SHA>/dist/evals-baseline.mjs`

[Pinning the Action](#pinning-the-action-to-a-commit) explains how to find that SHA and why a tag
is not good enough.

## Running it in a workflow

Run the Action after the step that writes the run file, in a job that has checked out the
repository, because the baseline is read from the workspace. Grant `contents: read` and nothing
more: the Action takes no token and opens no network connection.

```yaml
name: evals
on: pull_request
permissions:
  contents: read
jobs:
  evals:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
        with:
          node-version: 22
      - run: npx promptfoo@0.125.1 eval --output results.json
      - uses: evals-baseline/evals-baseline@<full-length commit SHA>
        if: always()
        with:
          run-file: results.json
```

The `run` step is your own evaluation, and it has to write the file `run-file` names. The two
`actions/` lines are pinned to the commits of actions/checkout v7.0.1 and actions/setup-node
v7.1.0.

The `if: always()` is not decoration. promptfoo exits 100 when a test fails unless
`PROMPTFOO_FAILED_TEST_EXIT_CODE` is `0`, and a step after a failed step does not run — so without
it, the check is skipped precisely when a run went badly. Setting
`PROMPTFOO_FAILED_TEST_EXIT_CODE: '0'` in the evaluation step's `env` is the other way. Which you
prefer is your decision.

As written, this workflow warns and passes. When you trust the baseline, add `strict: 'true'` to
the Action's `with`, and a finding fails the job.

| Input | Default | Meaning |
| --- | --- | --- |
| `run-file` | none, required | the run file, relative to the workspace |
| `baseline` | `evals-baseline.json` | the baseline, relative to the workspace |
| `strict` | `false` | `true` runs `check --strict`; any other value is off |

Only the lowercase `true` turns the gate on. `TRUE`, `yes` and `1` leave it off and the Action
still exits 0.

The Action prints the lines the command prints, and additionally writes one workflow annotation per
finding, so findings are visible on the run page without opening the log — a warning normally, an
error under `strict` for each finding that fails the run. GitHub displays at most 10 annotations of
each type per step; when more are produced, the tool says how many were not shown, rather than
letting them disappear. The output `findings` is the number of findings, as a string.

`action.yml` declares the `node24` runtime. For a self-hosted runner, the release notes of
actions/checkout v5.0.0 — the release that moved to `node24` — give 2.327.1 as the minimum
compatible runner version ([release
notes](https://github.com/actions/checkout/releases/tag/v5.0.0), read 2026-11-12).

## Pinning the Action to a commit

Replace `<full-length commit SHA>` with the 40-character SHA of the commit a release tag points to.
Tags are on the [tags page](https://github.com/evals-baseline/evals-baseline/tags). A tag can be
moved or deleted; a commit SHA names one commit forever. GitHub's own guidance on [using
SHAs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/find-and-customize-actions#using-shas)
is to use the full SHA rather than an abbreviation.

Use the SHA of the commit, not of the tag. For an annotated tag, `git rev-parse v1.0.0` prints the
SHA of the tag object, which is a different thing. `git rev-parse 'v1.0.0^{commit}'` prints the
commit SHA for any tag. Without a clone, `git ls-remote
https://github.com/evals-baseline/evals-baseline 'refs/tags/v1.0.0' 'refs/tags/v1.0.0^{}'` prints
one line, or two for an annotated tag, and the SHA on the last line is the commit.

The repository also publishes a moving `v1` tag. A workflow using
`evals-baseline/evals-baseline@v1` runs whatever commit that tag points to on the day it runs, and
the repository's author can move it. The promise for `v1` is that it never breaks. It is the only
tag that moves: there is no `latest` and no floating minor.

## The single file

The single file needs Node.js 22 or later, like the package. It runs as
`node evals-baseline.mjs check <run-file>`, and its first line names the package and specification
versions it was generated from. To verify a copy, compare `shasum -a 256 evals-baseline.mjs`
against the value `dist/manifest.json` lists under `generated` for `dist/evals-baseline.mjs` at the
same commit.
