---
name: "openspec-apply"
description: "Use to carry out or resume explicitly authorized tasks from a named OpenSpec change."
---

# Apply approved work

1. Follow [AGENTS.md](../../../AGENTS.md) and the [workspace rules](../../rules/openspec.md). From `.agents`, run `openspec status --change "$change" --json` and `openspec instructions apply --change "$change" --json`. Read the listed context files and outstanding tasks. Stop if blocked, the instructions conflict with the approved scope, or a required decision is missing.
2. Select only authorized, unfinished tasks. For the assertion study, use the [evaluation skill](../evaluate-assertion-comparison/SKILL.md) instead of changing the product. A ready task list is not approval for a new contract.
3. For authorized product work, show the relevant test failing first. Make the smallest change that satisfies the scenario. If the source set changes, regenerate the distribution with `npm run build` from the repository root. Keep unrelated files untouched.
4. [Verify](../openspec-verify/SKILL.md) each result against the task's acceptance criteria before marking it complete in `tasks.md`. Leave blocked or unverified tasks open. Report evidence, remaining tasks and any changed assumptions. Stop before archive or Git writes.
