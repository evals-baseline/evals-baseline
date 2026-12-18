import { createHash } from 'node:crypto';
import { readFixtureText } from '../../test/support/fixtures.mjs';
import { capitalPlan, collectionScorers, ids } from '../../test/support/v2.mjs';

const native = {
  promptfoo: {
    good: '24e82ad295d5ca7c8190c66c0b24cc69cb45f1b85e9c04d14536153c5934608d',
    'good-again': '1e0cdcf4a96af97930efb211aa240e8f93c5c743ca3b3047558059c492398cd9',
    worse: 'ede6bb25a3729dee44353736f2ed403f4ad9e0aa9cee93c76d579dde22d837b5',
    'error-one': '7ad23fd56d32a7a4ee41c837602b38f8936d797a74ab1ad6a8feddee4b6d30e9',
    nometric: '9202f79c9a031916ee38e0e1e89c0232abb9101fd43ce676a465298a8b052426',
    '3tests': 'dd0c269e04201280eace1b80ce3cffbbde091f895661185a2316cc4773d9b6cf',
    swapped: 'a1e988a1f62188b93e487190ee11bc3d0468e045f2be44471d49750d2add8cf9',
    extra: '7e3a498c92ad2cc1cdc60251f4df25af26a43f4d213e4b5ad7d6991e8ebef77a',
  },
  deepeval: {
    good: '2230ce777fcd6abc26fef6d9f6967f7786d511ffdf7d0f288edec9401212eeab',
    'good-again': '020508b26772bb29f6915f4b02de4cd45116cdfead6ffc8b2f7f1bc01ac15a24',
    worse: 'f20553af175033d79b949a119033a42ec8b1203dc09dd69832fd2d6954435ea3',
    'error-one': '848c744ea6d5ea740c3393447741bd7ec81ce4032fea32873c5f0d0567e73ae9',
    nometric: '6e527c2ec4e6508a9490b3e59ef269466d2d18aa53547117b493232767670853',
    'drop-one': '417fe3476fc88680cca251e1f285413ffe0728d27e577dfde7c1a54a98b192b9',
    swap: '76fa633772df2d710f24ec3db2cac4a02045c6d172b78ea76b0de66edc4f2a32',
    extra: 'f13fb67f84f54abf8591065afca4125e68251122ee617a97ee3bacd7322f5db0',
  },
};
const weightedSha256 = '4e09cca2379db044af9688993c2884cf1ce91fe2ade187393ddc0170c4436aea';

function hash(text) {
  return createHash('sha256').update(text).digest('hex');
}

function serialize(document) {
  return `${JSON.stringify(document, null, 2)}\n`;
}

function frozen(reader, treatment, expected) {
  const file = `run-${treatment}.json`;
  const source = readFixtureText(reader, file);
  if (hash(source) !== expected) throw new Error(`Changed native source: ${reader}/${file}`);
  return source;
}

function changeWeightedAnswer(run, country, answer, pass) {
  const row = run.results.results.find(item => item.testCase.vars.country === country);
  const grade = row.gradingResult;
  const accuracy = grade.componentResults.find(item => item.assertion.type === 'contains');
  const error = `Expected output to contain "${accuracy.assertion.value}"`;
  row.response.output = answer;
  row.success = pass;
  row.failureReason = pass ? 0 : 1;
  if (pass) delete row.error;
  else row.error = error;
  row.score = grade.score = pass ? 1 : 4 / 5;
  row.namedScores.accuracy = grade.namedScores.accuracy = pass ? 1 : 3 / 4;
  grade.pass = pass;
  grade.reason = pass ? 'All assertions passed' : error;
  Object.assign(accuracy, { pass, score: Number(pass), reason: pass ? 'Assertion passed' : error });
}

function changeDeepEvalAnswer(run, country, answer, pass) {
  const row = run.testCases.find(item => item.input === country);
  row.actualOutput = answer;
  row.success = pass;
  const accuracy = row.metricsData.find(item => item.name === 'Accuracy');
  Object.assign(accuracy, { success: pass, score: Number(pass) });
}

function editedExchange(reader, source) {
  const run = JSON.parse(source);
  const change = reader === 'promptfoo' ? changeWeightedAnswer : changeDeepEvalAnswer;
  change(run, 'Kenya', 'Nairobi', true);
  change(run, 'Peru', 'Quito', false);
  if (reader === 'promptfoo') {
    run.config.providers[0].config.answers = { Peru: 'Quito' };
  } else {
    const accuracy = run.metricsScores.find(item => item.metric === 'Accuracy');
    accuracy.scores = run.testCases.map(row => row.metricsData.find(item => item.name === 'Accuracy').score);
  }
  return serialize(run);
}

function controls(files, directory, plan, referenceFile, referenceTreatment, digests, exceptions = []) {
  const { manifest, rules } = plan;
  const manifestText = serialize(manifest);
  const manifestSha256 = hash(manifestText);
  const referenceSha256 = digests[referenceTreatment];
  const policy = { schema: 'policy/2.0', manifestSha256, referenceSha256, referenceTreatment, rules, exceptions };
  const policyText = serialize(policy);
  const scorers = collectionScorers(manifest);
  const receipt = treatment => ({ sha256: digests[treatment], treatment, profile: manifest.profile, scorers, errors: [] });
  const trust = {
    schema: 'trust/2.0',
    manifestSha256,
    policySha256: hash(policyText),
    referenceFile,
    reference: receipt(referenceTreatment),
    candidates: Object.keys(digests).map(receipt),
    approvals: exceptions.map(({ id, reviewId }) => ({
      reviewId,
      manifestSha256,
      referenceSha256,
      id,
      predicateSha256: manifest.required.find(slot => slot.id === id).predicateSha256,
    })),
  };
  files.set(`${directory}/manifest.json`, manifestText);
  files.set(`${directory}/rules.json`, serialize(rules));
  files.set(`${directory}/policy.json`, policyText);
  files.set(`${directory}/evals-trust.json`, serialize(trust));
}

function exchange(files, reader, reference) {
  const directory = `${reader}/exchange`;
  const candidate = editedExchange(reader, reference);
  files.set(`${directory}/reference.json`, reference);
  files.set(`${directory}/candidate.json`, candidate);
  const plan = capitalPlan(reader, reader === 'promptfoo');
  const id = ids['KE.cap'];
  const rule = plan.rules.find(item => item.id === id);
  rule.class = 'noncritical';
  rule.bound.min = 0;
  const digests = { reference: hash(reference), swap: hash(candidate) };
  controls(files, directory, plan, 'reference.json', 'reference', digests, [{ id, reviewId: `${reader}-kenya-review-1` }]);
}

export function deriveControls() {
  const files = new Map();
  for (const [reader, digests] of Object.entries(native)) {
    for (const [treatment, expected] of Object.entries(digests)) {
      const source = frozen(reader, treatment, expected);
      if (reader === 'deepeval' && treatment === 'worse') exchange(files, reader, source);
    }
    controls(files, reader, capitalPlan(reader), 'run-good.json', 'good', digests);
  }
  exchange(files, 'promptfoo', frozen('promptfoo', 'weighted', weightedSha256));
  return files;
}
