---
name: "openspec-explore"
description: "Use to investigate current behavior, compare a proposal with the implementation or clarify scope without changing files."
---

# Explore without editing

1. Follow [AGENTS.md](../../../AGENTS.md) and the [workspace rules](../../rules/openspec.md). Select the relevant entries in the [spec map](../../openspec/specs/README.md).
2. From `.agents`, inspect each relevant current capability with `openspec show "$capability" --type spec --json`. For an active change, run `openspec status --change "$change" --json` and read its existing artifacts separately. A missing main spec is not proof that behavior is absent.
3. Trace the claim through the actual entry point, source, tests and saved vectors at the map's revision. Distinguish any working-tree differences. Look for an input that would disprove the claim, including a boundary or refusal case.
4. Report what the tool does, what the change would alter and what the evidence cannot establish. Cite paths and symbols. Stop before creating a change, running an experiment or editing code.
