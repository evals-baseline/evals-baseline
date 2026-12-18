# Promptfoo: stale trend control

The strict CLI alone missed a stale trend. The unchanged scratch Promptfoo adapter rejected it as `cand:binding:H`, so both protected strict and the paired prototype blocked it. This post-review `single/N02` control does not change the locked trial or primary totals in the [prototype results](../prototype-results.md). It does not establish native producer behavior.

| Candidate | H / published trend | Expected protected result | CLI exit | Protected strict | Paired | Independent equality |
|---|---|---|---:|---|---|---|
| Clean reference repeat | 0.9 / 0.9 | PASS | 0 | PASS | PASS | equal |
| Original | 0.879999 / 0.879999 | REGRESSION, `cand:loss:H` | 1 | REGRESSION, same loss | REGRESSION, same loss | equal |
| Edited stale | 0.879999 / 0.9 | INVALID, `cand:binding:H` | 0 | INVALID, same binding | INVALID, same binding | unequal |
| Edited restoration | 0.879999 / 0.879999 | REGRESSION, `cand:loss:H` | 1 | REGRESSION, same loss | REGRESSION, same loss | equal |

Both edits used separate files. The stale edit changed seven numbers: the trend score, its three named summaries and the grade, sample and prompt means (0.9399994999999999 to 0.9449997499999999). It retained the raw decimal, output, metadata, reasons, scorer, subject, test, original H, pass bit and bound bit (both 1). Only the candidate artifact digest changed in the study control. No review grant was supplied. Recalculating the seven fields restored the original bytes. The stale edit models a publication fault, not proof that Promptfoo emitted one.

With Promptfoo 0.125.1 exports, the evals-baseline 1.0.0 CLI ran `check` with `--strict` against the supplied baseline. It reported no findings for the stale candidate. Recording that candidate with `--tolerance 0` and checking the reference against it also exited 0. No reverse run showed a gain or changed the protected result. The original and restored forward checks both reported a trend drop from 0.9 to 0.879999 over one sample per side: 0.020001, above the 0.02 allowance.

The separate equality control cost 14 JavaScript lines (667 bytes), two component lookups, one rounding operation and one equality per candidate. It used only that candidate and its protected high-direction slot. It identified only the stale copy. This narrow check assumes a single positive decimal H and a uniquely mapped trend. It did not supply any decision input or alter either implementation.

The candidate, reference and baselines above stand for scratch operands, not files in this repository. The CLI actions describe the experiment, not commands to run from a checkout. Only these results and digests ship here, not the scratch comparators, equality check or original captures. See the [DeepEval control](prototype-mirror-d.md) for the other adapter.

SHA-256 receipts:

- Reference: `a41293eb9b0deaf8cac74bbe4b6945d24a6b94761df6fc1904ffb9bac7e3b82a`
- Original and restored: `a5b4f6c4ee2311795fc9776e5d42c5e63062aceec7665000808c1cfc7e815b4f`
- Stale: `a35baf97addadd8953a3991a4f53eedfec4c2654508784d243204dcc39081eb0`
- Protected manifest: `6f2b0d249e02765e1f4575cce28818e883cbf53b3de282d2c8215ca5f227fc4f`
- Baseline: `da5829faa037d79c37c936873a6351d5ecc90e0319275d210d97b10431e7b0e6`
- Pre-run stimuli: `3badab9ad07c8f072e495a00ac7b68a4028af42d8bfc3de8419f395eceacdf03`
- Full outcomes: `e6d6e2550f6399ef3090c9218c1d095c55f4306ad322316645ddd07b75c4e9de`
- Command receipts: `f5f530c8e6f2d54433e9d6b753e55485d69f2c1e218fac779043ca146c49b1eb`
