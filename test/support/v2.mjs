import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { readFixtureText } from './fixtures.mjs';

const capitals = [
  ['KE', 'Kenya', 'Nairobi'],
  ['FR', 'France', 'Paris'],
  ['JP', 'Japan', 'Tokyo'],
  ['PE', 'Peru', 'Lima'],
];
const assertions = ['cap', 'fmt'];
const keys = capitals.flatMap(([code]) => assertions.map(name => `${code}.${name}`));
export const ids = Object.freeze(Object.fromEntries(keys.map((key, i) => [key, (i + 1).toString(16).padStart(32, '0')])));

const profiles = { promptfoo: 'promptfoo@0.125.1', deepeval: 'deepeval@4.3.3' };

function hash(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function digest(value) {
  return hash(JSON.stringify(value));
}

function reviewedAssertion(assertionId, capital) {
  if (assertionId === 'cap') return { type: 'contains', value: capital, metric: 'accuracy' };
  if (assertionId === 'initial') return { type: 'regex', value: '^[A-Z]', metric: 'accuracy', weight: 3 };
  return { type: 'regex', value: '^[A-Z][a-z]+$', metric: 'format' };
}

function nativeSelector(reader, country, capital, assertion) {
  if (reader === 'promptfoo') {
    return { provider: { id: 'file://agent.mjs', label: 'agent' }, vars: { country }, assertion };
  }
  return {
    input: country,
    expectedOutput: capital,
    metric: { name: assertion.metric === 'accuracy' ? 'Accuracy' : 'Format', threshold: 0.5, strictMode: false },
  };
}

function capitalSlot(reader, [caseId, country, capital], assertionId, id = ids[`${caseId}.${assertionId}`]) {
  const scorer = { cap: 'capital', fmt: 'format', initial: 'initial' }[assertionId];
  const version = '1';
  const assertion = reviewedAssertion(assertionId, capital);
  const selector = nativeSelector(reader, country, capital, assertion);
  const predicate = selector.metric ? { assertion, metric: selector.metric } : assertion;
  return {
    id,
    caseId,
    caseRevision: '1',
    subject: 'agent',
    metric: selector.assertion?.metric ?? selector.metric.name,
    assertionId,
    predicateSha256: digest({ scorer, version, predicate }),
    trial: 't1',
    scorer,
    version,
    selector,
  };
}

function hardRule({ id }) {
  return {
    id,
    class: 'hard',
    predicate: 'boolean',
    unit: 'bit',
    range: [0, 1],
    direction: 'higher',
    bound: { min: 1 },
    allowedLoss: 0,
  };
}

export function capitalPlan(reader, weighted = false) {
  const required = capitals.flatMap(entry => assertions.map(name => capitalSlot(reader, entry, name)));
  if (weighted) {
    for (const [i, entry] of capitals.entries()) {
      required.push(capitalSlot(reader, entry, 'initial', (i + 9).toString(16).padStart(32, '0')));
    }
  }
  const manifest = { schema: 'manifest/2.0', suite: 'capitals', revision: '1', profile: profiles[reader], required, diagnostic: [] };
  return { manifest, rules: required.map(hardRule) };
}

export function collectionScorers(manifest) {
  return [...manifest.required, ...manifest.diagnostic].map(({ id, scorer, version, caseRevision, predicateSha256 }) => (
    { id, scorer, version, caseRevision, predicateSha256 }
  ));
}

export function seal(data) {
  const { manifest, policy, trust, reference, candidate } = data;
  policy.manifestSha256 = digest(manifest);
  policy.referenceSha256 = digest(reference);
  trust.manifestSha256 = policy.manifestSha256;
  trust.policySha256 = digest(policy);
  trust.reference.sha256 = policy.referenceSha256;
  trust.reference.scorers = collectionScorers(manifest);
  trust.candidates[0].sha256 = digest(candidate);
  trust.candidates[0].scorers = collectionScorers(manifest);
  return data;
}

export function sample(reader = 'promptfoo', candidate = 'worse', reference = 'good') {
  const { manifest, rules } = capitalPlan(reader);
  const { profile } = manifest;
  const policy = {
    schema: 'policy/2.0',
    referenceTreatment: reference,
    rules,
    exceptions: [],
  };
  const trust = {
    schema: 'trust/2.0',
    referenceFile: `run-${reference}.json`,
    reference: { treatment: reference, profile, errors: [] },
    candidates: [{ treatment: candidate, profile, errors: [] }],
    approvals: [],
  };
  return seal({
    manifest,
    policy,
    trust,
    reference: JSON.parse(readFixtureText(reader, trust.referenceFile)),
    candidate: JSON.parse(readFixtureText(reader, `run-${candidate}.json`)),
  });
}

export function inputs(data) {
  return Object.fromEntries(Object.entries(data).map(([name, value]) => {
    const bytes = JSON.stringify(value);
    return [name, { value: JSON.parse(bytes), sha256: hash(bytes) }];
  }));
}

export function workspace({ manifest, policy, trust, reference, candidate }) {
  const cwd = mkdtempSync(join(tmpdir(), 'evals-v2-'));
  for (const [file, value] of [
    ['manifest.json', manifest],
    ['policy.json', policy],
    ['evals-trust.json', trust],
    [basename(trust.referenceFile), reference],
    ['candidate.json', candidate],
  ]) {
    writeFileSync(join(cwd, file), JSON.stringify(value));
  }
  return cwd;
}
