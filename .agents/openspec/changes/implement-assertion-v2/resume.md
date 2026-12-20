# Resume v2 verification

**NO-GO for publication, 2026-12-20 UTC.** Windows and candidate verification passed. Resume at [6.5, npm name and package existence](release-readiness.md#evidence-required-before-publication), not at staging. Gates 6.5–6.8 and human approval remain open.

Use [release readiness](release-readiness.md#reviewed-pin-and-candidate) for the exact executable pin P, reviewed candidate C, digests and hosted runs. A later evidence-only commit does not replace C. Any future staging of C needs separate approval. Choosing a different SHA requires fresh review, byte reproduction and hosted evidence for that SHA.

The active [OpenSpec change](proposal.md) and its eight deltas govern v2. The change is not archived; the eight main specs describe the [pinned 1.x snapshot](../../specs/README.md#historical-evidence). This note grants no permission to change branches, stage Git files, commit, push, change account settings, dispatch workflows, exchange tokens, tag, stage npm packages, publish or archive.

## Recheck from a clean snapshot

1. From the repository root, run `git status --short --branch` and `git rev-parse HEAD`. Keep existing local drafts intact. Compare the exact SHA, not merely the branch name, with the one in [release readiness](release-readiness.md#reviewed-pin-and-candidate). If checking a different candidate, do not reuse the existing hosted results or dispatch a run without permission.
2. In a clean tracked snapshot on Node.js 22 or later, use saved fixtures. Do not rerun the 1.x study or call providers or models. Local verification needs no private drafts, credentials or agent plugins. From the root, run in order and check each exit:

   ```sh
   npm ci
   npm test
   node build/build.mjs --check
   node build/parity.mjs
   node build/guards.mjs
   ```

   From `.agents`, follow the [workspace rules](../../../rules/openspec.md) and [strict verification steps](../../../skills/openspec-verify/SKILL.md) with the installed OpenSpec CLI.
3. For a replacement candidate, use the [checklist](tasks.md#5-publication-readiness-checks) and the [recorded evidence](release-readiness.md#reviewed-pin-and-candidate) as acceptance criteria. Local checks do not substitute for hosted Windows, hosted Ubuntu CI or the protected consumer marker.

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
