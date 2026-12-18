---
name: "openspec-archive"
description: "Use when the owner explicitly asks to archive a named, completed OpenSpec change and reconcile its deltas."
---

# Archive a completed change

1. Follow [AGENTS.md](../../../AGENTS.md) and the [workspace rules](../../rules/openspec.md). Confirm the exact active ID and archive request. From `.agents`, run `openspec status --change "$change" --json` and `openspec instructions archive --change "$change" --json`.
2. Read the artifacts, task checkboxes and evidence. [Verify](../openspec-verify/SKILL.md) the change and inspect `openspec show "$change" --type change --diff`. Stop on unfinished work, failed checks, conflicting deltas or unclear approval.
3. For implemented behavior, use `openspec archive "$change"` and review the proposed main-spec updates before confirming. Never promote an experiment or hypothetical contract to a product guarantee. Only for a completed study or documentation-only change with explicit approval to omit spec updates, use `openspec archive "$change" --skip-specs` instead. Keep an undecided change open. Do not bypass validation.
4. Confirm the archive location with `openspec list --archived --json`. Check the resulting main specs against the approved scope, update the map and active-change links, then rerun strict verification on the store and inspect the archived artifacts. Report what moved and what changed in main specs. Archiving does not authorize a release.
