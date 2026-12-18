# Isolated prototype: defer assertion comparison v2

**DEFER v2. Keep 1.x and the reviewed baseline authoritative.** The strongest case for v2 is that the paired prototype found all 18 regressions and all five gains on each reader from the original exports. It needed neither extra producer metrics nor a reverse CLI pass. It also caught a loss that escaped the DeepEval controls after review.

But the strongest guarded 1.x alternative matched all 83 primary statuses on each reader. A reverse check recovered the gains where it could run. A candidate-only check caught the later DeepEval defect too. Neither unique protection nor materially lower upkeep on both readers is established. Reconsider if a repeatable gap survives those checks or measured work falls materially on both readers.

This experiment extends the [earlier native study](native-results.md). It does not change the [frozen oracle](oracle.md) or authorize implementation, rollout, release or archiving.

## What the comparisons detected

P is Promptfoo; D is single-turn DeepEval. **Raw** uses original metrics. **Single** adds reviewed, one-sample, higher-is-better metrics for protected checks. Within each profile both arms used the same files and shared custom validation. Protected strict uses mapped CLI drops; paired v2 compares original values across files. Neither is native enforcement.

| Decision arm | Status matches P / D | Exact matches P / D | Named hits per reader | Gains per reader |
| --- | --- | --- | --- | --- |
| Protected raw strict | 71/83 · 66/83 | 62/83 · 59/83 | 6/18 | 0/5 |
| Protected single strict, forward | 83/83 · 83/83 | 76/83 · 77/83 | 18/18 | 0/5 |
| Protected single strict, with reverse | 77/77 · 70/70 | 75/77 · 69/70 | 18/18 | 5/5 |
| Paired v2, raw and single separately | 83/83 · 83/83 | 81/83 · 82/83 | 18/18 | 5/5 |

A hit needs a correct candidate regression reason and ID. Exact matches require the status, all side/reason/ID findings, gains and outstanding IDs. The profiles are not independent repeats. See the [ledger](evidence/prototype-ledger.md) and [individual decisions](evidence/prototype-ledger.json).

- **Unchanged raw CLI:** 5/18 expected groups fell on each reader, but 0/18 protected names surfaced. Seven more D direction refusals were not detections. Custom hard checks account for protected raw's six hits. Both raw CLI and protected raw falsely blocked 5/18 D passes (N03, N12, N16, N18, Z01), versus 0/17 P.
- **Single CLI alone:** mapped drops covered 18/18 on each reader, yet 28/39 P and 25/38 D `INVALID` cases exited 0. Paired and protected single blocked no expected passes. Mapping components to slots and deciding exceptions already requires another assertion-aware comparator.
- **Optional reverse:** record the candidate as a temporary zero-tolerance baseline and check the reference against it for gains only. Never promote it. This recovered A03:A, A04:A, N18:L, W02:KE.cap and W04:KE.A on each reader. All 147 available decisions matched paired v2, but only **144/147** matched the oracle. Of 166 reader/case pairs, 19 lacked a reverse result: two absent sides per reader plus four P and eleven D recording refusals. These are not passes or evidence of blanket parity.
- **Shared excess reasons:** A07 stayed `INVALID` on both readers: `control:exception-passing:A` plus an extra `control:approval-stale:A`. R08 stayed `INVALID` for `control:exception-hard:KE.cap` and `control:exception-passing:KE.cap`. P added `control:approval-unverified:KE.cap`; D verified the proof and matched exactly. These were not false blocks.

## Cases that separate the options

- **A01 vs A03:** approved A at 0.70 against 0.80 stayed `PASS` with A outstanding. At 0.75 it was still `PASS` and outstanding, now also a gain. Forward strict missed that distinction.
- **W02:** Kenya's recovery offset Peru's failure. Accuracy stayed 15/16 weighted on P and 3/4 on D. Both raw CLIs exited 0. Protected raw reported `REGRESSION` for hard PE.cap only. Protected single added new and loss; paired and reverse also named the KE.cap gain.
- **X01, separate edited witness:** both raw CLIs exited 1 for group changes; neither diagnosed the duplicate. Single exposed KE.cap and a missing metric. Both protected profiles returned `INVALID` for duplicate FR.cap, missing FR.fmt and hard KE.cap. Only protected single and paired v2 on either profile also reported new and loss for KE.cap. In the separate native D attempt, all four default `assert_test` calls raised missing-parameter errors, not duplicate findings.
- **T08, observed on both readers and profiles:** with revised exports fixed, the CLI always exited 0. Both arms returned `INVALID` with stale proof (`control:approval-stale:KE.cap`) or withheld proof (`control:approval-unverified:KE.cap`), each with `ref:unapproved:KE.cap`. Fresh proof yielded `PASS`, only KE.cap outstanding. This tested a separate simulated review binding, not a deployed trust chain.
- **N05, full precision:** L rose from 90 to 100.0000005 ms against a 10 ms allowance. Subtracting from 120 first gave 30 → 19.9999995, which rounded to 20. Protected strict returned `PASS` on both readers; paired returned `REGRESSION` (`cand:loss:L`). Rounding originals to millionths first, ties toward positive infinity, gave 30 → 19.999999 and a 10.000001 loss. Protected single then agreed. This transform is unrelated to the reverse gain check.

## What could change the decision

**Post-review N02 challenge, outside the totals.** H fell from 0.9 to 0.879999 against a 0.02 allowance. Only the derived trend and summaries were edited to show a stale 0.9. Both CLIs exited 0. On [P](evidence/prototype-mirror-p.md) both arms caught `INVALID` (`cand:binding:H`). On [D](evidence/prototype-mirror-d.md) protected strict returned `PASS` even with reverse; paired returned `REGRESSION` (`cand:loss:H`). That is right only if the mirror is advisory. An exact mirror requires `INVALID` for the binding mismatch, which neither D arm returned.

A separate candidate-only equality check compared rounded H with its trend and flagged only the stale variant on both readers. Clean controls passed; original and restored losses regressed. This nonblind check covered one higher-is-better slot, not other channels, directions or provenance. It did not feed either arm.

**Native evidence and cost still matter.** Per profile, P had 64 native, 17 edited and two absent pairs; D had 71, ten and two. All 18 regression pairs were native per reader. P C13 needed editing for an unscored `INCOMPLETE`; a native throw scored zero (`REGRESSION`). D C14 needed editing for score plus error (`INVALID`); native errors suppressed the score (`INCOMPLETE`). Native origin does not prove enforcement.

Compare guarded single with round-first metrics, one-sided validation and optional reverse against paired raw. This changes the input and producer work: eight checks in two groups became 16 in ten. Shared core size and the small decision branches do not measure adapter, approval or recurring review cost. The [method and costs](evidence/prototype-method.md) describe the local experiment; a clone alone cannot replay its private runners and raw evidence.

Under the [adoption rules](specs/assertion-adoption/spec.md), the smallest useful evidence is one trusted, versioned suite per reader. Establish supported native counting and error boundaries, including P score-only and zero-weight cases, P C13 and D C14. Bind collection, treatment, scorer and trial independently. Show native handling of duplicates, omissions, corrupt totals, hard boundaries and stale metrics. Decide whether mirrors are exact or advisory. Repeat after T07 with the T08 proof challenge and measure setup and recurring ownership on both sides. Full agreement without another comparator or materially more work would favor stopping. An unexplained clean-repeat block or equally costly duplicate manifest argues against a major version. A surviving same-file protection gap or material savings would justify a separate adoption decision, not automatic approval.
