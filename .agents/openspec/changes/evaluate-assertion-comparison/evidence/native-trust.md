# Offline trust controls on native exports

A custom verifier distinguished stale, missing and current approval without comparing outcomes. **Admission is not a PASS.** See the [oracle](../oracle.md), [comparison results](../native-results.md) and [public records](native-trust.json).

## Observed decisions

All four sets matched the frozen labels: **108/108 checks**, not additional oracle cases. Each set had 18 admissions (five accepted, 13 rejected), six isolated binding probes and three rejected supplements. This measures proof handling, not discovery of failed slots.

| Challenge | Observed on each set |
| --- | --- |
| Good G; restored R02 or R10 | Admitted. |
| R02 | Appending one space to G broke the reference digest. |
| R03 | Correct G bytes and treatment, but an outsider or another authorized role signed collection. Both failed reference provenance. |
| R04 | Candidate binding failed: Promptfoo presented G against protected F; DeepEval claimed `agent-other` against G. Changing candidate bytes alone also failed. A different, consistently attested synthetic treatment was admitted. |
| R10 | The reduced inventory failed control binding before use. An outsider-signed policy failed provenance. |
| T08 | The authentic old approval disagreed on manifest, reference and predicate, not slot. Result: stale control. |
| T08 missing | Withhold the old record: unverified control, not stale. Outsider, wrong role, wrong id and edited body gave the same result. |
| T08 fresh | Same revised files, new review id and matching proof: tuple admitted. The oracle expects PASS with `KE.cap` outstanding, not a fix. |

DeepEval’s separate producer omission withholds **fresh**, not the exact withheld-**old** challenge above. Each single-field swap against fresh marked just that field stale, including changing the slot to `FR.cap`. Original and restored tuples verified. The pre-replay amendment kept LF, invented treatment and revised inventory as supplements.

## Cost charged to each option

| Reader and file set | Setup: signatures | Revision: signatures | Extra fault signatures | Old → revised reference bytes |
| --- | ---: | ---: | ---: | ---: |
| Promptfoo native (proposal input) | 4 | 4 | 8 | 24,545 → 24,550 |
| Promptfoo one-sample augmentation (strict 1.x) | 4 | 4 | 8 | 32,091 → 32,099 |
| DeepEval native (proposal input) | 4 | 4 | 7 | 4,047 → 4,046 |
| DeepEval one-sample augmentation (strict 1.x) | 4 | 4 | 7 | 6,633 → 6,631 |

Setup signed the G policy and two side-specific receipts, plus an old F approval. This was not a complete old F promotion. Each revision changed one predicate (Promptfoo contains → icontains; DeepEval threshold 0.5 → 0.75), regenerated the manifest and reference, and required a new approval, policy and two receipts. Mombasa still failed. Each profile bound its own old and fresh ids to immutable body hashes. Promptfoo needed one extra synthetic F-bound receipt for R04. Across sets: 32 study signatures, 30 fault signatures and four edited bodies reusing a signature.

Shared custom JavaScript: 65 lines capture, 132 issuance, 112 verification and 37 common, including blanks. Neither framework supplied it. The verifier checked each side separately. It used the policy slot in the tuple but **hard-coded `KE.cap`** in the required decision and output labels. It never derived a failure from the export. See the separate [one-reference eligibility check](native-eligibility.md) for attribution. No second outcome matcher or proposed comparator ran.

One operator simulated three authorized roles and an outsider per set with separate ephemeral Ed25519 keys. Separate issuer and verifier processes do not prove independent human review, secure custody, bypass resistance or deployment cost.

## Data-only replay

1. Check SHA-256 of `pins` against `578c76da9f00f9c2db06b552e86c379c6098a6fce63d8f56ff9a9250d630dc68`. Hash each profile’s `authority`, `fixtures` and `snapshot` against those pins. Serialize each subtree separately as UTF-8 JSON, original key order, two-space indentation, LF and one final LF. Hash decoded `expectationsUtf8`, `stimuliUtf8` and predicate strings verbatim against their linked digests.
2. Decode Base64 signatures and DER SubjectPublicKeyInfo keys. Verify Ed25519 on each decoded UTF-8 `body` string without reformatting or adding LF. Require domain `eb-native-trust-v1`, matching profile and right purpose: controller → policy, collector → collection, reviewer → approval. Ignore `signedBy` for authority. The outsider’s `witnessKey` only checks the negative controls.
3. Resolve each challenge’s named proofs. Check policy and manifest first, then reference digest and collection receipt against policy. For a review require the policy id, literal `approve-noncritical-failure:KE.cap` and exact body SHA-256 in that profile’s `authority.reviews`. Missing or invalid evidence is unverified. Otherwise compare policy manifest, reference, slot and predicate with the signed tuple. A difference is stale. Either rejection appends the fixed `reference-unapproved:KE.cap` label.
4. Only after reference checks succeed, match the candidate receipt to its supplied digest and treatment. Require each receipt’s own side label. A verified review yields the fixed `admit:reviewed-reference:KE.cap` label. Repeat `bindingOnly` against fresh and compare with `observed.observations`.

Web Crypto reproduced the Node.js 25.9.0 decisions from public data. Of 66 bodies, 42 verified for their purpose, 20 only under another role or outsider, and four edited bodies failed. The local run also rehashed the source objects. The bundle omits raw reports and inventories: it lets readers verify signed claims, not reconstruct exports, authenticate institutional identities or prove what generated the bytes.
