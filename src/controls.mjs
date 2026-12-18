import { InputError, compareDecimal, decimal, integerValue, keyOf } from './decimal.mjs';

export const SLOT_LIMIT = 512;

const slotIdentity = ['caseId', 'caseRevision', 'subject', 'metric', 'assertionId', 'predicateSha256', 'scorer', 'version'];
const slotFields = ['id', ...slotIdentity, 'trial', 'selector'];
const ruleFields = ['id', 'class', 'predicate', 'unit', 'range', 'direction', 'bound', 'allowedLoss'];
const proofFields = ['id', 'scorer', 'version', 'caseRevision', 'predicateSha256'];

function controlAssert(condition, code = 'invalid') {
  if (!condition) throw new InputError(code);
}

function controlObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !decimal(value);
}

function controlShape(value, names) {
  controlAssert(controlObject(value) && Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key)));
}

function controlString(value) {
  return typeof value === 'string' && value.length > 0;
}

export function isSlotId(value) {
  return typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
}

function isControlDigest(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

function promptSelectorTrial({ selector, metric }) {
  controlShape(selector, ['provider', 'vars', 'assertion']);
  const { provider, vars, assertion } = selector;
  controlShape(provider, ['id', 'label']);
  controlAssert(controlString(provider.id) && (provider.label === null || typeof provider.label === 'string'));
  controlAssert(controlObject(vars) && controlObject(assertion));
  controlAssert(Object.hasOwn(assertion, 'type') && controlString(assertion.type));
  controlAssert(Object.hasOwn(assertion, 'metric') && assertion.metric === metric);
  for (const field of ['threshold', 'weight']) {
    if (Object.hasOwn(assertion, field)) controlAssert(decimal(assertion[field]));
  }
  return Object.hasOwn(vars, 'trial') ? vars.trial : undefined;
}

function deepSelectorTrial(slot) {
  controlShape(slot.selector, ['input', 'expectedOutput', 'metric']);
  const { input, expectedOutput, metric } = slot.selector;
  controlAssert(typeof input === 'string' && (expectedOutput === null || typeof expectedOutput === 'string'));
  controlShape(metric, ['name', 'threshold', 'strictMode']);
  controlAssert(metric.name === slot.metric && typeof metric.strictMode === 'boolean');
  controlAssert(metric.threshold === null || decimal(metric.threshold));
  const marker = ' [trial=';
  const start = input.lastIndexOf(marker);
  if (start >= 0 && input.endsWith(']')) return input.slice(start + marker.length, -1);
}

function reviewedSlots(manifest) {
  controlShape(manifest, ['schema', 'suite', 'revision', 'profile', 'required', 'diagnostic']);
  const { schema, suite, revision, profile, required, diagnostic } = manifest;
  controlAssert(schema === 'manifest/2.0' && controlString(suite) && controlString(revision));
  controlAssert(profile === 'promptfoo@0.125.1' || profile === 'deepeval@4.3.3');
  controlAssert(Array.isArray(required) && Array.isArray(diagnostic));
  controlAssert(required.length + diagnostic.length <= SLOT_LIMIT, 'limit');
  controlAssert(required.length > 0);
  const slots = new Map();
  const selectors = new Set();
  const properties = new Map();
  const selectorTrial = profile === 'promptfoo@0.125.1' ? promptSelectorTrial : deepSelectorTrial;
  for (const inventory of [required, diagnostic]) {
    for (const slot of inventory) {
      controlShape(slot, slotFields);
      controlAssert(isSlotId(slot.id) && !slots.has(slot.id));
      controlAssert(slotIdentity.every(field => controlString(slot[field])) && isControlDigest(slot.predicateSha256));
      controlAssert(controlString(slot.trial));
      const trial = selectorTrial(slot);
      controlAssert(trial === undefined || trial === slot.trial);
      const selector = keyOf(slot.selector);
      controlAssert(!selectors.has(selector));
      selectors.add(selector);
      const property = keyOf(slotIdentity.map(field => slot[field]));
      const trials = properties.get(property);
      if (trials) {
        controlAssert(trial !== undefined && !trials.has(undefined) && !trials.has(trial));
        trials.add(trial);
      } else {
        properties.set(property, new Set([trial]));
      }
      slots.set(slot.id, slot);
    }
  }
  return slots;
}

function ruleEndpoint(value, field, [lo, hi]) {
  controlShape(value, [field]);
  const point = value[field];
  controlAssert(decimal(point) && compareDecimal(lo, point) <= 0 && compareDecimal(point, hi) <= 0);
  return point;
}

function validateSlotRule(rule, selector) {
  const { predicate, unit, range, direction, bound, allowedLoss } = rule;
  controlAssert(rule.class === 'hard' || rule.class === 'noncritical');
  controlAssert(Array.isArray(range) && range.length === 2 && range.every(decimal));
  controlAssert(compareDecimal(range[0], range[1]) <= 0);
  const allowance = integerValue(allowedLoss);
  controlAssert(allowance !== undefined && allowance >= 0n);
  if (predicate === 'boolean') {
    controlAssert(unit === 'bit' && direction === 'higher' && allowance === 0n);
    controlAssert(compareDecimal(range[0], 0) === 0 && compareDecimal(range[1], 1) === 0);
    const minimum = ruleEndpoint(bound, 'min', range);
    controlAssert(compareDecimal(minimum, rule.class === 'hard' ? 1 : 0) === 0);
    const threshold = selector.metric?.threshold;
    if (threshold != null) controlAssert(compareDecimal(threshold, 0) > 0 && compareDecimal(threshold, 1) <= 0);
    return;
  }
  controlAssert(controlString(unit) && unit !== 'bit' && (direction === 'higher' || direction === 'lower'));
  const field = direction === 'higher' ? 'min' : 'max';
  const point = ruleEndpoint(predicate, field, range);
  ruleEndpoint(bound, field, range);
  const threshold = (selector.metric ?? selector.assertion).threshold;
  if (threshold != null) controlAssert(compareDecimal(point, threshold) === 0);
}

export function validatePlan(manifest, rules) {
  const slots = reviewedSlots(manifest);
  controlAssert(Array.isArray(rules) && rules.length === manifest.required.length);
  const rulesById = new Map();
  for (const rule of rules) {
    controlShape(rule, ruleFields);
    controlAssert(slots.has(rule.id) && !rulesById.has(rule.id));
    validateSlotRule(rule, slots.get(rule.id).selector);
    rulesById.set(rule.id, rule);
  }
  controlAssert(manifest.required.every(slot => rulesById.has(slot.id)));
  return { slots, rulesById };
}

export function validatePolicy(policy) {
  controlShape(policy, ['schema', 'manifestSha256', 'referenceSha256', 'referenceTreatment', 'rules', 'exceptions']);
  controlAssert(policy.schema === 'policy/2.0' && controlString(policy.referenceTreatment));
  controlAssert(isControlDigest(policy.manifestSha256) && isControlDigest(policy.referenceSha256));
  controlAssert(Array.isArray(policy.exceptions));
  for (const exception of policy.exceptions) {
    controlShape(exception, ['id', 'reviewId']);
    controlAssert(isSlotId(exception.id) && controlString(exception.reviewId));
  }
}

export function referenceFile(trust) {
  if (!controlObject(trust) || !Object.hasOwn(trust, 'referenceFile')) return;
  const name = trust.referenceFile;
  if (controlString(name) && name !== '.' && name !== '..' && !/[\\/\0]|^[A-Za-z]:/.test(name)) return name;
}

function validateReceipt(receipt) {
  controlShape(receipt, ['sha256', 'treatment', 'profile', 'scorers', 'errors']);
  controlAssert(isControlDigest(receipt.sha256) && controlString(receipt.treatment) && controlString(receipt.profile));
  controlAssert(Array.isArray(receipt.errors) && receipt.errors.every(isSlotId));
  controlAssert(new Set(receipt.errors).size === receipt.errors.length && Array.isArray(receipt.scorers));
  for (const proof of receipt.scorers) {
    controlAssert(controlObject(proof) && Object.hasOwn(proof, 'id') && isSlotId(proof.id));
    for (const key of Object.keys(proof)) {
      controlAssert(proofFields.includes(key) && controlString(proof[key]));
    }
    if (Object.hasOwn(proof, 'predicateSha256')) controlAssert(isControlDigest(proof.predicateSha256));
  }
}

export function completeProof(proof) {
  return proofFields.every(field => Object.hasOwn(proof, field));
}

export function validateTrust(trust) {
  controlShape(trust, ['schema', 'manifestSha256', 'policySha256', 'referenceFile', 'reference', 'candidates', 'approvals']);
  controlAssert(trust.schema === 'trust/2.0' && referenceFile(trust) !== undefined);
  controlAssert(isControlDigest(trust.manifestSha256) && isControlDigest(trust.policySha256));
  controlAssert(Array.isArray(trust.candidates) && Array.isArray(trust.approvals));
  validateReceipt(trust.reference);
  const candidates = new Map();
  for (const receipt of trust.candidates) {
    validateReceipt(receipt);
    controlAssert(!candidates.has(receipt.treatment));
    candidates.set(receipt.treatment, receipt);
  }
  const approvals = new Map();
  for (const approval of trust.approvals) {
    controlShape(approval, ['reviewId', 'manifestSha256', 'referenceSha256', 'id', 'predicateSha256']);
    controlAssert(controlString(approval.reviewId) && !approvals.has(approval.reviewId) && isSlotId(approval.id));
    controlAssert(isControlDigest(approval.manifestSha256) && isControlDigest(approval.referenceSha256));
    controlAssert(isControlDigest(approval.predicateSha256));
    approvals.set(approval.reviewId, approval);
  }
  return { candidates, approvals };
}
