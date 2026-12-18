# evals-baseline

Read the [project rules](.agents/rules/project.md) and [contribution policy](CONTRIBUTING.md) first. Open the linked files directly if your client does not load imports, rules or skills. No slash commands or plugins are required.

For the local 2.0.0 implementation, follow the [spec map](.agents/openspec/specs/README.md) to the approved `implement-assertion-v2` deltas and current evidence. Until archive, the eight main specs describe the pinned 1.x snapshot. The separate study records its historical decision.

For a new-machine checkout or the remaining v2 release checks, read the [v2 resume note](.agents/openspec/changes/implement-assertion-v2/resume.md).

Read the [OpenSpec workspace rules](.agents/rules/openspec.md) before using the CLI. Follow the skill for the requested task:

- [Explore](.agents/skills/openspec-explore/SKILL.md) a question without editing files.
- [Propose](.agents/skills/openspec-propose/SKILL.md) a change or complete its planning artifacts.
- [Apply](.agents/skills/openspec-apply/SKILL.md) explicitly approved tasks.
- [Verify](.agents/skills/openspec-verify/SKILL.md) specs, evidence and affected repository behavior.
- [Archive](.agents/skills/openspec-archive/SKILL.md) a completed change on request. For v2, include the [archive handoff](.agents/openspec/specs/README.md#archive-handoff).
- [Review the historical study](.agents/skills/evaluate-assertion-comparison/SKILL.md) or replay its legacy comparison only when expressly requested.
