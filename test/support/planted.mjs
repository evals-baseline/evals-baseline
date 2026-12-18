import { filesFor, readFixtureText } from './fixtures.mjs';
import {
  approve, claim, corruptCount, corruptTwoTotals, digest, dropFrance, kenyaGrade, noncritical,
  numeric, repeatJapan, restrictToCapitals, reverseRows,
} from './planted-edits.mjs';
import {
  delimitedTuple, driftRevision, duplicateId, duplicateSelector, duplicateTuple, proofFor, structuralIdentity,
} from './planted-identity.mjs';
import { sample, seal } from './v2.mjs';

const pairedOmission = { reference: 'nometric', candidate: 'nometric' };
const reviewed = { reference: 'worse', candidate: 'worse', plan: claim, proof: approve };
const loss = { candidate: 'worse' };
const staleDigest = '0'.repeat(64);

const recipes = {
  pass: {},
  reversed: { run: reverseRows },
  loss,
  'noncritical-loss': { ...loss, plan: noncritical },
  unscored: { candidate: 'error-one' },
  gap: { candidate: { promptfoo: '3tests', deepeval: 'drop-one' } },
  replaced: { candidate: { promptfoo: 'swapped', deepeval: 'swap' } },
  extra: { candidate: 'extra' },
  partial: { candidate: 'nometric' },
  'paired-omission': pairedOmission,
  'authorized-four': { ...pairedOmission, plan: restrictToCapitals },
  'missing-manifest': { ...pairedOmission, omit: 'manifest.json' },
  absent: { omit: 'candidate.json' },
  'both-absent': { omit: 'candidate.json', edit(files) { delete files['run-good.json']; } },
  empty: { bytes: () => '' },
  truncated: { bytes: text => text.slice(0, 12) },
  'invalid-utf8': { bytes: text => Buffer.concat([
    Buffer.from('{"ignored":"'), Buffer.from([0xc0, 0xaf]), Buffer.from(`",${text.slice(1)}`),
  ]) },
  'utf8-bom': { bytes: text => `\ufeff${text}` },
  'malformed-pair': { bytes: () => '{', edit(files) { files['manifest.json'] = '{"a":0,"a":1}'; } },
  'decoded-duplicate': { bytes: text => `{"ignored":{"x":0,"\\u0078":1},${text.slice(1)}` },
  'too-deep': { bytes: text => `{"ignored":${'['.repeat(32)}0${']'.repeat(32)},${text.slice(1)}` },
  'extreme-exponent': { bytes: text => `{"ignored":1e65,${text.slice(1)}` },
  'aggregate-only': { run(run) {
    if (run.testCases) delete run.testCases;
    else delete run.results.results;
  } },
  'wrong-version-or-conversation': { run(run) {
    if (run.testCases) run.conversationalTestCases = [{}];
    else run.metadata.promptfooVersion = '0.126.0';
  } },
  'both-shapes': { run(run) {
    if (run.testCases) run.results = { version: 3 };
    else Object.assign(run, { testCases: [], metricsScores: [] });
  } },
  'bad-count': { run: corruptCount },
  'bad-count-and-loss': { ...loss, run: corruptCount },
  'two-totals-and-loss': { ...loss, run: corruptTwoTotals },
  'missing-and-loss': { ...loss, run: dropFrance },
  'duplicate-and-loss': { ...loss, run: repeatJapan },
  'duplicate-loss-and-totals': { ...loss, run(run) { repeatJapan(run); corruptTwoTotals(run); } },
  'invalid-score': { run(run) { kenyaGrade(run).score = '1'; } },
  'exact-tie': { project: data => numeric(data, 0.9000005) },
  'below-tie': { project: data => numeric(data, 0.900000499999) },
  'duplicate-id': { plan: duplicateId },
  'duplicate-selector': { plan: duplicateSelector },
  'duplicate-tuple': { plan: duplicateTuple },
  'delimiter-pair': { plan: delimitedTuple },
  'structural-match': { project: data => structuralIdentity(data, false) },
  'structural-change': { project: data => structuralIdentity(data, true) },
  'missing-proof': { proof(data) { delete proofFor(data).version; } },
  'duplicate-proof': { proof(data) { data.trust.candidates[0].scorers.push(proofFor(data)); } },
  'profile-drift': { proof(data) { data.trust.candidates[0].profile = 'other'; } },
  'two-proof-defects': { proof(data) { Object.assign(proofFor(data), { version: '2', predicateSha256: staleDigest }); } },
  'changed-scorer': { proof(data) { proofFor(data).version = '2'; } },
  'changed-predicate': { proof(data) { proofFor(data).predicateSha256 = staleDigest; } },
  'changed-revision': { proof: driftRevision },
  'proof-and-loss': { ...loss, proof(data) { proofFor(data, 'PE.cap').scorer = 'different'; } },
  'unknown-treatment': { proof(data) { data.trust.candidates[0].treatment = 'unselected'; } },
  'duplicate-treatment': { proof(data) { data.trust.candidates.push(data.trust.candidates[0]); } },
  'candidate-whitespace': { edit(files) { files['candidate.json'] += '\n'; } },
  'policy-whitespace': { edit(files) { files['policy.json'] += '\n'; } },
  'invalid-policy': { plan(data) { delete data.policy.rules[0].allowedLoss; } },
  'invalid-and-absent': { omit: 'candidate.json', edit(files) { files['policy.json'] = '{'; } },
  'hard-reference': { ...loss, reference: 'worse' },
  'incomplete-reference': { ...loss, reference: 'error-one' },
  'reference-and-duplicates': { ...loss, reference: 'error-one', run: repeatJapan },
  'unapproved': { ...loss, reference: 'worse', plan: noncritical },
  outstanding: reviewed,
  gain: { ...reviewed, candidate: 'good-again' },
  unverified: { ...loss, reference: 'worse', plan: claim },
  stale: { ...reviewed, proof(data) { approve(data); data.trust.approvals[0].referenceSha256 = staleDigest; } },
};

export const recipeNames = Object.keys(recipes);

export function plant(reader, name) {
  const recipe = recipes[name];
  const reference = recipe.reference ?? 'good';
  const candidate = recipe.candidate?.[reader] ?? recipe.candidate ?? 'good-again';
  const data = sample(reader, candidate, reference);
  const { trust, policy } = data;
  const source = `run-${candidate}.json`;
  const originalReference = readFixtureText(reader, trust.referenceFile);
  const originalCandidate = readFixtureText(reader, source);
  const parents = {
    reference: { file: trust.referenceFile, sha256: digest(originalReference) },
    candidate: { file: source, sha256: digest(originalCandidate) },
  };
  trust.candidates[0].treatment = name;
  recipe.plan?.(data);
  recipe.project?.(data);
  recipe.run?.(data.candidate);
  if (recipe.plan || recipe.project) seal(data);
  const before = recipe.project ? JSON.stringify(data.reference) : originalReference;
  const after = recipe.run || recipe.project ? JSON.stringify(data.candidate) : recipe.bytes?.(originalCandidate) ?? originalCandidate;
  trust.reference.sha256 = policy.referenceSha256 = digest(before);
  trust.policySha256 = digest(JSON.stringify(policy));
  trust.candidates[0].sha256 = digest(after);
  recipe.proof?.(data);
  const files = filesFor(data, after, before);
  if (recipe.omit) delete files[recipe.omit];
  recipe.edit?.(files);
  return { files, parents };
}

function evidenceFor(name, { files, parents }) {
  const inputs = {};
  for (const [path, bytes] of Object.entries(files)) {
    const sha256 = digest(bytes);
    const source = path === 'candidate.json' ? parents.candidate : path === parents.reference.file ? parents.reference : null;
    inputs[path] = { sha256, evidence: source?.sha256 === sha256 ? 'native' : 'controlled' };
  }
  return { name, parents, inputs };
}

export function plantedIndexText(reader) {
  const cases = recipeNames.map(name => evidenceFor(name, plant(reader, name)));
  return `${JSON.stringify({
    reader,
    scope: 'Controlled test collections. Native means byte-identical to the named export, not proof of collection or approval.',
    derivations: 'test/support/planted.mjs',
    cases,
  }, null, 2)}\n`;
}
