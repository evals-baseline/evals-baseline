import { types } from 'node:util';
import { SLOT_LIMIT, isSlotId } from './controls.mjs';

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

export const findingCodes = Object.freeze([...new Set(Object.values(findingScopes).flatMap(({ file, slot }) => [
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

export function makeResult(findings, gains = [], outstanding = []) {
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

export function validateResult(value, observedExit) {
  return receivedResultProblem(value) === null && Object.is(value.exit, observedExit);
}

export function displayResult(value) {
  const problem = receivedResultProblem(value);
  return problem ? refusedResult(problem) : value;
}
