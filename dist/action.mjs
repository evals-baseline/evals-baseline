// evals-baseline 2.0.0 (specification 2.0)
// Generated file. Do not edit. Rebuild with: node build/build.mjs

class InputError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const MAX_NUMBER_BYTES = 64;
const MAX_NUMBER_EXPONENT = 64;
const DECIMAL_PLACES = MAX_NUMBER_BYTES + MAX_NUMBER_EXPONENT;
const decimalUnit = 10n ** BigInt(DECIMAL_PLACES);
const decimalPattern = /^(-?)(0|[1-9][0-9]*)(?:\.([0-9]+))?(?:[eE]([+-]?[0-9]+))?$/;

function normalizedDecimal(raw, maxExponent) {
  const match = decimalPattern.exec(raw);
  if (!match) throw new InputError('invalid');
  const [, sign, whole, fraction = '', exponent = '0'] = match;
  const writtenPower = Number(exponent);
  if (Math.abs(writtenPower) > maxExponent) throw new InputError('limit');
  const digits = whole + fraction;
  let end = digits.length;
  while (end && digits[end - 1] === '0') end--;
  if (!end) return { coefficient: 0n, power: 0 };
  const coefficient = BigInt(sign + digits.slice(0, end));
  return { coefficient, power: writtenPower + whole.length - end };
}

class Decimal {
  constructor(raw) {
    if (typeof raw !== 'string') throw new InputError('invalid');
    if (raw.length > MAX_NUMBER_BYTES) throw new InputError('limit');
    const { coefficient, power } = normalizedDecimal(raw, MAX_NUMBER_EXPONENT);
    this.raw = raw;
    this.coefficient = coefficient;
    this.power = power;
    Object.freeze(this);
  }

  toString() {
    return this.raw;
  }

  toJSON() {
    return JSON.rawJSON(this.raw);
  }
}

function decimal(value) {
  return value instanceof Decimal || Number.isFinite(value);
}

function decimalParts(value) {
  if (value instanceof Decimal) return value;
  if (!Number.isFinite(value)) throw new InputError('invalid');
  return normalizedDecimal(String(value), 324);
}

function decimalScale(coefficient, power) {
  return power === 0 ? coefficient : coefficient * 10n ** BigInt(power);
}

function decimalUnits(value) {
  if (!decimal(value)) return null;
  if (Number.isSafeInteger(value)) return BigInt(value) * decimalUnit;
  const { coefficient, power } = decimalParts(value);
  if (power === 0) return coefficient * decimalUnit;
  const shift = power + DECIMAL_PLACES;
  return shift < 0 ? coefficient / 10n ** BigInt(-shift) : decimalScale(coefficient, shift);
}

function integerValue(value) {
  if (!decimal(value)) return undefined;
  const { coefficient, power } = decimalParts(value);
  return power < 0 ? undefined : decimalScale(coefficient, power);
}

function compareDecimal(a, b) {
  const left = decimalParts(a);
  const right = decimalParts(b);
  const common = Math.min(left.power, right.power);
  const x = decimalScale(left.coefficient, left.power - common);
  const y = decimalScale(right.coefficient, right.power - common);
  return x < y ? -1 : x > y ? 1 : 0;
}

function millionths(value) {
  const { coefficient, power } = decimalParts(value);
  const shift = power + 6;
  if (shift >= 0) return decimalScale(coefficient, shift);
  const divisor = 10n ** BigInt(-shift);
  const units = coefficient / divisor;
  const twiceRemainder = (coefficient % divisor) * 2n;
  if (twiceRemainder >= divisor) return units + 1n;
  if (twiceRemainder < -divisor) return units - 1n;
  return units;
}

function appendStructuralKey(value, parts) {
  if (decimal(value)) {
    const { coefficient, power } = decimalParts(value);
    parts.push(`${coefficient}e${power}`);
  } else if (Array.isArray(value)) {
    parts.push('[');
    for (let i = 0; i < value.length; i++) {
      if (i) parts.push(',');
      appendStructuralKey(value[i], parts);
    }
    parts.push(']');
  } else if (value && typeof value === 'object') {
    parts.push('{');
    let first = true;
    for (const key of Object.keys(value).sort()) {
      if (!first) parts.push(',');
      first = false;
      parts.push(JSON.stringify(key), ':');
      appendStructuralKey(value[key], parts);
    }
    parts.push('}');
  } else if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    parts.push(JSON.stringify(value));
  } else {
    throw new InputError('invalid');
  }
}

function keyOf(value) {
  const parts = [];
  appendStructuralKey(value, parts);
  return parts.join('');
}

const RUN_LIMIT = 8_388_608;
const CONTROL_LIMIT = 1_048_576;
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const numberCharacter = /[0-9.eE+-]/;

function parseDocument(text) {
  const spaces = /[ \t\r\n]+/y;
  let cursor = 0;
  let values = 0;

  function whitespace() {
    spaces.lastIndex = cursor;
    if (spaces.test(text)) cursor = spaces.lastIndex;
  }

  function take(char) {
    if (text[cursor] !== char) return false;
    cursor++;
    return true;
  }

  function string() {
    const start = cursor;
    if (!take('"')) throw new InputError('invalid');
    let escaped = false;
    while (cursor < text.length) {
      const code = text.charCodeAt(cursor++);
      if (code === 34) {
        return escaped ? JSON.parse(text.slice(start, cursor)) : text.slice(start + 1, cursor - 1);
      }
      if (code < 32) throw new InputError('invalid');
      if (code === 92) {
        escaped = true;
        cursor++;
      }
    }
    throw new InputError('invalid');
  }

  function number() {
    const start = cursor;
    while (cursor < text.length && numberCharacter.test(text[cursor])) {
      if (cursor - start === MAX_NUMBER_BYTES) throw new InputError('limit');
      cursor++;
    }
    return new Decimal(text.slice(start, cursor));
  }

  function object(depth) {
    const result = Object.create(null);
    whitespace();
    if (take('}')) return result;
    do {
      whitespace();
      const key = string();
      if (Object.hasOwn(result, key)) throw new InputError('invalid');
      whitespace();
      if (!take(':')) throw new InputError('invalid');
      result[key] = value(depth);
      whitespace();
    } while (take(','));
    if (!take('}')) throw new InputError('invalid');
    return result;
  }

  function array(depth) {
    const result = [];
    whitespace();
    if (take(']')) return result;
    do {
      result.push(value(depth));
      whitespace();
    } while (take(','));
    if (!take(']')) throw new InputError('invalid');
    return result;
  }

  function value(depth) {
    if (++values > 100_000) throw new InputError('limit');
    whitespace();
    const char = text[cursor];
    if (char === '{' || char === '[') {
      if (depth === 32) throw new InputError('limit');
      cursor++;
      return char === '{' ? object(depth + 1) : array(depth + 1);
    }
    if (char === '"') return string();
    if (char === '-' || (char >= '0' && char <= '9')) return number();
    if (text.startsWith('true', cursor)) {
      cursor += 4;
      return true;
    }
    if (text.startsWith('false', cursor)) {
      cursor += 5;
      return false;
    }
    if (text.startsWith('null', cursor)) {
      cursor += 4;
      return null;
    }
    throw new InputError('invalid');
  }

  const root = value(0);
  whitespace();
  if (cursor !== text.length) throw new InputError('invalid');
  return root;
}

function decode(bytes, maxBytes = RUN_LIMIT) {
  if (!(bytes instanceof Uint8Array)) throw new InputError('invalid');
  if (bytes.byteLength > maxBytes || bytes.byteLength > RUN_LIMIT) throw new InputError('limit');
  try {
    return parseDocument(utf8Decoder.decode(bytes));
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('invalid');
  }
}

import { createHash } from 'node:crypto';

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

import { closeSync, constants, fstatSync, linkSync, lstatSync, mkdtempSync, openSync, readSync, rmSync, writeFileSync } from 'node:fs';

function localOperand(path) {
  if (typeof path !== 'string' || !path.trim() || /^[\\/]{2}/.test(path)) return false;
  if (process.platform === 'win32' && /^[a-z]:[\\/](?![\\/])/i.test(path)) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(path);
}

function regularSnapshot(fd, limit) {
  const stat = fstatSync(fd);
  if (!stat.isFile()) throw new InputError('invalid');
  if (stat.size > limit) throw new InputError('limit');
  let buffer = Buffer.allocUnsafe(stat.size + 1);
  let length = 0;
  for (;;) {
    const count = readSync(fd, buffer, length, buffer.length - length, null);
    if (count === 0) return buffer.subarray(0, length);
    length += count;
    if (length > limit) throw new InputError('limit');
    if (length === buffer.length) {
      const expanded = Buffer.allocUnsafe(limit + 1);
      buffer.copy(expanded);
      buffer = expanded;
    }
  }
}

function readBytes(path, maxBytes = RUN_LIMIT) {
  if (!localOperand(path) || !Number.isSafeInteger(maxBytes) || maxBytes < 0) throw new InputError('invalid');
  try {
    if (!lstatSync(path).isFile()) throw new InputError('invalid');
    const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
    try {
      return regularSnapshot(fd, Math.min(maxBytes, RUN_LIMIT));
    } finally {
      closeSync(fd);
    }
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError(error.code === 'ENOENT' ? 'missing' : 'invalid');
  }
}

function publishProposal(text) {
  const staging = mkdtempSync('.evals-proposal-');
  try {
    const path = `${staging}/proposal`;
    writeFileSync(path, text, { flag: 'wx', mode: 0o600 });
    linkSync(path, 'policy.proposed.json');
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function writeProposal(text) {
  if (typeof text !== 'string') throw new InputError('invalid');
  if (text.length > CONTROL_LIMIT || Buffer.byteLength(text) > CONTROL_LIMIT) throw new InputError('limit');
  try {
    publishProposal(text);
  } catch {
    throw new InputError('invalid');
  }
}

const SLOT_LIMIT = 512;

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

function isSlotId(value) {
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

function validatePlan(manifest, rules) {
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

function validatePolicy(policy) {
  controlShape(policy, ['schema', 'manifestSha256', 'referenceSha256', 'referenceTreatment', 'rules', 'exceptions']);
  controlAssert(policy.schema === 'policy/2.0' && controlString(policy.referenceTreatment));
  controlAssert(isControlDigest(policy.manifestSha256) && isControlDigest(policy.referenceSha256));
  controlAssert(Array.isArray(policy.exceptions));
  for (const exception of policy.exceptions) {
    controlShape(exception, ['id', 'reviewId']);
    controlAssert(isSlotId(exception.id) && controlString(exception.reviewId));
  }
}

function referenceFile(trust) {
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

function completeProof(proof) {
  return proofFields.every(field => Object.hasOwn(proof, field));
}

function validateTrust(trust) {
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

function verify(inputs, treatment) {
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

function record(referencePath, treatment) {
  const manifestBytes = readBytes('manifest.json', CONTROL_LIMIT);
  const manifest = decode(manifestBytes, CONTROL_LIMIT);
  const rules = decode(readBytes('rules.json', CONTROL_LIMIT), CONTROL_LIMIT);
  validatePlan(manifest, rules);
  const referenceBytes = readBytes(referencePath, RUN_LIMIT);
  decode(referenceBytes, RUN_LIMIT);
  const proposal = {
    schema: 'policy/2.0',
    manifestSha256: sha256(manifestBytes),
    referenceSha256: sha256(referenceBytes),
    referenceTreatment: treatment,
    rules,
    exceptions: [],
  };
  validatePolicy(proposal);
  const text = `${JSON.stringify(proposal)}\n`;
  decode(Buffer.from(text), CONTROL_LIMIT);
  writeProposal(text);
}

function pfObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !decimal(value);
}

function pfMatchesCount(value, known, unknown = 0) {
  const count = integerValue(value);
  return count !== undefined && count >= BigInt(known) && (unknown === Infinity || count <= BigInt(known + unknown));
}

function pfAdd(total, term) {
  return total === null || term === null ? null : total + term;
}

function pfMean({ score, weight }) {
  return score === null || !weight ? null : score / weight;
}

function pfAmount(units, places = DECIMAL_PLACES) {
  return units === null ? NaN : Number(`${units}e-${places}`);
}

function pfMatchesAmount(value, expected) {
  if (!decimal(value)) return false;
  const actual = Number(value);
  if (!Number.isFinite(actual)) return false;
  if (Number.isNaN(expected)) return true;
  const slack = 16 * Number.EPSILON * Math.max(1, Math.abs(actual), Math.abs(expected));
  return Number.isFinite(expected) && Math.abs(actual - expected) <= slack;
}

function pfTestCounts() {
  return { passed: 0, failed: 0, errors: 0, unknownVerdicts: 0, unknownTests: 0 };
}

function pfLedger() {
  return { names: new Map(), unknownNames: 0, score: 0n, weight: 0n, passed: 0, failed: 0, unknownVerdicts: 0 };
}

function pfUnknownPrompt(prompt, components = Infinity, tests = 1) {
  prompt.unknownNames += components;
  prompt.unknownVerdicts += components;
  if (components) prompt.score = null;
  prompt.tests.unknownTests += tests;
}

function pfAccumulate(ledger, name, score, weight) {
  if (!name) {
    ledger.unknownNames++;
    return;
  }
  let group = ledger.names.get(name);
  if (!group) {
    group = { score: 0n, weight: 0n, count: 0 };
    ledger.names.set(name, group);
  }
  group.count++;
  group.score = pfAdd(group.score, score);
  group.weight = pfAdd(group.weight, weight);
}

function pfContribute(ledger, prompt, component, name, rawWeight) {
  const { score, pass } = component;
  if (pass === true) ledger.passed++;
  else if (pass === false) ledger.failed++;
  else if (pass !== undefined) ledger.unknownVerdicts++;
  const units = decimalUnits(score);
  const weight = decimalUnits(rawWeight);
  const weighted = units === null || weight === null ? null : units * weight;
  ledger.score = pfAdd(ledger.score, weighted);
  ledger.weight = pfAdd(ledger.weight, weight);
  pfAccumulate(ledger, name, weighted, weight);
  pfAccumulate(prompt, name, weighted, weight);
}

function pfMatchesMap(map, ledger, property, mean) {
  if (!pfObject(map)) return false;
  const { names, unknownNames } = ledger;
  const keys = Object.keys(map);
  if (keys.length < names.size || keys.length > names.size + unknownNames) return false;
  if (unknownNames) {
    for (const name of names.keys()) if (!Object.hasOwn(map, name)) return false;
  }
  for (const key of keys) {
    const group = names.get(key);
    if (!unknownNames && !group) return false;
    if (property === 'count') {
      if (!pfMatchesCount(map[key], group?.count ?? 0, unknownNames)) return false;
    } else {
      const units = unknownNames ? null : mean ? pfMean(group) : group[property];
      const places = property === 'score' && !mean ? 2 * DECIMAL_PLACES : DECIMAL_PLACES;
      if (!pfMatchesAmount(map[key], pfAmount(units, places))) return false;
    }
  }
  return true;
}

function pfCheckNamed(source, ledger, scope, requireWeights, issues) {
  if (!pfMatchesMap(source.namedScores, ledger, 'score', scope === 'case')) issues.add(`${scope}-sum`);
  if (requireWeights || Object.hasOwn(source, 'namedScoreWeights')) {
    if (!pfMatchesMap(source.namedScoreWeights, ledger, 'weight', false)) issues.add(`${scope}-weight`);
  }
  if (scope === 'prompt' || Object.hasOwn(source, 'namedScoresCount')) {
    if (!pfMatchesMap(source.namedScoresCount, ledger, 'count', false)) issues.add(`${scope}-count`);
  }
}

function pfAddVerdict(tests, pass) {
  if (pass === true) tests.passed++;
  else if (pass === false) tests.failed++;
  else tests.unknownVerdicts++;
}

function pfGradedVerdict(row, ledger, issues) {
  const { success, gradingResult, failureReason } = row;
  const expected = ledger.failed ? false : ledger.unknownVerdicts ? undefined : true;
  if (typeof success !== 'boolean' || success !== gradingResult.pass || (expected !== undefined && expected !== success)
      || !pfMatchesCount(failureReason, success ? 0 : 1)) issues.add('case-verdict');
  return expected;
}

function pfFinishCase(row, ledger, prompt, run, issues) {
  pfCheckNamed(row, ledger, 'case', false, issues);
  if (row.gradingResult === null) {
    if (!pfMatchesCount(row.score, 0)) issues.add('case-grade');
    if (row.success !== false || !pfMatchesCount(row.failureReason, 2)) issues.add('case-verdict');
    prompt.tests.errors++;
    run.errors++;
    return;
  }
  const grade = row.gradingResult;
  pfCheckNamed(grade, ledger, 'case', true, issues);
  if (ledger.weight === 0n) issues.add('unsupported');
  const mean = pfMean(ledger);
  const expected = pfAmount(mean);
  if (!pfMatchesAmount(row.score, expected) || !pfMatchesAmount(grade.score, expected)) issues.add('case-grade');
  prompt.score = pfAdd(prompt.score, mean);
  prompt.passed += ledger.passed;
  prompt.failed += ledger.failed;
  prompt.unknownVerdicts += ledger.unknownVerdicts;
  const pass = pfGradedVerdict(row, ledger, issues);
  pfAddVerdict(prompt.tests, pass);
  pfAddVerdict(run, pass);
}

function pfCheckPrompt(prompt, issues) {
  const { metrics } = prompt.source;
  pfCheckNamed(metrics, prompt, 'prompt', true, issues);
  if (!pfMatchesAmount(metrics.score, pfAmount(prompt.score))) issues.add('prompt-grade');
  if (!pfMatchesCount(metrics.assertPassCount, prompt.passed, prompt.unknownVerdicts)) issues.add('prompt-assertions-passed');
  if (!pfMatchesCount(metrics.assertFailCount, prompt.failed, prompt.unknownVerdicts)) issues.add('prompt-assertions-failed');
  const { tests } = prompt;
  const unknown = tests.unknownVerdicts + tests.unknownTests;
  if (!pfMatchesCount(metrics.testPassCount, tests.passed, unknown)) issues.add('prompt-tests-passed');
  if (!pfMatchesCount(metrics.testFailCount, tests.failed, unknown)) issues.add('prompt-tests-failed');
  if (!pfMatchesCount(metrics.testErrorCount, tests.errors, tests.unknownTests)) issues.add('prompt-tests-errors');
}

function pfCheckRun(stats, tests, issues) {
  const unknown = tests.unknownVerdicts + tests.unknownTests;
  if (!pfMatchesCount(stats.successes, tests.passed, unknown)) issues.add('run-passed');
  if (!pfMatchesCount(stats.failures, tests.failed, unknown)) issues.add('run-failed');
  if (!pfMatchesCount(stats.errors, tests.errors, tests.unknownTests)) issues.add('run-errors');
}

function pfString(value) {
  return typeof value === 'string' && value.length > 0;
}

function pfProfile(value) {
  const results = value?.results;
  return pfObject(value) && pfObject(value.metadata) && value.metadata.promptfooVersion === '0.125.1'
    && !(Array.isArray(value.testCases) && Array.isArray(value.metricsScores))
    && !pfCustomAggregation(value.config) && !pfCustomAggregation(value.config?.defaultTest)
    && pfObject(results) && integerValue(results.version) === 3n && pfObject(results.stats)
    && Array.isArray(results.prompts) && results.prompts.length > 0
    && Array.isArray(results.results) && results.results.length > 0;
}

function pfPrompts(sources) {
  const prompts = new Map();
  for (const [index, source] of sources.entries()) {
    if (!pfObject(source) || !pfObject(source.metrics) || !pfString(source.provider) || prompts.has(source.provider)) return;
    prompts.set(source.provider, { source, index, tests: pfTestCounts(), ...pfLedger() });
  }
  return prompts;
}

function pfProvider(provider) {
  if (!pfObject(provider) || !pfString(provider.id)) return;
  if (Object.hasOwn(provider, 'label') && typeof provider.label !== 'string') return;
  return { id: provider.id, label: provider.label ?? null };
}

function pfPromptReference(row, prompt) {
  const { source, index } = prompt;
  if (Object.hasOwn(row, 'promptIdx') && integerValue(row.promptIdx) !== BigInt(index)) return false;
  if (Object.hasOwn(row, 'promptId') && (!pfString(row.promptId) || row.promptId !== source.id)) return false;
  if (!Object.hasOwn(row, 'prompt')) return true;
  if (!pfObject(row.prompt)) return false;
  for (const key of ['id', 'label', 'provider']) {
    if (Object.hasOwn(row.prompt, key) && (!pfString(row.prompt[key]) || row.prompt[key] !== source[key])) return false;
  }
  return true;
}

function pfCustomAggregation(source) {
  return source?.assertScoringFunction !== undefined || source?.options?.assertScoringFunction !== undefined;
}

function pfWeight(assertion) {
  if (!Object.hasOwn(assertion, 'weight')) return 1;
  const { weight } = assertion;
  return decimal(weight) && compareDecimal(weight, 0) > 0 ? weight : NaN;
}

function pfFlat(assertion) {
  return pfObject(assertion) && pfString(assertion.type) && pfString(assertion.metric)
    && assertion.type !== 'assert-set' && assertion.assert === undefined && assertion.assertions === undefined
    && assertion.componentResults === undefined
    && !pfCustomAggregation(assertion) && decimal(pfWeight(assertion));
}

function pfDeclarations(assertions, issues) {
  const remaining = new Map();
  for (const assertion of assertions) {
    if (!pfFlat(assertion)) {
      issues.add('unsupported');
      continue;
    }
    const key = keyOf(assertion);
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  return remaining;
}

function pfUniformTerms(assertions) {
  if (!assertions?.length || !assertions.every(pfFlat)) return { name: null, weight: NaN };
  const first = assertions[0];
  const sameName = assertions.every(item => item.metric === first.metric);
  const sameWeight = assertions.every(item => compareDecimal(item.weight ?? 1, first.weight ?? 1) === 0);
  return { name: sameName ? first.metric : null, weight: sameWeight ? pfWeight(first) : NaN };
}

function pfConsume(current, remaining, assertion) {
  const key = keyOf(assertion);
  const count = remaining.get(key);
  if (count === undefined) return false;
  if (count) remaining.set(key, count - 1);
  else (current.excess ??= new Set()).add(key);
  return true;
}

function pfRejectExcess({ observations, excess }, start) {
  for (let i = start; i < observations.length; i++) {
    const evidence = observations[i];
    const { selector, codes } = evidence;
    if (!excess.has(keyOf(selector.assertion))) continue;
    if (codes) {
      if (!codes.includes('invalid')) codes.push('invalid');
    } else {
      observations[i] = { selector, state: 'invalid', codes: ['invalid'], evidence };
    }
  }
}

function pfSelector(subject, assertion) {
  return { provider: subject.provider, vars: subject.vars, assertion };
}

function pfObservation(current, assertion, component, state, fault) {
  const { subject, observations, rowFault } = current;
  if (!subject) return;
  const selector = pfSelector(subject, assertion);
  if (state === 'ambiguous') {
    observations.push({ selector, state });
    if (rowFault || fault) current.issues.add(rowFault || fault);
    return;
  }
  const score = component?.score;
  const pass = component?.pass;
  const invalidScore = state !== 'unscored' && !decimal(score);
  const invalidPass = pass !== undefined && typeof pass !== 'boolean';
  if (!rowFault && !fault && !invalidScore && !invalidPass) {
    const observation = { selector, score, pass, state };
    if (component === null) observation.providerError = true;
    observations.push(observation);
    return;
  }
  const codes = [];
  if (rowFault) codes.push(rowFault);
  if (fault && fault !== rowFault) codes.push(fault);
  if (invalidScore) codes.push('invalid-score');
  if (invalidPass) codes.push('invalid-verdict');
  observations.push({ selector, state: 'invalid', codes });
}

function pfScoringError(component) {
  return component.error != null || component.metadata?.scoringError != null;
}

function pfComponent(current, component, remaining) {
  const { ledger, prompt, issues } = current;
  if (!pfObject(component)) {
    issues.add('unsupported');
    current.uncertain = true;
    pfContribute(ledger, prompt, { pass: null }, null, NaN);
    return;
  }
  const { assertion, score, pass } = component;
  const erased = assertion == null || (pfString(assertion.metric) && assertion.type === undefined);
  const error = pfScoringError(component);
  const unscored = error && score === undefined && pass === undefined;
  let fault;
  if (!erased && !pfFlat(assertion)) fault = 'unsupported';
  else if (!erased && remaining && !pfConsume(current, remaining, assertion)) fault = 'invalid';
  if (component.componentResults !== undefined || component.assertions !== undefined || pfCustomAggregation(component)) fault = 'unsupported';
  if (error && !unscored) fault = 'invalid';
  const name = pfString(assertion?.metric) ? assertion.metric : null;
  if (!unscored && erased) {
    const uniform = current.uniform ??= pfUniformTerms(current.assertions);
    pfContribute(ledger, prompt, component, name ?? uniform.name, uniform.weight);
  } else if (!unscored) {
    pfContribute(ledger, prompt, component, name, pfObject(assertion) ? pfWeight(assertion) : NaN);
  }
  if (erased) pfObservation(current, name ? { metric: name } : null, component, 'ambiguous', fault);
  else if (!pfObject(assertion) || !name) {
    issues.add('unsupported');
    current.uncertain = true;
  } else pfObservation(current, assertion, component, unscored ? 'unscored' : pass === undefined ? 'missing-verdict' : 'scored', fault);
}

function pfGrade(current, assertions, components) {
  const remaining = assertions && pfDeclarations(assertions, current.issues);
  if (assertions?.length === components.length) current.assertions = assertions;
  else if (assertions) current.issues.add('invalid');
  const start = current.observations.length;
  for (const component of components) pfComponent(current, component, remaining);
  if (current.excess) pfRejectExcess(current, start);
}

function pfProviderError(current, row, assertions) {
  const error = pfString(row.response?.error) || pfString(row.error);
  for (const assertion of assertions) {
    if (!pfFlat(assertion)) {
      current.issues.add('unsupported');
      if (pfObject(assertion) && pfString(assertion.metric) && pfString(assertion.type)) {
        pfObservation(current, assertion, null, 'unscored', 'unsupported');
      } else current.uncertain = true;
    } else pfObservation(current, assertion, null, 'unscored', error ? undefined : 'invalid');
  }
}

function pfAssign(context, row, provider) {
  const prompt = provider && context.prompts.get(provider.label ?? provider.id);
  if (prompt) return prompt;
  const index = integerValue(row?.promptIdx);
  const source = index !== undefined && context.sources[index];
  const results = row?.gradingResult?.componentResults;
  const components = row?.gradingResult === null ? 0 : Array.isArray(results) && results.length ? results.length : Infinity;
  if (source) pfUnknownPrompt(context.prompts.get(source.provider), components);
  else {
    context.unknownPrompts++;
    context.unknownComponents += components;
  }
}

function pfRowFault(row, prompt) {
  if (!prompt || !decimal(row.testIdx) || pfCustomAggregation(row) || pfCustomAggregation(row.testCase)
      || pfCustomAggregation(row.gradingResult)) return 'unsupported';
  if (!pfPromptReference(row, prompt)) return 'invalid';
  if (Object.hasOwn(row, 'vars') && keyOf(row.vars) !== keyOf(row.testCase.vars)) return 'invalid';
  if (row.gradingResult !== null && (row.response?.error != null || integerValue(row.failureReason) === 2n)) return 'invalid';
}

function pfRow(context, row) {
  const { issues, observations, tests } = context;
  const provider = pfProvider(row?.provider);
  const prompt = pfAssign(context, row, provider);
  const testCase = row?.testCase;
  const grade = row?.gradingResult;
  const subject = provider && pfObject(testCase?.vars) && { provider, vars: testCase.vars };
  if (!subject) {
    issues.add('unsupported');
    context.uncertainCases = undefined;
  }
  if (!pfObject(row) || (grade !== null && (!pfObject(grade) || !Array.isArray(grade.componentResults) || !grade.componentResults.length))) {
    issues.add('unsupported');
    context.uncertainCases?.push(subject);
    if (prompt) pfUnknownPrompt(prompt);
    tests.unknownTests++;
    return;
  }
  const assertions = Array.isArray(testCase?.assert) && testCase.assert.length ? testCase.assert : undefined;
  if (!assertions && grade === null) issues.add('unsupported');
  const current = {
    observations, issues, subject, ledger: pfLedger(),
    rowFault: subject && assertions ? pfRowFault(row, prompt) : 'unsupported',
    prompt: prompt ?? { tests: pfTestCounts(), ...pfLedger() },
  };
  if (grade === null) pfProviderError(current, row, assertions ?? []);
  else pfGrade(current, assertions, grade.componentResults);
  pfFinishCase(row, current.ledger, current.prompt, tests, issues);
  if (current.uncertain || (!assertions && grade === null)) context.uncertainCases?.push(subject);
}

function pfUnsupported() {
  return { observations: [], issues: ['unsupported'] };
}

function promptfoo(value) {
  if (!pfProfile(value)) return pfUnsupported();
  const { prompts: sources, results, stats } = value.results;
  const prompts = pfPrompts(sources);
  if (!prompts) return pfUnsupported();
  const context = {
    sources, prompts, observations: [], issues: new Set(), tests: pfTestCounts(),
    unknownPrompts: 0, unknownComponents: 0, uncertainCases: [],
  };
  for (const row of results) pfRow(context, row);
  if (!context.observations.length) return pfUnsupported();
  for (const prompt of prompts.values()) {
    if (context.unknownPrompts) pfUnknownPrompt(prompt, context.unknownComponents, context.unknownPrompts);
    pfCheckPrompt(prompt, context.issues);
  }
  pfCheckRun(stats, context.tests, context.issues);
  const result = { observations: context.observations, issues: [...context.issues] };
  if (context.issues.has('unsupported') && context.uncertainCases) result.uncertainCases = context.uncertainCases;
  return result;
}

function deepObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !decimal(value);
}

function deepField(row, key) {
  return Object.hasOwn(row, key) ? row[key] : undefined;
}

function deepName(value) {
  return typeof value === 'string' && value.length > 0;
}

function deepRunShape(run) {
  if (!deepObject(run)) return false;
  const conversations = deepField(run, 'conversationalTestCases');
  const results = deepField(run, 'results');
  return Array.isArray(deepField(run, 'testCases')) && Array.isArray(deepField(run, 'metricsScores')) &&
    (conversations === undefined || (Array.isArray(conversations) && conversations.length === 0)) &&
    !(deepObject(results) && decimal(deepField(results, 'version')));
}

function deepGrade(row) {
  const score = deepField(row, 'score');
  const pass = deepField(row, 'success');
  if (Object.hasOwn(row, 'error')) {
    if (deepName(row.error) && !Object.hasOwn(row, 'score') && pass === false) {
      return { state: 'unscored', pass };
    }
    return { state: 'invalid', codes: ['invalid'] };
  }
  const measured = decimal(score);
  const judged = typeof pass === 'boolean';
  if (measured && !Object.hasOwn(row, 'success')) return { state: 'missing-verdict', score };
  if (measured && judged) return { state: 'scored', score, pass };
  const codes = [];
  if (!measured) codes.push('invalid-score');
  if (!judged) codes.push('invalid-verdict');
  return { state: 'invalid', codes, pass: judged ? pass : undefined };
}

function deepObservation(identity, row, grade) {
  const { name } = row;
  const threshold = deepField(row, 'threshold');
  const strictMode = deepField(row, 'strictMode');
  const selector = { ...identity, metric: { name } };
  const omitted = grade.state === 'missing-verdict' && !Object.hasOwn(row, 'threshold');
  if (!Object.hasOwn(row, 'strictMode') || (!omitted && !Object.hasOwn(row, 'threshold'))) {
    return { selector, state: 'ambiguous' };
  }
  if (typeof strictMode !== 'boolean' || (!omitted && !decimal(threshold))) {
    return { selector, state: 'invalid', codes: [...(grade.codes ?? []), 'unsupported'] };
  }
  selector.metric.threshold = omitted ? null : threshold;
  selector.metric.strictMode = strictMode;
  return { selector, ...grade };
}

function deepTotals() {
  return { scores: new Map(), passes: 0, fails: 0, errors: 0, unknown: 0, unreadableScores: 0 };
}

function deepAccount(groups, name, grade) {
  let group = groups.get(name);
  if (!group) {
    group = deepTotals();
    groups.set(name, group);
  }
  if (grade.state === 'unscored' || grade.state === 'missing-verdict') {
    group.errors++;
    return grade.state === 'missing-verdict';
  }
  if (typeof grade.pass !== 'boolean') {
    group.unknown++;
    return undefined;
  }
  if (grade.pass) group.passes++;
  else group.fails++;
  if (grade.state === 'scored') {
    const key = keyOf(grade.score);
    group.scores.set(key, (group.scores.get(key) ?? 0) + 1);
  } else {
    group.unreadableScores++;
  }
  return grade.pass;
}

function deepIdentity(row) {
  if (!deepObject(row)) return undefined;
  const input = deepField(row, 'input');
  const expectedOutput = deepField(row, 'expectedOutput') ?? null;
  if (typeof input === 'string' && (expectedOutput === null || typeof expectedOutput === 'string')) {
    return { input, expectedOutput };
  }
}

function deepUnsupportedCase(context, identity) {
  context.issues.add('unsupported');
  if (identity) context.uncertainCases?.push(identity);
  else context.uncertainCases = undefined;
}

function deepCase(context, row) {
  const { issues, observations, groups } = context;
  const identity = deepIdentity(row);
  if (!deepObject(row) || !Array.isArray(deepField(row, 'metricsData'))) {
    deepUnsupportedCase(context, identity);
    context.unknownGroups = true;
    return undefined;
  }
  let unreadable = false;
  let verdict = true;
  for (const metric of row.metricsData) {
    if (!deepObject(metric) || !deepName(deepField(metric, 'name'))) {
      unreadable = true;
      if (verdict !== false) verdict = undefined;
      continue;
    }
    const grade = deepGrade(metric);
    if (identity) observations.push(deepObservation(identity, metric, grade));
    const pass = deepAccount(groups, metric.name, grade);
    if (pass !== true && verdict !== false) verdict = pass;
  }
  if (unreadable) context.unknownGroups = true;
  if (unreadable || !identity) deepUnsupportedCase(context, identity);
  const success = deepField(row, 'success');
  if (typeof success !== 'boolean') issues.add('invalid');
  else if (verdict !== undefined && verdict !== success) issues.add('case-verdict');
  return verdict;
}

function deepCount(issues, value, expected, unknown, code) {
  const count = integerValue(value);
  if (count === undefined || count < 0n) issues.add('invalid');
  else if (count < BigInt(expected) || (unknown !== null && count > BigInt(expected + unknown))) issues.add(code);
}

function deepScores(issues, scores, group, unknown) {
  if (!Array.isArray(scores)) {
    issues.add('invalid');
    return;
  }
  let unmatched = 0;
  for (const score of scores) {
    if (!decimal(score)) {
      issues.add('invalid');
      return;
    }
    const key = keyOf(score);
    const count = group.scores.get(key);
    if (!count) unmatched++;
    else if (count === 1) group.scores.delete(key);
    else group.scores.set(key, count - 1);
  }
  if (group.scores.size || unmatched < group.unreadableScores ||
    (unknown !== null && unmatched > group.unreadableScores + unknown)) issues.add('metric-scores');
}

function deepSummaries(context, rows) {
  const { issues, groups, unknownGroups } = context;
  const summaries = new Map();
  for (const row of rows) {
    const name = deepObject(row) && deepField(row, 'metric');
    if (!deepName(name)) {
      issues.add('invalid');
      continue;
    }
    if (summaries.has(name)) {
      issues.add('invalid');
      summaries.set(name, null);
      continue;
    }
    if (!groups.has(name)) {
      if (!unknownGroups) issues.add('invalid');
      else groups.set(name, deepTotals());
    }
    summaries.set(name, row);
  }
  for (const [name, group] of groups) {
    const row = summaries.get(name);
    if (!row) {
      issues.add('invalid');
      continue;
    }
    const unknown = unknownGroups ? null : group.unknown;
    deepScores(issues, deepField(row, 'scores'), group, unknown);
    deepCount(issues, deepField(row, 'passes'), group.passes, unknown, 'metric-passed');
    deepCount(issues, deepField(row, 'fails'), group.fails, unknown, 'metric-failed');
    deepCount(issues, deepField(row, 'errors'), group.errors, unknown, 'metric-errors');
  }
}

function deepeval(value) {
  const observations = [];
  if (!deepRunShape(value)) return { observations, issues: ['unsupported'] };
  const issues = new Set();
  const context = { issues, observations, groups: new Map(), unknownGroups: false, uncertainCases: [] };
  let passed = 0;
  let failed = 0;
  for (const row of value.testCases) {
    const verdict = deepCase(context, row);
    if (verdict === true) passed++;
    else if (verdict === false) failed++;
  }
  if (!observations.length) return { observations, issues: ['unsupported'] };
  deepSummaries(context, value.metricsScores);
  const unknown = value.testCases.length - passed - failed;
  deepCount(issues, deepField(value, 'testPassed'), passed, unknown, 'run-passed');
  deepCount(issues, deepField(value, 'testFailed'), failed, unknown, 'run-failed');
  const result = { observations, issues: [...issues] };
  if (issues.has('unsupported') && context.uncertainCases) result.uncertainCases = context.uncertainCases;
  return result;
}

function meetsRawThreshold(score, threshold) {
  return Object.hasOwn(threshold, 'min')
    ? compareDecimal(score, threshold.min) >= 0
    : compareDecimal(score, threshold.max) <= 0;
}

function matchCaseKey(selector, prompt) {
  return prompt ? keyOf([selector.provider, selector.vars]) : keyOf([selector.input, selector.expectedOutput]);
}

function matchCaseLookup(cases, prompt) {
  let previous;
  let group;
  return selector => {
    const same = previous && (prompt
      ? previous.provider === selector.provider && previous.vars === selector.vars
      : previous.input === selector.input && previous.expectedOutput === selector.expectedOutput);
    if (!same) {
      group = cases.get(matchCaseKey(selector, prompt));
      previous = selector;
    }
    return group;
  };
}

function matchInventory(manifest, policy, prompt) {
  const rules = new Map(policy.rules.map(rule => [rule.id, rule]));
  const slots = [];
  const cases = new Map();
  for (const { id, selector, metric } of [...manifest.required, ...manifest.diagnostic]) {
    const slot = { id, rule: rules.get(id), defects: new Set(), count: 0 };
    slots.push(slot);
    const key = matchCaseKey(selector, prompt);
    if (!cases.has(key)) cases.set(key, { slots: [], properties: new Map() });
    const group = cases.get(key);
    group.slots.push(slot);
    if (!group.properties.has(metric)) {
      group.properties.set(metric, { slots: [], definitions: new Map(), strict: [], ordinary: [] });
    }
    const property = group.properties.get(metric);
    property.slots.push(slot);
    property.definitions.set(keyOf(prompt ? selector.assertion : selector.metric), slot);
    if (!prompt) (selector.metric.strictMode ? property.strict : property.ordinary).push(slot);
  }
  return { slots, lookup: matchCaseLookup(cases, prompt) };
}

function matchAmbiguous(context, slots) {
  if (slots?.length) context.ambiguous.add(slots);
  else context.issues.add('ambiguous');
}

function matchUnexpected(context) {
  context.issues.add('unexpected');
}

function matchChangedDefinitions(context) {
  for (const { slots } of context.changed) {
    let surplus = true;
    for (const slot of slots) {
      if (slot.matchedDefinition) continue;
      surplus = false;
      slot.defects.add(slots.length === 1 ? 'definition-mismatch' : 'ambiguous');
    }
    if (surplus) matchUnexpected(context);
  }
}

function matchIdentity(context, observation) {
  const { selector, state } = observation;
  const group = context.lookup(selector);
  const definition = context.prompt ? selector.assertion : selector.metric;
  const name = context.prompt ? definition?.metric : definition.name;
  const property = group?.properties.get(name);
  if (state === 'ambiguous') {
    matchAmbiguous(context, name === undefined ? group?.slots : property?.slots);
    return;
  }
  if (!property) return matchUnexpected(context);
  if (!context.prompt && state === 'missing-verdict' && definition.threshold === null) {
    const possible = definition.strictMode ? property.strict : property.ordinary;
    if (possible.length === 1) return possible[0];
    if (possible.length > 1) {
      matchAmbiguous(context, possible);
      return;
    }
  } else {
    const slot = property.definitions.get(keyOf(definition));
    if (slot) {
      slot.matchedDefinition = true;
      return slot;
    }
  }
  if (state === 'invalid' && observation.codes?.includes('unsupported')) {
    if (property.slots.length === 1) return property.slots[0];
    return matchAmbiguous(context, property.slots);
  }
  context.changed.add(property);
}

function matchValidScore(score, rule) {
  if (!decimal(score)) return false;
  if (!rule) return true;
  if (rule.predicate === 'boolean') return compareDecimal(score, 0) === 0 || compareDecimal(score, 1) === 0;
  const [low, high] = rule.range;
  return compareDecimal(score, low) >= 0 && compareDecimal(score, high) <= 0;
}

function matchObservation(context, slot, observation) {
  const { id, rule, defects } = slot;
  if (++slot.count > 1) defects.add('duplicate');
  if (observation.state === 'invalid') {
    for (const code of observation.codes ?? ['invalid']) defects.add(code);
    if (!observation.evidence) return;
  }
  const { score, pass, state, providerError } = observation.evidence ?? observation;
  if (context.throws.has(id)) {
    slot.placeholder = (state === 'unscored' && !providerError)
      || (context.prompt && pass === false && decimal(score) && compareDecimal(score, 0) === 0);
    return;
  }
  if (context.blocked.has(id)) return;
  if (state === 'unscored') {
    if (rule) defects.add('unscored');
    return;
  }
  const valid = matchValidScore(score, rule);
  if (!valid) defects.add('invalid-score');
  if (state === 'missing-verdict') {
    if (rule) defects.add('missing-verdict');
    return;
  }
  if (typeof pass !== 'boolean') defects.add('invalid-verdict');
  if (!rule || !valid) return;
  const expected = rule.predicate === 'boolean' ? compareDecimal(score, 1) === 0 : meetsRawThreshold(score, rule.predicate);
  if (pass !== expected) defects.add('invalid-verdict');
  else if (!defects.size) slot.grade = { score, pass };
}

function matchUncertainty(context, uncertainCases) {
  const groups = new Set();
  for (const selector of uncertainCases) {
    const group = context.lookup(selector);
    if (group) groups.add(group);
  }
  for (const group of groups) {
    for (const slot of group.slots) slot.uncertain = true;
  }
}

function matchCoverage(context, slot, unknown) {
  const { id, rule, defects, count } = slot;
  if (!count && (unknown || slot.uncertain)) return;
  if (rule && !count && !defects.size) defects.add('missing');
  if (!context.throws.has(id)) return;
  if (count !== 1 || !slot.placeholder || defects.has('ambiguous')) defects.add('invalid');
  else if (rule && !context.blocked.has(id)) defects.add('unscored');
}

function matchRun(side, manifest, policy, verifiedSide) {
  const prompt = manifest.profile === 'promptfoo@0.125.1';
  const { value, receipt, blocked } = verifiedSide;
  const { observations, issues, uncertainCases } = prompt ? promptfoo(value) : deepeval(value);
  const { slots, lookup } = matchInventory(manifest, policy, prompt);
  const context = {
    prompt, lookup, blocked, throws: new Set(receipt.errors), issues: new Set(issues),
    ambiguous: new Set(), changed: new Set(),
  };
  for (const observation of observations) {
    const slot = matchIdentity(context, observation);
    if (slot) matchObservation(context, slot, observation);
  }
  matchChangedDefinitions(context);
  for (const group of context.ambiguous) {
    for (const slot of group) slot.defects.add('ambiguous');
  }
  if (uncertainCases?.length) matchUncertainty(context, uncertainCases);
  const unknown = context.issues.has('unsupported') && !uncertainCases;
  const findings = [];
  const rows = new Map();
  for (const code of context.issues) findings.push({ side, slot: null, code });
  for (const slot of slots) {
    matchCoverage(context, slot, unknown);
    const { id, defects, grade } = slot;
    for (const code of defects) findings.push({ side, slot: id, code });
    if (grade && !defects.size) rows.set(id, grade);
  }
  return { findings, rows };
}

import { types } from 'node:util';

const resultSchema = 'result/2.0';
const resultByteLimit = 262144;
const resultFields = ['schema', 'status', 'exit', 'findings', 'gains', 'outstanding'];
const findingFields = ['side', 'slot', 'code'];
const resultExits = { PASS: 0, REGRESSION: 1, INVALID: 2, INCOMPLETE: 3 };
const candidateGaps = ['missing', 'unscored', 'missing-verdict'];
const candidateRegressions = ['hard-breach', 'new-failure', 'excess-loss'];
const resultFileCodes = ['limit', 'invalid', 'missing', 'binding'];
const resultExportCodes = ['provenance', 'unsupported', 'ambiguous'];
const resultExportFile = new Set([
  ...resultFileCodes, ...resultExportCodes, 'unexpected',
  'case-sum', 'case-count', 'case-weight', 'case-grade', 'case-verdict',
  'prompt-sum', 'prompt-count', 'prompt-weight', 'prompt-grade', 'prompt-assertions-passed', 'prompt-assertions-failed',
  'prompt-tests-passed', 'prompt-tests-failed', 'prompt-tests-errors', 'run-passed', 'run-failed', 'run-errors',
  'metric-scores', 'metric-passed', 'metric-failed', 'metric-errors',
]);
const resultExportSlot = [
  ...candidateGaps, ...resultExportCodes, 'invalid', 'scorer-mismatch', 'revision-mismatch', 'definition-mismatch',
  'duplicate', 'invalid-score', 'invalid-verdict',
];
const findingScopes = {
  candidate: { file: resultExportFile, slot: new Set([...resultExportSlot, ...candidateRegressions]) },
  reference: { file: resultExportFile, slot: new Set([...resultExportSlot, 'hard-breach', 'unapproved']) },
  control: {
    file: new Set([...resultFileCodes, 'exception']),
    slot: new Set(['exception', 'unverified-approval', 'stale-approval']),
  },
};

const findingCodes = Object.freeze([...new Set(Object.values(findingScopes).flatMap(({ file, slot }) => [
  ...file, ...slot,
]))].sort());

function resultDataField(value, key) {
  const field = Object.getOwnPropertyDescriptor(value, key);
  return field?.enumerable && Object.hasOwn(field, 'value');
}

function resultRecord(value, fields, ordered) {
  if (!value || typeof value !== 'object' || types.isProxy(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  const keys = Reflect.ownKeys(value);
  return keys.length === fields.length && fields.every((key, i) =>
    (!ordered || keys[i] === key) && resultDataField(value, key));
}

function resultList(value, maxLength = Infinity) {
  if (types.isProxy(value) || !Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return false;
  if (value.length > maxLength || Reflect.ownKeys(value).length !== value.length + 1) return false;
  for (let i = 0; i < value.length; i++) if (!resultDataField(value, i)) return false;
  return true;
}

function resultTuple(value, ordered) {
  if (!resultRecord(value, findingFields, ordered)) return false;
  const { side, slot, code } = value;
  if (typeof side !== 'string' || !Object.hasOwn(findingScopes, side)) return false;
  const scope = findingScopes[side];
  return slot === null ? scope.file.has(code) : isSlotId(slot) && scope.slot.has(code);
}

function resultStatus(findings) {
  let status = 'PASS';
  for (const { side, code } of findings) {
    if (side !== 'candidate') return 'INVALID';
    if (candidateGaps.includes(code)) status = 'INCOMPLETE';
    else if (!candidateRegressions.includes(code)) return 'INVALID';
    else if (status === 'PASS') status = 'REGRESSION';
  }
  return status;
}

function resultEnvelope(findings, gains, outstanding) {
  const status = resultStatus(findings);
  return { schema: resultSchema, status, exit: resultExits[status], findings, gains, outstanding };
}

function refusedResult(code) {
  return resultEnvelope([{ side: 'control', slot: null, code }], [], []);
}

function resultOrder(left, right) {
  if (left.side !== right.side) return left.side < right.side ? -1 : 1;
  if (left.slot !== right.slot) return (left.slot ?? '') < (right.slot ?? '') ? -1 : 1;
  if (left.code !== right.code) return left.code < right.code ? -1 : 1;
  return 0;
}

function distinctFindings(findings) {
  const ordered = findings.map(({ side, slot, code }) => ({ side, slot, code })).sort(resultOrder);
  let end = 0;
  for (const item of ordered) {
    if (!end || resultOrder(ordered[end - 1], item) !== 0) ordered[end++] = item;
  }
  ordered.length = end;
  return ordered;
}

function resultEvidenceProblem({ findings, gains, outstanding }) {
  const improved = new Set(gains);
  const continuing = new Set(outstanding);
  const compared = new Set(improved);
  for (const id of continuing) compared.add(id);
  const unavailable = new Set();
  let blocked = false;
  for (const { side, slot, code } of findings) {
    if (side !== 'candidate') blocked = true;
    if (slot === null) {
      if (code === 'missing' || code === 'limit' || code === 'binding') blocked = true;
    } else if (side === 'candidate' && candidateRegressions.includes(code)) {
      if (improved.has(slot) || (code === 'new-failure' && continuing.has(slot))) return 'invalid';
      compared.add(slot);
    } else {
      unavailable.add(slot);
    }
  }
  if (blocked && compared.size) return 'invalid';
  for (const id of unavailable) if (compared.has(id)) return 'invalid';
  return compared.size + unavailable.size > SLOT_LIMIT ? 'limit' : null;
}

function resultProblem(value) {
  const problem = resultEvidenceProblem(value);
  if (problem) return problem;
  return Buffer.byteLength(JSON.stringify(value)) > resultByteLimit ? 'limit' : null;
}

function makeResult(findings, gains = [], outstanding = []) {
  if (!resultList(findings) || !findings.every(item => resultTuple(item, false)) ||
      !resultList(gains) || !gains.every(isSlotId) || !resultList(outstanding) || !outstanding.every(isSlotId)) {
    return refusedResult('invalid');
  }
  const result = resultEnvelope(distinctFindings(findings), [...new Set(gains)].sort(), [...new Set(outstanding)].sort());
  const problem = resultProblem(result);
  return problem ? refusedResult(problem) : result;
}

function canonicalIds(values) {
  return resultList(values, SLOT_LIMIT) && values.every((id, i) => isSlotId(id) && (!i || values[i - 1] < id));
}

function receivedResultProblem(value) {
  if (!resultRecord(value, resultFields, true) || value.schema !== resultSchema) return 'invalid';
  const { status, exit, findings, gains, outstanding } = value;
  if (!resultList(findings, resultByteLimit) || !canonicalIds(gains) || !canonicalIds(outstanding)) return 'invalid';
  for (let i = 0; i < findings.length; i++) {
    if (!resultTuple(findings[i], true) || (i && resultOrder(findings[i - 1], findings[i]) >= 0)) return 'invalid';
  }
  if (status !== resultStatus(findings) || !Object.is(exit, resultExits[status])) return 'invalid';
  return resultProblem(value);
}

function validateResult(value, observedExit) {
  return receivedResultProblem(value) === null && Object.is(value.exit, observedExit);
}

function displayResult(value) {
  const problem = receivedResultProblem(value);
  return problem ? refusedResult(problem) : value;
}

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

function compare(verified) {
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

function render(result) {
  const { status, exit, findings, gains, outstanding } = displayResult(result);
  const lines = [`${status} (${exit})`];
  for (const { side, slot, code } of findings) lines.push(`${side} ${slot ?? '-'} ${code}`);
  for (const id of gains) lines.push(`gain ${id}`);
  for (const id of outstanding) lines.push(`outstanding ${id}`);
  return lines.join('\n');
}

const commandUsage = 'usage: evals-baseline check <candidate-file> --treatment <name> [--json]\n'
  + '       evals-baseline record <reference-file> --treatment <name>\n'
  + '       evals-baseline --help\n'
  + '       evals-baseline --version\n';

function commandFailure() {
  return makeResult([{ side: 'control', slot: null, code: 'invalid' }]);
}

function commandSnapshot(path, maxBytes) {
  try {
    const bytes = readBytes(path, maxBytes);
    return { value: decode(bytes, maxBytes), sha256: sha256(bytes) };
  } catch (error) {
    if (error?.code === 'missing' || error?.code === 'invalid' || error?.code === 'limit') {
      return { error: error.code };
    }
    throw error;
  }
}

function check(candidatePath, treatment) {
  try {
    const inputs = {
      manifest: commandSnapshot('manifest.json', CONTROL_LIMIT),
      policy: commandSnapshot('policy.json', CONTROL_LIMIT),
      trust: commandSnapshot('evals-trust.json', CONTROL_LIMIT),
      candidate: commandSnapshot(candidatePath, RUN_LIMIT),
    };
    const referencePath = referenceFile(inputs.trust.value);
    if (referencePath !== undefined) inputs.reference = commandSnapshot(referencePath, RUN_LIMIT);
    return compare(verify(inputs, treatment));
  } catch {
    return commandFailure();
  }
}

function commandOperand(value) {
  return typeof value === 'string' && value.trim() !== '' && !value.startsWith('-');
}

function checkOutput(result, json) {
  const decision = validateResult(result, result?.exit) ? result : commandFailure();
  const body = json ? JSON.stringify(decision) : render(decision);
  return { stdout: `${body}\n`, stderr: '', exit: decision.exit };
}

function recordOutput(path, treatment) {
  try {
    record(path, treatment);
    return { stdout: 'PROPOSED\n', stderr: '', exit: 0 };
  } catch {
    return { stdout: '', stderr: 'evals-baseline: cannot create proposal\n', exit: 2 };
  }
}

function command(argv) {
  const [verb, path, flag, treatment, format] = argv;
  if (argv.length === 1) {
    if (verb === '--version') return { stdout: '2.0.0\n', stderr: '', exit: 0 };
    if (verb === '--help') return { stdout: commandUsage, stderr: '', exit: 0 };
  }
  if (commandOperand(path) && flag === '--treatment' && commandOperand(treatment)) {
    if (verb === 'record' && argv.length === 4) return recordOutput(path, treatment);
    if (verb === 'check' && (argv.length === 4 || (argv.length === 5 && format === '--json'))) {
      return checkOutput(check(path, treatment), format === '--json');
    }
  }
  if (verb === 'check' && argv.includes('--json')) return checkOutput(commandFailure(), true);
  return { stdout: '', stderr: commandUsage, exit: 2 };
}

const actionAnnotationLimit = 10;

function actionOutput(result, observedExit) {
  if (!validateResult(result, observedExit)) return null;
  const { status, exit, findings } = result;
  const shown = Math.min(findings.length, actionAnnotationLimit);
  let stdout = '';
  for (let i = 0; i < shown; i++) {
    const { side, slot, code } = findings[i];
    stdout += `::error::${side} ${slot ?? '-'} ${code}\n`;
  }
  if (findings.length > actionAnnotationLimit) {
    stdout += '::notice::Additional findings omitted. See the result output.\n';
  }
  const output = `status=${status}\nexit-code=${exit}\nresult=${JSON.stringify(result)}\n`;
  return { stdout, output, exit };
}

import { appendFileSync } from 'node:fs';

{
  function actionDecision() {
    const candidate = process.env.INPUT_CANDIDATE;
    const treatment = process.env.INPUT_TREATMENT;
    if (!candidate?.trim() || !treatment?.trim()) return null;
    const result = check(candidate, treatment);
    return actionOutput(result, result?.exit);
  }

  const decision = actionDecision();
  if (!decision) {
    process.stdout.write('::error::Invalid Action input or result.\n');
    process.exitCode = 2;
  } else {
    process.exitCode = decision.exit;
    if (decision.stdout) process.stdout.write(decision.stdout);
    const destination = process.env.GITHUB_OUTPUT;
    if (destination) {
      try {
        appendFileSync(destination, decision.output);
      } catch {
        process.stderr.write('evals-baseline: cannot write Action outputs\n');
        process.exitCode = 2;
      }
    }
  }
}
