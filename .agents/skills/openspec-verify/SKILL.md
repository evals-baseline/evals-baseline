---
name: "openspec-verify"
description: "Use to validate OpenSpec content and evidence, check agent routing, or select repository tests for an approved change."
---

# Verify the affected contract

Follow [AGENTS.md](../../../AGENTS.md) and the [workspace rules](../../rules/openspec.md). Run only authorized checks. Read each command's own exit status and diagnostics, not the status of a pipe or the final command in a sequence.

## OpenSpec from `.agents`

- Run `openspec validate --all --strict --no-interactive --json`. Match the reported items against the expected main specs and active changes. After archival also run `openspec validate --archived --strict --no-interactive`.
- For each affected main capability, run `openspec show "$capability" --type spec --json`. For each affected active change, run `openspec status --change "$change" --json` and `openspec show "$change" --type change --json --deltas-only`.
- Compare parsed requirements and scenario counts per requirement against the files. Check scenario content, heading levels and delta operations, not just totals. Reject missing or empty scenarios for added, modified or current requirements. An incorrect `#### Scenario:` heading can disappear despite successful validation.
- Check each current claim against its cited source and test or vector. Distinguish untested observations from guarantees. Keep predictions separate from measured results. For agent changes, follow every route from both root files, check path case and YAML frontmatter, and inspect the affected `openspec instructions` output for project rules.

## Repository checks from the root

Use Node.js 22 or later. Select the affected tests first, for example `node --test test/vectors.test.mjs` for conformance vectors or `node --test test/surfaces/doc-pages.test.mjs test/surfaces/docs.test.mjs` for public docs. Confirm the intended cases actually ran. Public-doc tests do not verify agent instructions.

For an authorized full product verification, follow the CI check order:

```sh
npm test
node build/build.mjs --check
node build/parity.mjs
node build/guards.mjs
```

Compare each applicable surface with its vector, not just with another surface. Report checks run, failures, skipped checks and remaining evidence gaps. Structural validation alone does not prove behavior.
