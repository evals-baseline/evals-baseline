import assert from 'node:assert/strict';
import test from 'node:test';
import { verify } from '../src/verify.mjs';
import { noncritical } from './support/decision-mixed.mjs';
import { approve, definitionHash, expectDecision } from './support/decision-samples.mjs';
import { ids, inputs, sample, seal } from './support/v2.mjs';

const kenya = ids['KE.cap'];
const france = ids['FR.cap'];
const foreign = 'd'.repeat(32);
const wrongDigest = 'c'.repeat(64);
const invalid = { findings: [{ side: 'control', slot: null, code: 'invalid' }] };
const binding = { findings: [{ side: 'control', slot: null, code: 'binding' }] };

function noncriticalFailure() {
  const data = sample('deepeval', 'worse', 'worse');
  noncritical(data.policy.rules.find(rule => rule.id === kenya));
  return data;
}

for (const [name, change] of [
  ['trust version', trust => { trust.schema = 'trust/1.0'; }],
  ['additional trust anchor field', trust => { trust.trusted = true; }],
  ['uppercase policy hash', trust => { trust.policySha256 = 'A'.repeat(64); }],
  ['repeated candidate treatment', trust => { trust.candidates.push({ ...trust.candidates[0], sha256: wrongDigest }); }],
  ['missing receipt errors', trust => { delete trust.reference.errors; }],
  ['duplicate confirmed errors', trust => { trust.reference.errors = [kenya, kenya]; }],
  ['unreviewed confirmed errors', trust => { trust.candidates[0].errors = [foreign]; }],
  ['extra receipt field', trust => { trust.candidates[0].verified = true; }],
  ['extra scorer proof field', trust => { trust.reference.scorers[0].digest = wrongDigest; }],
  ['malformed predicate digest', trust => { trust.reference.scorers[0].predicateSha256 = '0'; }],
  ['empty treatment', trust => { trust.candidates[0].treatment = ''; }],
  ['implicit approvals', trust => { delete trust.approvals; }],
]) {
  test(`trust refuses ${name} even when every export digest matches`, () => {
    const data = sample();
    change(data.trust);
    expectDecision(data, 'INVALID', invalid);
  });
}

test('a protected reference must name one plain relative file on every platform', () => {
  for (const name of ['', '.', '..', '../good', 'nested/file', 'nested\\file', '/absolute', 'C:relative', 'bad\u0000name']) {
    const data = sample();
    data.trust.referenceFile = name;
    expectDecision(data, 'INVALID', invalid);
  }
});

test('policy and approval envelopes allow no alternative review mechanism', () => {
  for (const change of [
    ({ policy }) => { policy.schema = 'policy/2.1'; },
    ({ policy }) => { policy.approved = true; },
    ({ policy }) => { delete policy.exceptions; },
    ({ policy }) => { policy.exceptions[0].pattern = '*'; },
    ({ policy }) => { policy.exceptions[0].reviewId = ''; },
    ({ trust }) => { trust.approvals[0].proof = true; },
    ({ trust }) => { delete trust.approvals[0].predicateSha256; },
    ({ trust }) => { trust.approvals.push({ ...trust.approvals[0], id: france }); },
  ]) {
    const data = noncriticalFailure();
    approve(data, kenya);
    change(data);
    expectDecision(seal(data), 'INVALID', invalid);
  }
});

test('replacing manifest and policy together cannot establish reviewed ids or waive checks', () => {
  const data = sample();
  const anchor = structuredClone(data.trust);
  data.manifest.required[0].id = foreign;
  data.policy.rules[0].id = foreign;
  data.policy.exceptions.push({ id: foreign, reviewId: 'invented' });
  seal(data);
  data.trust = anchor;
  expectDecision(data, 'INVALID', binding);
});

test('a pinned policy must itself pin the current manifest and exact reference', () => {
  for (const field of ['manifestSha256', 'referenceSha256']) {
    const data = sample();
    data.policy[field] = wrongDigest;
    data.trust.policySha256 = definitionHash(data.policy);
    const side = field === 'manifestSha256' ? 'control' : 'reference';
    expectDecision(data, 'INVALID', { findings: [{ side, slot: null, code: 'binding' }] });
  }
});

test('both independently wrong receipt hashes survive, without native or slot conclusions', () => {
  const data = sample();
  data.trust.reference.sha256 = wrongDigest;
  data.trust.candidates[0].sha256 = wrongDigest;
  expectDecision(data, 'INVALID', { findings: [
    { side: 'candidate', slot: null, code: 'binding' },
    { side: 'reference', slot: null, code: 'binding' },
  ] });
});

test('a protected treatment identifies its own receipt, never the first or a matching digest alone', () => {
  const data = sample();
  const another = { ...data.trust.candidates[0], treatment: 'another', sha256: wrongDigest };
  data.trust.candidates.unshift(another);
  const snapshots = inputs(data);
  assert.deepEqual(verify(snapshots, 'worse').findings, []);
  assert.deepEqual(verify(snapshots, 'another').findings, [{ side: 'candidate', slot: null, code: 'binding' }]);
  data.trust.candidates = [];
  const absent = inputs(data);
  assert.deepEqual(verify(absent, 'worse').findings, [{ side: 'candidate', slot: null, code: 'binding' }]);
  absent.candidate = { error: 'missing' };
  assert.deepEqual(verify(absent, 'worse').findings, [{ side: 'candidate', slot: null, code: 'missing' }]);
});

test('unproven profile or reference treatment blocks all observations on that side', () => {
  const data = sample('deepeval');
  data.trust.reference.treatment = 'not-the-approved-treatment';
  data.trust.candidates[0].profile = 'promptfoo@0.125.1';
  expectDecision(data, 'INVALID', { findings: [
    { side: 'candidate', slot: null, code: 'provenance' },
    { side: 'reference', slot: null, code: 'provenance' },
  ] });
});

test('a byte-bound profile defect does not hide a changed slot proof', () => {
  const data = sample();
  data.trust.candidates[0].profile = 'promptfoo@0.124.0';
  data.trust.candidates[0].scorers.find(proof => proof.id === france).caseRevision = 'later';
  expectDecision(data, 'INVALID', { findings: [
    { side: 'candidate', slot: null, code: 'provenance' },
    { side: 'candidate', slot: france, code: 'revision-mismatch' },
  ] });
});

test('independent read failures survive an invalid protected plan without disclosing unreviewed ids', () => {
  const data = sample();
  data.policy.rules[0].id = foreign;
  const snapshots = inputs(seal(data));
  snapshots.reference = { error: 'limit' };
  snapshots.candidate = { error: 'missing' };
  const result = verify(snapshots, 'worse');
  assert.deepEqual(result.findings.sort((a, b) => a.side < b.side ? -1 : 1), [
    { side: 'candidate', slot: null, code: 'missing' },
    { side: 'control', slot: null, code: 'invalid' },
    { side: 'reference', slot: null, code: 'limit' },
  ]);
});

test('a missing version, missing proof or duplicate proof cannot authorize a scored trial', () => {
  for (const change of ['version', 'caseRevision', 'predicateSha256', 'scorer', 'missing', 'duplicate']) {
    const data = sample();
    const proofs = data.trust.candidates[0].scorers;
    const index = proofs.findIndex(proof => proof.id === kenya);
    if (change === 'missing') proofs.splice(index, 1);
    else if (change === 'duplicate') proofs.push({ ...proofs[index] });
    else delete proofs[index][change];
    expectDecision(data, 'INVALID', { findings: [{ side: 'candidate', slot: kenya, code: 'provenance' }] });
  }
});

test('an unknown proof never contributes an unreviewed id, and diagnostic proof is required even when absent', () => {
  const data = sample('deepeval', 'good-again');
  const diagnostic = structuredClone(data.manifest.required[0]);
  diagnostic.id = 'a'.repeat(32);
  diagnostic.caseId = diagnostic.selector.input = 'optional';
  data.manifest.diagnostic.push(diagnostic);
  seal(data);
  data.trust.candidates[0].scorers.at(-1).id = foreign;
  expectDecision(data, 'INVALID', { findings: [
    { side: 'candidate', slot: null, code: 'provenance' },
    { side: 'candidate', slot: diagnostic.id, code: 'provenance' },
  ] });
});

test('each protected coordinate can independently invalidate one side without hiding another defect', () => {
  const data = sample();
  Object.assign(data.trust.candidates[0].scorers.find(proof => proof.id === kenya), {
    scorer: 'different', caseRevision: 'revised', predicateSha256: wrongDigest,
  });
  data.trust.reference.scorers.find(proof => proof.id === france).version = 'later';
  expectDecision(data, 'INVALID', { findings: [
    { side: 'candidate', slot: kenya, code: 'definition-mismatch' },
    { side: 'candidate', slot: kenya, code: 'revision-mismatch' },
    { side: 'candidate', slot: kenya, code: 'scorer-mismatch' },
    { side: 'reference', slot: france, code: 'scorer-mismatch' },
  ] });
});

for (const field of ['manifestSha256', 'referenceSha256', 'predicateSha256', 'id']) {
  test(`the original approval becomes stale if only ${field} differs`, () => {
    const data = noncriticalFailure();
    approve(data, kenya);
    data.trust.approvals[0][field] = field === 'id' ? france : wrongDigest;
    expectDecision(data, 'INVALID', { findings: [
      { side: 'control', slot: kenya, code: 'stale-approval' },
      { side: 'reference', slot: kenya, code: 'unapproved' },
    ] });
  });
}

test('only an explicit policy exception activates an immutable review', () => {
  const data = noncriticalFailure();
  approve(data, kenya);
  data.policy.exceptions = [];
  expectDecision(seal(data), 'INVALID', { findings: [{ side: 'reference', slot: kenya, code: 'unapproved' }] });
});

test('an ineligible passing target takes precedence over a missing independent review', () => {
  const data = sample('deepeval', 'good-again');
  noncritical(data.policy.rules.find(rule => rule.id === kenya));
  data.policy.exceptions.push({ id: kenya, reviewId: 'not-reviewed' });
  expectDecision(seal(data), 'INVALID', { findings: [{ side: 'control', slot: kenya, code: 'exception' }] });
});

test('a fresh approval remains effective beside unused history, but cannot cover duplicate claims', () => {
  const data = noncriticalFailure();
  approve(data, kenya, 'fresh');
  data.trust.approvals.push({ ...data.trust.approvals[0], reviewId: 'old', predicateSha256: wrongDigest });
  expectDecision(data, 'PASS', { outstanding: [kenya] });
  data.policy.exceptions.push({ id: kenya, reviewId: 'old' });
  expectDecision(seal(data), 'INVALID', { findings: [
    { side: 'control', slot: kenya, code: 'exception' },
    { side: 'reference', slot: kenya, code: 'unapproved' },
  ] });
});

test('unknown and diagnostic claims are ineligible, not missing or stale approvals', () => {
  const data = sample();
  const diagnostic = data.manifest.required.pop();
  data.manifest.diagnostic.push(diagnostic);
  data.policy.rules = data.policy.rules.filter(rule => rule.id !== diagnostic.id);
  data.policy.exceptions.push({ id: foreign, reviewId: 'unknown' }, { id: diagnostic.id, reviewId: 'unused' });
  expectDecision(seal(data), 'INVALID', { findings: [
    { side: 'control', slot: null, code: 'exception' },
    { side: 'control', slot: diagnostic.id, code: 'exception' },
  ] });
});
