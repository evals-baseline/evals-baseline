import { completeProof, validatePlan, validatePolicy, validateTrust } from './controls.mjs';

function snapshotErrors(inputs, findings) {
  for (const name of ['trust', 'manifest', 'policy', 'candidate', 'reference']) {
    const snapshot = inputs[name];
    if (name === 'reference' && !snapshot) continue;
    if (snapshot && !snapshot.error) continue;
    const side = name === 'candidate' || name === 'reference' ? name : 'control';
    findings.push({ side, slot: null, code: snapshot ? snapshot.error : 'missing' });
  }
}

function boundReceipt(side, snapshot, receipt, findings) {
  if (!snapshot || snapshot.error) return false;
  if (receipt && receipt.sha256 === snapshot.sha256) return true;
  findings.push({ side, slot: null, code: 'binding' });
  return false;
}

function controlPinsMatch(inputs, trust, findings) {
  for (const name of ['manifest', 'policy']) {
    const snapshot = inputs[name];
    if (snapshot && !snapshot.error && snapshot.sha256 !== trust[`${name}Sha256`]) {
      findings.push({ side: 'control', slot: null, code: 'binding' });
      return false;
    }
  }
  return inputs.manifest && !inputs.manifest.error && inputs.policy && !inputs.policy.error;
}

function completeInventory(receipt, slots) {
  if (receipt.scorers.length !== slots.size) return false;
  const seen = new Set();
  for (const proof of receipt.scorers) {
    if (!completeProof(proof) || !slots.has(proof.id) || seen.has(proof.id)) return false;
    seen.add(proof.id);
  }
  return true;
}

function receiptListsValid(trust, candidate, slots) {
  if (!trust.reference.errors.every(id => slots.has(id))) return false;
  return trust.candidates.every(receipt => receipt.errors.every(id => slots.has(id))
    && (receipt === candidate || completeInventory(receipt, slots)));
}

function slotProofs(side, receipt, slots, findings) {
  const proofs = new Map();
  for (const proof of receipt.scorers) {
    if (!slots.has(proof.id)) {
      findings.push({ side, slot: null, code: 'provenance' });
      continue;
    }
    proofs.set(proof.id, proofs.has(proof.id) ? null : proof);
  }
  const blocked = new Set();
  function block(slot, code) {
    blocked.add(slot);
    findings.push({ side, slot, code });
  }
  for (const [id, slot] of slots) {
    const proof = proofs.get(id);
    if (!proof || !completeProof(proof)) block(id, 'provenance');
    if (!proof) continue;
    if ((Object.hasOwn(proof, 'scorer') && proof.scorer !== slot.scorer)
      || (Object.hasOwn(proof, 'version') && proof.version !== slot.version)) block(id, 'scorer-mismatch');
    if (Object.hasOwn(proof, 'caseRevision') && proof.caseRevision !== slot.caseRevision) block(id, 'revision-mismatch');
    if (Object.hasOwn(proof, 'predicateSha256') && proof.predicateSha256 !== slot.predicateSha256) block(id, 'definition-mismatch');
  }
  return blocked;
}

function verifiedExport(side, snapshot, receipt, plan, result) {
  const { manifest, policy, findings } = result;
  if (side === 'reference' && snapshot.sha256 !== policy.referenceSha256) {
    findings.push({ side, slot: null, code: 'binding' });
    return;
  }
  const blocked = slotProofs(side, receipt, plan.slots, findings);
  if (receipt.profile !== manifest.profile || (side === 'reference' && receipt.treatment !== policy.referenceTreatment)) {
    findings.push({ side, slot: null, code: 'provenance' });
    return;
  }
  return { value: snapshot.value, receipt, blocked };
}

function verifyClaims({ slots, rulesById }, approvals, result) {
  const { policy, reference, findings, approved } = result;
  const claims = new Map();
  for (const { id, reviewId } of policy.exceptions) claims.set(id, claims.has(id) ? null : reviewId);
  for (const [id, reviewId] of claims) {
    const slot = slots.get(id);
    if (!reviewId || rulesById.get(id)?.class !== 'noncritical') {
      findings.push({ side: 'control', slot: slot ? id : null, code: 'exception' });
      continue;
    }
    if (!reference || reference.blocked.has(id)) continue;
    const proof = approvals.get(reviewId);
    if (!proof) {
      findings.push({ side: 'control', slot: id, code: 'unverified-approval' });
    } else if (proof.manifestSha256 !== policy.manifestSha256 || proof.referenceSha256 !== policy.referenceSha256
      || proof.id !== id || proof.predicateSha256 !== slot.predicateSha256) {
      findings.push({ side: 'control', slot: id, code: 'stale-approval' });
    } else {
      approved.add(id);
    }
  }
}

export function verify(inputs, treatment) {
  const findings = [];
  const result = {
    manifest: undefined, policy: undefined, reference: undefined, candidate: undefined, findings, approved: new Set(),
  };
  snapshotErrors(inputs, findings);
  if (!inputs.trust || inputs.trust.error) return result;
  const trust = inputs.trust.value;
  try {
    const { candidates, approvals } = validateTrust(trust);
    const candidate = candidates.get(treatment);
    if (!inputs.reference) findings.push({ side: 'reference', slot: null, code: 'missing' });
    const referenceBound = boundReceipt('reference', inputs.reference, trust.reference, findings);
    const candidateBound = boundReceipt('candidate', inputs.candidate, candidate, findings);
    if (!controlPinsMatch(inputs, trust, findings)) return result;
    const { value: manifest } = inputs.manifest;
    const { value: policy } = inputs.policy;
    validatePolicy(policy);
    if (policy.manifestSha256 !== inputs.manifest.sha256) {
      findings.push({ side: 'control', slot: null, code: 'binding' });
      return result;
    }
    const plan = validatePlan(manifest, policy.rules);
    if (!receiptListsValid(trust, candidate, plan.slots)) {
      findings.push({ side: 'control', slot: null, code: 'invalid' });
      return result;
    }
    result.manifest = manifest;
    result.policy = policy;
    if (referenceBound) result.reference = verifiedExport('reference', inputs.reference, trust.reference, plan, result);
    if (candidateBound) result.candidate = verifiedExport('candidate', inputs.candidate, candidate, plan, result);
    verifyClaims(plan, approvals, result);
  } catch (error) {
    if (error.code !== 'invalid' && error.code !== 'limit') throw error;
    findings.push({ side: 'control', slot: null, code: error.code });
  }
  return result;
}
