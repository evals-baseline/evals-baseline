# DeepEval: a stale trend hid the loss from protected strict

Publishing 0.9 on the auxiliary trend while leaving H at 0.879999 made protected strict pass. The paired prototype still reported the loss. This post-review `single/N02` control was not blind. It did not change the native scorer, frozen trial or primary totals in the [prototype results](../prototype-results.md). The edited export models a publication fault, not a fault observed in a native DeepEval run.

| Candidate | H / trend | Expected | Strict CLI exit | Protected strict, with or without reverse | Paired | Independent mismatch |
|---|---|---|---:|---|---|---|
| Clean repeat | 0.9 / 0.9 | Pass | 0 | PASS | PASS | No |
| Original | 0.879999 / 0.879999 | Loss | 1 | REGRESSION | REGRESSION | No |
| Stale, edited | 0.879999 / 0.9 | Block: loss if advisory, binding error if exact | 0 | PASS | REGRESSION | Yes |
| Restored, edited | 0.879999 / 0.879999 | Loss | 1 | REGRESSION | REGRESSION | No |

Every regression had exactly `cand:loss:H`; every pass had no findings. All gains and outstanding lists were empty. The adapter raised no issues. The paired result meets advisory semantics, not exact mirror validation (`INVALID`, `cand:binding:H`). The stale pass meets neither.

The reference, reviewed inventory, scorer identity, threshold 0.8, allowance 0.02 and supplied baseline stayed fixed. The clean repeat used the reference treatment on both sides. The edited candidate changed only the trend row's `score` and its `metricsScores` entry's sole `scores` value, both 0.879999 → 0.9. Metadata, case, stimulus, original H, pass=1, bound=1, success counts and candidate treatment remained unchanged. Restoring those two tokens reproduced the original bytes. No edited export has native provenance or a new approval.

The evals-baseline 1.0.0 CLI (spec 1.0) ran `check` with `--strict` against the supplied baseline. It reported a trend drop of 0.020001 over the 0.02 allowance on the original and restored candidates only. All four checks reported that H itself was not compared. For each reverse probe, the CLI ran `record` on the candidate with `--tolerance 0`, then checked the reference against that temporary baseline with `--strict`. Both steps exited 0 with no upward signal. The unmodified scratch adapter and comparators received the same bytes.

A separate candidate-only check selected the protected input, expected output, H and trend key. It rounded H to millionths with ties toward positive infinity and compared it to the published trend. It detected only the stale control. This cost 15 Python lines (847 bytes), one additional parse and one slot lookup with decimal arithmetic. It does not validate other channels, directions or provenance. It was not fed into either decision.

The candidate, reference and baselines above stand for scratch operands, not files in this repository. The CLI actions describe the experiment, not commands to run from a checkout. Only these results and digests ship here, not the scratch comparators, equality check or original captures. See the [Promptfoo control](prototype-mirror-p.md) for the other adapter.

SHA-256: reference/clean `8d2b495b207401b072274c170ea78c1eab7247ff0ee8f2fa5a43c89a2b19f9aa`; original/restored `b5f207309e88afb945aa59f6bd2996cd6c72ecf3bc97dbcc06315d8d486f94e1`; stale `90602c3efe3b575df13068a90f1e1a61d35a9f2c4fb1931d2dc239e941ca41cf`. Input and code index `f687be6e211be35ed3305842c0455e547e0ed57710a59ea21a412a69bb4a67ca`; command and result record `ebd603cbe5ff764b1c69bcd0eea93b6c2a47def01b442ec9434e728d68ca1c45`.
