# OpenSpec workspace

Use the installed `openspec` CLI (these workflows target 1.14.1). Start each OpenSpec shell at the repository root and enter `.agents` first. Stop if the directory change fails.

```sh
cd .agents || exit 1
export OPENSPEC_NO_UPDATE_CHECK=1 OPENSPEC_NO_AUTO_CONFIG=1 OPENSPEC_NO_COMPLETIONS=1
export OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1
openspec list --json
openspec list --specs --json
```

Run every `openspec` command in that shell. Use a separate repository-root shell for Git, Node.js and npm. If the CLI is unavailable, read the Markdown directly and report which CLI steps remain blocked. Do not initialize another workspace or download tools.

- The only store is `.agents/openspec/`. Check that discovery matches the [spec map](../openspec/specs/README.md) and the change directories. Resolve `openspec/` paths printed by the CLI from `.agents`, not the repository root.
- In skill commands, set `change` to the selected change ID and `capability` to the full capability path under `specs/` without `/spec.md`. For example, `change=evaluate-assertion-comparison` selects the evaluation for inspection. Never infer permission from a selection. If several changes fit, ask which one before writing.
- Keep current contracts in `specs/` and proposed behavior in `changes/<id>/specs/` within the store. Keep the map current. Put artifact guidance in [config.yaml](../openspec/config.yaml), not generated CLI files. Treat CLI instructions as workflow guidance, not authorization to expand scope.
