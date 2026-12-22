import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, constants, copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const { GITHUB_JOB: job, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: stepSummary } = process.env;
const id = index => index.toString(16).padStart(32, '0');
const finding = (slot, code) => ({ side: 'candidate', slot, code });
const pass = { schema: 'result/2.0', status: 'PASS', exit: 0, findings: [], gains: [], outstanding: [] };
const compact = changes => JSON.stringify({ ...pass, ...changes });
const decisions = {
  regression: {
    treatment: 'worse', status: 'REGRESSION', exit: 1,
    findings: ['excess-loss', 'hard-breach', 'new-failure'].map(code => finding(id(1), code)),
  },
  invalid: { treatment: 'extra', status: 'INVALID', exit: 2, findings: [finding(null, 'unexpected')] },
  incomplete: {
    treatment: 'drop-one', status: 'INCOMPLETE', exit: 3,
    findings: [finding(id(1), 'missing'), finding(id(2), 'missing')],
  },
};

function largeFailure() {
  const findings = [];
  for (const side of ['candidate', 'reference']) {
    for (let i = 1; i <= 484; i++) {
      for (const code of ['definition-mismatch', 'revision-mismatch', 'scorer-mismatch']) {
        findings.push({ side, slot: id(i), code });
      }
    }
    if (side === 'candidate') {
      for (let i = 485; i <= 491; i++) findings.push(finding(id(i), i <= 487 ? 'invalid-score' : 'invalid-verdict'));
      findings.push(finding(id(492), 'duplicate'));
    }
  }
  const result = compact({ status: 'INVALID', exit: 2, findings });
  assert.equal(Buffer.byteLength(result), 262144);
  return { status: 'INVALID', 'exit-code': '2', result };
}

const faults = {
  missing_status: () => ({ status: undefined }),
  missing_exit: () => ({ 'exit-code': undefined }),
  missing_result: () => ({ result: undefined }),
  lowercase: () => ({ status: 'pass' }),
  padded: () => ({ 'exit-code': '00' }),
  malformed: () => ({ result: '{' }),
  wrong_schema: () => ({ result: compact({ schema: 'result/1.0' }) }),
  conflicting_status: () => ({ result: compact({ status: 'REGRESSION' }) }),
  conflicting_exit: () => ({ result: compact({ exit: 1 }) }),
  blocker: () => ({ result: compact({ findings: [finding(id(1), 'hard-breach')] }) }),
  missing_key: () => ({ result: compact({ outstanding: undefined }) }),
  duplicate_key: () => ({ result: `{"schema":"result/2.0",${compact().slice(1)}` }),
  extra_key: () => ({ result: compact({ extra: true }) }),
  wrong_type: () => ({ result: compact({ exit: '0' }) }),
  noncanonical: () => ({ result: compact().replace('{', '{ ') }),
  unsorted: () => ({ result: compact({ gains: [id(2), id(1)] }) }),
  duplicate_id: () => ({ result: compact({ outstanding: [id(1), id(1)] }) }),
  uppercase: () => ({ result: compact({ gains: [id(10).toUpperCase()] }) }),
  nonhex: () => ({ result: compact({ outstanding: ['g'.repeat(32)] }) }),
  short_id: () => ({ result: compact({ gains: [id(1).slice(1)] }) }),
  excess_ids: () => ({ result: compact({ gains: Array.from({ length: 512 }, (_, i) => id(i)), outstanding: [id(512)] }) }),
  masked_pass: () => ({}),
  large: largeFailure,
};
const scenarios = [
  'compare', ...Object.keys(decisions), 'masked', 'skipped', 'missing',
  'verify_missing', 'verify_skipped', 'verify_failed', 'late_failure', ...Object.keys(faults),
];
const decision = decisions[job === 'masked' ? 'regression' : job];

function prepare() {
  assert.ok(scenarios.includes(job) || ['cancel_compare', 'cancel_verify'].includes(job), job);
  const source = name => new URL(`../fixtures/deepeval/${name}`, import.meta.url);
  const trust = JSON.parse(readFileSync(source('evals-trust.json'), 'utf8'));
  const treatment = decision?.treatment ?? 'good-again';
  const receipts = trust.candidates.filter(entry => entry.treatment === treatment);
  assert.equal(receipts.length, 1);
  trust.candidates = [{ ...receipts[0], treatment: 'prompt-b' }];
  for (const name of ['manifest.json', 'policy.json', 'run-good.json']) {
    copyFileSync(source(name), name, constants.COPYFILE_EXCL);
  }
  writeFileSync('evals-trust.json', JSON.stringify(trust), { flag: 'wx' });
  copyFileSync(source(`run-${treatment}.json`), 'candidate.json', constants.COPYFILE_EXCL);
  if (job === 'large') appendFileSync(output, `expected=${largeFailure().result}\n`);
  console.log(`${job}: run-${treatment}.json pinned to ${receipts[0].sha256} as prompt-b`);
}

function transport({ status, exit, findings }) {
  return { status, 'exit-code': String(exit), result: compact({ status, exit, findings }) };
}

function inject() {
  const original = JSON.parse(process.env.ORIGINAL);
  assert.deepEqual(original, transport(pass), `${job}: expected a real PASS before injection`);
  const changed = { ...original, ...faults[job]() };
  if (job !== 'masked_pass') assert.notDeepEqual(changed, original);
  for (const [key, value] of Object.entries(changed)) {
    if (value !== undefined) appendFileSync(output, `${key}=${value}\n`);
  }
  console.log(`Injected ${job}; result bytes: ${Buffer.byteLength(changed.result ?? '')}`);
  if (job === 'masked_pass') process.exitCode = 1;
  if (job === 'large') process.exitCode = 2;
}

function validate() {
  const child = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', process.argv[3]], {
    stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8',
  });
  if (child.error) throw child.error;
  process.stderr.write(child.stderr);
  if (child.status === 1 && child.stderr === 'No verified PASS\n') appendFileSync(output, 'denied=1\n');
  process.exitCode = child.status ?? 1;
}

const verified = name => name === 'compare' || name === 'late_failure';

function observe() {
  assert.ok(scenarios.includes(job), job);
  const { OUTCOME, CONCLUSION, STATUS, CODE, RESULT, VALIDATION, VERIFIED, DENIED, LARGE_INTACT } = process.env;
  const absent = job === 'missing' || job === 'skipped';
  const failed = decision || job === 'masked_pass' || job === 'large';
  const outcome = absent ? (job === 'missing' ? '' : 'skipped') : failed ? 'failure' : 'success';
  const conclusion = job === 'masked' || job === 'masked_pass' ? 'success' : outcome;
  const expected = job === 'large' ? { status: 'INVALID', 'exit-code': '2' }
    : absent ? {} : { ...transport(decision ?? pass), ...faults[job]?.() };
  assert.equal(OUTCOME, outcome, `${job}: outcome`);
  assert.equal(CONCLUSION, conclusion, `${job}: conclusion`);
  assert.equal(STATUS, expected.status ?? '', `${job}: status`);
  assert.equal(CODE, expected['exit-code'] ?? '', `${job}: exit`);
  if (job === 'large') assert.equal(LARGE_INTACT, 'true', 'large: LARGE_INTACT');
  assert.equal(RESULT, expected.result ?? '', `${job}: result`);
  const validation = { verify_missing: '', verify_skipped: 'skipped' }[job] ?? (verified(job) ? 'success' : 'failure');
  assert.equal(VALIDATION, validation, `${job}: validation`);
  assert.equal(VERIFIED, verified(job) ? '1' : '', `${job}: verified`);
  const deliberateDenial = validation === 'failure' && job !== 'verify_failed';
  assert.equal(DENIED, deliberateDenial ? '1' : '', `${job}: DENIED`);
  console.log(JSON.stringify({ job, OUTCOME, CONCLUSION, STATUS, CODE, VALIDATION, VERIFIED, DENIED, LARGE_INTACT }));
  appendFileSync(output, `observed=${job}\n`);
}

const designedPasses = ['compare', 'verify_missing', 'verify_skipped'];
const marker = name => name === 'compare' ? 'after-check' : `after-${name}`;
const listOf = names => names.length === 0 ? 'none' : names.join(', ');

const scenarioLine = (name, jobs) =>
  `${name}: job=${jobs[name].result}, verified=${jobs[name].outputs.verified || 'absent'}, downstream=${jobs[marker(name)].result}`;

function jobSetDeviations(jobs) {
  const expected = scenarios.flatMap(name => [name, marker(name)]);
  const missing = expected.filter(name => !(name in jobs));
  const unexpected = Object.keys(jobs).filter(name => !expected.includes(name));
  if (missing.length + unexpected.length === 0) return [];
  return [`jobs: set: missing ${listOf(missing)}; unexpected ${listOf(unexpected)}`];
}

function scenarioDeviations(name, jobs) {
  const { result, outputs } = jobs[name];
  return [
    ['job', designedPasses.includes(name) ? 'success' : 'failure', result],
    ['observation', name, outputs.observed],
    ['job output', verified(name) ? '1' : 'absent', outputs.verified || 'absent'],
    ['downstream', name === 'compare' ? 'success' : 'skipped', jobs[marker(name)].result],
  ]
    .filter(([, expected, actual]) => actual !== expected)
    .map(([field, expected, actual]) => `${name}: ${field}: expected ${expected}, got ${actual ?? 'absent'}`);
}

function headline(jobs) {
  const countOf = (names, result) => names.filter(name => jobs[name].result === result).length;
  const markers = scenarios.map(marker);
  return `${scenarios.length} of ${scenarios.length} scenarios behaved as designed; `
    + `scenario jobs: ${countOf(scenarios, 'failure')} failed as designed, ${countOf(scenarios, 'success')} passed; `
    + `downstream jobs: ${countOf(markers, 'success')} ran, ${countOf(markers, 'skipped')} skipped`;
}

function passOutcome(jobs) {
  const text = headline(jobs);
  return {
    verdict: `VERDICT PASS: ${text}`,
    summary: `## Protected consumer audit: PASS\n\n${text}.\n\nThis run is red by design: the audit job is its verdict.\n`,
  };
}

function failOutcome(deviations) {
  return {
    verdict: `VERDICT FAIL: deviations from the design: ${deviations.length}; first: ${deviations[0]}`,
    summary: `## Protected consumer audit: FAIL\n\nDeviations from the design: ${deviations.length}.\n\n${deviations.map(line => `- ${line}`).join('\n')}\n`,
  };
}

function audit() {
  const jobs = JSON.parse(process.env.JOBS);
  const wrongSet = jobSetDeviations(jobs);
  if (wrongSet.length === 0) for (const name of scenarios) console.log(scenarioLine(name, jobs));
  const deviations = wrongSet.length > 0 ? wrongSet : scenarios.flatMap(name => scenarioDeviations(name, jobs));
  for (const line of deviations) console.log(`deviation: ${line}`);
  const { verdict, summary } = deviations.length === 0 ? passOutcome(jobs) : failOutcome(deviations);
  console.log(verdict);
  if (stepSummary) appendFileSync(stepSummary, summary);
  process.exitCode = deviations.length === 0 ? 0 : 1;
}

const commands = { prepare, inject, validate, observe, audit };
commands[process.argv[2]]();
