# Assertion Decisions Specification Delta

## Purpose

Define the conditional major's decision for each required observation. These rules specify a paper challenger, not the behavior of strict 1.x.

## ADDED Requirements

### Requirement: Admissible reference first

The comparator SHALL reject a reference with missing required evidence, a hard predicate failure, any hard bound breach or a noncritical failure without a matching valid exception. A malformed, missing or ineligible reference MUST yield INVALID. Until the entire reference is admissible, the comparator MUST NOT issue candidate performance findings, gains or outstanding exceptions. It MUST retain independently established input defects on either side.

#### Scenario: Hard failure at the starting point

- **WHEN** the reference fails the hard Nairobi check but the candidate fixes it
- **THEN** the result is INVALID, not a passing improvement

#### Scenario: Unreviewed noncritical failure

- **WHEN** the reference scores 0.70 against a noncritical minimum predicate of 0.80 and hard floor of 0.60 without an exception
- **THEN** the reference is INVALID despite meeting the hard floor

#### Scenario: A review cannot waive a bound

- **WHEN** a reviewed noncritical reference scores 0.59 against the same hard floor and the candidate improves to 0.60
- **THEN** the result is INVALID because the reference breached the bound

#### Scenario: R07 repeats the same inadmissible score

- **WHEN** an approved noncritical reference and candidate both score 0.59 against a hard floor of 0.60 with no other defect
- **THEN** report only the reference bound breach and INVALID, with no candidate performance finding, gain or outstanding id

#### Scenario: Both sides have independent input defects

- **WHEN** both sides omit a required slot or lack a required verdict
- **THEN** report the gap on both sides, reject the reference and withhold all performance comparisons

#### Scenario: Partial reference

- **WHEN** the reference is absent, omits a trial, contains an unscored required error or lacks a required verdict
- **THEN** the comparator rejects the reference rather than taking the intersection or treating missing evidence as an accepted failure

### Requirement: Every trial stands alone

The comparator MUST evaluate every uniquely supported required trial separately. No gain, diagnostic, weight, larger sample, alternative subject or successful repeat SHALL offset another loss. The comparator MUST NOT average, select the best attempt, retry or infer statistical significance.

#### Scenario: A fixed and B lost across cases

- **WHEN** only Kenya's noncritical capital failure is approved and a constructed candidate fixes Kenya but loses Peru's capital while the weighted mean stays 0.9375
- **THEN** Peru's new failure blocks and Kenya is a gain, even though both sample counts and the case digest are unchanged

#### Scenario: A fixed and B lost within one case

- **WHEN** two distinct equally weighted properties under one metric change from approved failure and pass to pass and failure
- **THEN** the second property blocks and the first is a gain despite the unchanged case mean

#### Scenario: Another trial improves by more

- **WHEN** required trials of the same property change from 0.90 to 0.87 and 0.90 to 0.95 with allowance 0.02
- **THEN** the first has excess loss and the second is a gain; the combined decision is REGRESSION

### Requirement: Native predicates cannot be traded for trend

Every hard predicate MUST pass. A newly failed predicate SHALL block even if it is noncritical and the score stays within allowance and bound. The comparator MUST use the native verdict and check any declared numeric threshold on the original decimal with its declared direction and inclusivity. It MUST NOT turn a numerical trend into a verdict or mistake an arbitrary score for a Boolean pass bit.

#### Scenario: Small fall crosses the threshold

- **WHEN** a higher-is-better score with predicate at least 0.80 falls from 0.80 to 0.79, above floor 0.60 and within allowance 0.02, with consistent verdicts
- **THEN** the newly failed predicate gives REGRESSION even for a noncritical check, without excess loss

#### Scenario: Small increase crosses the threshold

- **WHEN** latency with predicate at most 110 ms increases from 110 to 111 ms, below ceiling 120 and within allowance 10, with consistent verdicts
- **THEN** the newly failed predicate gives REGRESSION without a bound breach or excess loss

#### Scenario: Score and verdict disagree below rounding precision

- **WHEN** the candidate claims success at 0.7999999 against an inclusive minimum of 0.80
- **THEN** the result is INVALID for contradictory evidence, even though the rounded score is 0.800000

#### Scenario: The predicate is not the metric magnitude

- **WHEN** a valid threshold check has a raw cost of 0.002 and a true native verdict
- **THEN** the check retains both facts; the numeric comparison does not substitute 1 for the cost

### Requirement: Exact hard bound independent of direction and agreement

The comparator SHALL compare the original score exactly to its inclusive hard minimum for higher-is-better or maximum for lower-is-better. A reference breach invalidates the reference. Given an admissible reference, a valid in-range candidate score beyond the bound MUST block even on a noncritical test, within allowance or under an exception. The comparator MUST distinguish a hard breach from a score outside the valid scale.

#### Scenario: Ceiling crossed inside allowance

- **WHEN** latency moves from 90 to 96 ms with predicate at most 110, ceiling 95 and allowance 10, within its declared scale
- **THEN** the candidate incurs a hard breach despite passing both predicate and trend

#### Scenario: Inclusive lower edge

- **WHEN** a valid scale includes both 0.60 and 0.5999999 and the hard floor is 0.60
- **THEN** the first meets the bound and the second breaches it even though both round to 0.600000

#### Scenario: Inclusive upper edge

- **WHEN** a valid latency scale includes both 120 and 120.0000001 ms and the hard ceiling is 120
- **THEN** the first meets the bound and the second breaches it regardless of identical rounded values

#### Scenario: Hard Boolean loss has more than one consequence

- **WHEN** a hard Boolean pass bit changes from 1 to 0 with minimum 1 and allowance 0
- **THEN** the result retains the hard breach, new failure and excess loss for that slot instead of stopping at the first cause

### Requirement: Exact directional loss

For trend only, the comparator MUST round each original decimal once to the nearest integer millionth of its unit, ties toward positive infinity. It SHALL subtract candidate from reference for higher-is-better, reference from candidate for lower-is-better. Loss strictly above the effective absolute allowance is excess loss. Equality passes the trend. Negative loss is a gain. There MUST be no binary floating-point conversion, relative tolerance or second rounding of the difference.

#### Scenario: Higher-is-better equality and one unit beyond

- **WHEN** separate candidates score 0.88 and 0.879999 from 0.90 on a 0 to 1 scale with allowance 0.02, predicate at least 0.80 and floor 0.60
- **THEN** the first passes at exactly 20,000 millionths of loss and the second regresses for excess loss alone at 20,001

#### Scenario: Lower-is-better equality and one unit beyond

- **WHEN** separate candidates take 100 and 100.000001 ms from 90 ms with allowance 10 ms, predicate at most 110 and ceiling 120
- **THEN** the first passes and the second regresses for excess loss alone, despite two passing verdicts

#### Scenario: Reverse only after original rounding

- **WHEN** the original candidate latency is 100.0000005 ms against 90 ms with allowance 10 ms
- **THEN** the rounded candidate is 100.000001 ms and loss is 10.000001 ms, so the trend blocks
- **AND** rounding the reversed value 19.9999995 to 20 first cannot justify a passing decision

#### Scenario: Negative tie on a signed scale

- **WHEN** the declared scale admits -0.0000005 and the other score is 0
- **THEN** both round to zero millionths, not a one-millionth loss or gain

#### Scenario: Round the operands rather than the loss

- **WHEN** a higher-is-better score falls from 0.9000005 to 0.9000004 with zero allowance and two passing verdicts
- **THEN** the rounded operands differ by one millionth and the trend fails even though rounding the raw difference would give zero

### Requirement: Only the exact reviewed failure may persist

A failed noncritical reference predicate with a valid exception MAY remain failed only in the same slot. While that failure persists the comparator MUST set its effective numerical allowance to zero. Otherwise it SHALL use the configured allowance. It MUST report an ongoing approved failure as outstanding and retain independent losses and gains. A fix MUST count as a gain without creating credit for another slot.

#### Scenario: No further loss allowed

- **WHEN** an approved 0.70 against predicate at least 0.80, floor 0.60 and configured allowance 0.02 falls to 0.69
- **THEN** the same failure is outstanding but the 0.01 loss gives REGRESSION for excess loss, not a new failure

#### Scenario: Stable and partly improved exceptions

- **WHEN** the only approved failure at 0.70 stays at 0.70 or improves to 0.75 but still misses 0.80 and no other check blocks
- **THEN** both comparisons pass with that id outstanding, and only the second also reports it as a gain

#### Scenario: Fixed exception with a passing verdict

- **WHEN** the approved noncritical check reaches its inclusive threshold of 0.80 with a passing verdict
- **THEN** it is a gain once, not outstanding, and does not excuse any other predicate, subject or trial

### Requirement: Retirement requires reviewed promotion

Comparison MUST be stateless and MUST NOT rewrite approvals on a pass or reuse them under new bindings. A reviewer SHALL promote a fixed native reference and matching policy together, explicitly retiring its exception. Until then only the old reference and its policy authorize that exact original failure. No historical approval SHALL automatically attach to a later reference.

#### Scenario: Fix seen but not promoted

- **WHEN** an approved failure is fixed in one candidate and recurs unchanged against the same original approved reference before promotion
- **THEN** the original exception still applies only to that slot and the failure is outstanding again, not a newly granted exception

#### Scenario: Recurrence after promotion

- **WHEN** review promotes the fixed observation, binds the new reference and removes its exception, then the same predicate fails again
- **THEN** the result is REGRESSION for a new failure; replaying the stale policy against the promoted reference is INVALID

#### Scenario: Predicate revision

- **WHEN** the predicate digest or case revision changes and a protected approval record still binds the copied review id to the old manifest and reference
- **THEN** the independently verified mismatch invalidates the approval and leaves the failed reference observation unapproved, even after the policy's own hashes are updated
