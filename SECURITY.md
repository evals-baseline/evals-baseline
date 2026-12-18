# Security policy

## Report a flaw

Send an email to dmitri.meshin@gmail.com. Do not open a public issue for a security flaw:
an issue is public the moment it is filed.

Include the version or exact commit, entry point, runtime, expected result, actual result and
the smallest synthetic example that demonstrates the problem. Do not send real prompts, answers,
credentials, protected receipts, private reports or the mapping from slot IDs to customer data.

## What counts as a flaw

Please report a way for untrusted candidate bytes to:

- Get a pass despite a missing required result, a regression, invalid evidence or a mismatched receipt.
- Change which files, rules, treatment or approvals the protected check trusts.
- Execute code, inject a runner command, disclose report text or make the checker contact a service.
- Evade input or output limits, change files during `check` or overwrite an existing proposal during `record`.
- Produce a different decision through the package, the verified single file or the Action.

## What you must protect

`evals-baseline` compares saved evidence. **It is not a sandbox, a signature verifier or a trusted
collector.** A hash binds bytes to a record, not to an honest execution. A candidate that supplies
both an export and its proof can make a consistent false claim.

- Protect the launcher, program, workflow, environment, working directory, controls, reference and review history. The launcher chooses the candidate path and treatment. Only candidate file contents may be untrusted.
- Collect in isolation. Independently observe the actual suite, scorer versions, predicate definitions, errors and treatment. Keep that evidence separate from the party being evaluated. Never run pull-request scripts in the protected comparison job.
- Stage immutable regular files in a fresh workspace. Prevent path replacement and concurrent writes. Protect logs, output files, runner command channels and downstream consumers. Slot IDs are visible, even when raw values are not.
- Pin and verify the [distribution](docs/github-action.md). Comparison runs offline. Fetching software, evaluating a model, uploading artifacts and running CI are separate activities with their own security risks.

`check` reads inputs without updating the baseline. The Action also writes runner outputs.
`record` only creates a new proposal. Keep [approval and promotion](docs/baseline.md#review-and-promote)
outside the candidate's control. Require a completed, valid `PASS`; never accept a missing result.

## What to expect

This is a one-person project with no support agreement. No response time is promised.
