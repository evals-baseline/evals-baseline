# Resume v2 verification

**NO-GO.** v2.0.0 is implemented, not released. The active [OpenSpec change](proposal.md) and its eight deltas govern v2.
The change is not archived; the eight main specs describe the [pinned 1.x snapshot](../../specs/README.md#historical-evidence).
This note grants no permission to change branches, stage Git files, commit, push, change account settings, dispatch workflows, exchange tokens, tag, stage npm packages, publish or archive.

Use [release readiness](release-readiness.md) for results and [tasks](tasks.md#5-publication-readiness-checks) for the checklist. Local tests of the installed package, standalone CLI and Action, including local Linux containers, do not prove hosted CI or protected deployment.

1. From the repository root, inspect `git status --short --branch` and freeze the full SHA from `git rev-parse HEAD` on clean `main`.
   Check the existing [hosted CI](../../../../.github/workflows/ci.yml) runs read-only for **that exact SHA**. Do not dispatch a run or infer success from v1 or another commit.
2. In a clean checkout on Node.js 22 or later, use tracked deterministic fixtures. Do not rerun the 1.x study or call Claude, providers or live evaluators. Local verification needs no private drafts, external transcripts, credentials or agent plugins. From the root, run in order and check each exit:

   ```sh
   npm ci
   npm test
   node build/build.mjs --check
   node build/parity.mjs
   node build/guards.mjs
   ```

   From `.agents`, follow the [workspace rules](../../../rules/openspec.md) and [strict verification steps](../../../skills/openspec-verify/SKILL.md) with the installed OpenSpec CLI.
3. Complete native Windows installation, paths, output and exit checks for both CLIs and readers (5.9).
   Confirm npm name rights and package existence before setting up trust (6.5). A 404 proves neither rights nor availability.
   If absent, the owner must separately decide whether and how to create the package and obtain provenance. Trusted publishing needs an existing package; first staging creates a **public `0.0.0-stage` placeholder**.
4. When approved, review an immutable implementation SHA before cutting over guides (6.1). Pin that earlier SHA, never the release docs commit to itself.
   Check package instructions, Action pins and standalone release links. Independently review the exact final commit on `main` and reproduce source, bundles and npm tarball digests against reviewed bytes (6.2).
5. Freeze the final SHA the same way. Require all three hosted Ubuntu CI jobs (Node.js 22, 24 and 26) on that SHA; missing, failed, skipped or cancelled jobs must block staging (6.3).
   With approval, prove only completed success with a valid matching PASS/0 allows deployment on a protected hosted runner. Exercise denials too (6.4).
6. Independently verify the npm trusted publisher and staging rights. Only with approval, rehearse non-tag OIDC on the reviewed workflow and commit, then verify nothing staged. Token exchange alone does not prove staging rights (6.6).
   If separately authorized to tag and stage, match the staged version, integrity and signed provenance before the owner approves publication with two-factor authentication (6.7).
   After authorized publication, obtain approval for exact-version public install, integrity and provenance checks, both readers and the pinned hosted Action (6.8).

**Before any new commit or push:** Follow the [project rules](../../../rules/project.md). A fresh clone does not inherit repo-local Git config or hooks.
- **Read-only, from the root:** With full history (not a shallow clone), find the original addition of this note, even after `main` advances. Use the first entry and keep the output private:
  `git log --full-history --reverse --diff-filter=A --format='%H %an <%ae> / %cn <%ce>' -- .agents/openspec/changes/implement-assertion-v2/resume.md`
  The owner confirms both identities against their known personal Git identity. Check `git config --get core.hooksPath`; if unset, find the default with `git rev-parse --git-path hooks`.
- **Manual setup, only with permission:** Set repo-local `user.name` and `user.email`. Confirm `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` both match the owner's approved identity.
  Privately copy only reviewed `pre-commit`, `pre-push` and `validate-openspec.mjs` from the original checkout, or recreate them locally. Make both hooks executable at the effective hooks path.
  Pre-commit checks effective author and committer and validates the staged snapshot. Pre-push checks author and committer of outgoing commits and validates outgoing tip snapshots, not the working tree.
  The validator runs strict OpenSpec in each snapshot's `.agents` workspace. Block on identity mismatch, missing tools or snapshots, or failed validation.
  Keep hooks untracked and free of secrets. Never change global settings or bypass hooks. Before any approved push, separately confirm the authenticated personal GitHub account (not the corporate account), destination and refs.

Write project files, commit messages and evidence in English. Update release readiness with exact SHAs, results and gaps; mark tasks only with matching evidence. Recheck affected gates when the candidate changes. Remove this note and its `AGENTS.md` pointer when the owner closes the handoff or archives the change.
