---
name: "openspec-propose"
description: "Use to create an OpenSpec change or complete a proposal, design, spec deltas and task list before implementation."
---

# Propose a change

1. Follow [AGENTS.md](../../../AGENTS.md) and the [workspace rules](../../rules/openspec.md). Check existing changes for overlap. Reuse the selected change. Only for a requested new change, choose a unique verb-led kebab-case ID and run `openspec new change "$change"` from `.agents`.
2. Run `openspec status --change "$change" --json`. For each ready artifact, set `artifact` to its ID (`proposal`, `design`, `specs` or `tasks`) and run `openspec instructions "$artifact" --change "$change" --json`. Read its dependencies, template and project rules. Write to the indicated path under this change only. Preserve completed work and refresh status after each artifact.
3. Match the proposal's capability names to the delta directories. For a modified requirement, copy the complete current block, then revise it with all retained scenarios. Keep unbuilt behavior out of main specs. If evidence or a decision is missing, state the gap rather than assuming approval.
4. [Verify the artifacts](../openspec-verify/SKILL.md). Report the change ID, remaining decisions and whether all required artifacts exist. Stop before applying tasks or archiving.
