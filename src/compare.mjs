import { integerValue, millionths } from './decimal.mjs';
import { matchRun, meetsRawThreshold } from './match.mjs';
import { makeResult } from './result.mjs';

function comparisonBreach(rule, grade) {
  return (rule.class === 'hard' && !grade.pass) || !meetsRawThreshold(grade.score, rule.bound);
}

function referenceEligibility(verified, reference, findings) {
  const { policy, approved } = verified;
  const claimed = new Set(policy.exceptions.map(entry => entry.id));
  const ineligible = new Set();
  const unavailable = new Set();
  for (const { side, slot } of findings) {
    if (side === 'reference' && slot !== null) unavailable.add(slot);
  }
  for (const rule of policy.rules) {
    const { id } = rule;
    const grade = reference.rows.get(id);
    if (claimed.has(id) && (grade?.pass || unavailable.has(id))) {
      ineligible.add(id);
      findings.push({ side: 'control', slot: id, code: 'exception' });
    }
    if (!grade) continue;
    if (comparisonBreach(rule, grade)) findings.push({ side: 'reference', slot: id, code: 'hard-breach' });
    if (!grade.pass && rule.class === 'noncritical' && !approved.has(id)) {
      findings.push({ side: 'reference', slot: id, code: 'unapproved' });
    }
  }
  if (!ineligible.size) return findings;
  return findings.filter(({ slot, code }) => !ineligible.has(slot) || (code !== 'unverified-approval' && code !== 'stale-approval'));
}

function compareGrades(rule, before, after, findings, gains, outstanding) {
  const { id } = rule;
  if (comparisonBreach(rule, after)) findings.push({ side: 'candidate', slot: id, code: 'hard-breach' });
  if (before.pass && !after.pass) findings.push({ side: 'candidate', slot: id, code: 'new-failure' });
  const ongoing = !before.pass && !after.pass;
  if (ongoing) outstanding.push(id);
  const decrease = millionths(before.score) - millionths(after.score);
  const loss = rule.direction === 'higher' ? decrease : -decrease;
  const allowance = ongoing ? 0n : integerValue(rule.allowedLoss);
  if (loss > allowance) findings.push({ side: 'candidate', slot: id, code: 'excess-loss' });
  if (loss < 0n || (!before.pass && after.pass)) gains.push(id);
}

export function compare(verified) {
  const { manifest, policy } = verified;
  if (!manifest || !policy) return makeResult(verified.findings);
  const reference = verified.reference && matchRun('reference', manifest, policy, verified.reference);
  const candidate = verified.candidate && matchRun('candidate', manifest, policy, verified.candidate);
  let findings = verified.findings.concat(reference?.findings ?? [], candidate?.findings ?? []);
  if (reference) findings = referenceEligibility(verified, reference, findings);
  if (!reference || !candidate || findings.some(item => item.side !== 'candidate')) return makeResult(findings);
  const gains = [];
  const outstanding = [];
  for (const rule of policy.rules) {
    const after = candidate.rows.get(rule.id);
    if (after) compareGrades(rule, reference.rows.get(rule.id), after, findings, gains, outstanding);
  }
  return makeResult(findings, gains, outstanding);
}
