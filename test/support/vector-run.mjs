import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { readFixtureText } from './fixtures.mjs';
import { ids } from './v2.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');
const cases = new Map();
const instant = '2026-11-11T12:00:00.000Z';
const kenya = ids['KE.cap'];
const peru = ids['PE.cap'];
const statuses = { PASS: 0, REGRESSION: 1, INVALID: 2, INCOMPLETE: 3 };
const usage = 'usage: evals-baseline check <candidate-file> --treatment <name> [--json]\n       evals-baseline record <reference-file> --treatment <name>\n       evals-baseline --help\n       evals-baseline --version\n';

function losses(slot) {
  return [`candidate ${slot} excess-loss`, `candidate ${slot} hard-breach`, `candidate ${slot} new-failure`];
}

function decision(status, lines) {
  const findings = [];
  const gains = [];
  const outstanding = [];
  for (const line of lines) {
    const [side, id, code] = line.split(' ');
    if (side === 'gain') gains.push(id);
    else if (side === 'outstanding') outstanding.push(id);
    else findings.push({ side, slot: id === '-' ? null : id, code });
  }
  return { schema: 'result/2.0', status, exit: statuses[status], findings, gains, outstanding };
}

function addCheck(reader, scenario, filename, treatment, covers, status, lines, jsonOnly = false) {
  const exchange = ['candidate.json', 'reference.json'].includes(filename);
  const dir = `fixtures/${reader}${exchange ? '/exchange' : ''}`;
  const result = decision(status, lines);
  const human = [`${status} (${statuses[status]})`, ...lines, ''].join('\n');
  for (const format of jsonOnly ? ['json'] : ['json', 'human']) {
    const argv = ['check', filename, '--treatment', treatment];
    if (format === 'json') argv.push('--json');
    cases.set(`${reader}-${scenario}-${format}`, {
      reader, scenario, dir, argv, now: format === 'human' ? '2027-11-11T12:00:00.000Z' : instant,
      covers: [...covers.split(' '), format], result, code: statuses[status], writes: [],
      stdout: format === 'human' ? human : JSON.stringify(result) + '\n', stderr: '',
    });
  }
}

function addProposals(reader) {
  const read = file => readFixtureText(reader, file);
  const proposal = {
    schema: 'policy/2.0', manifestSha256: hash(read('manifest.json')), referenceSha256: hash(read('run-good.json')),
    referenceTreatment: 'good', rules: JSON.parse(read('rules.json')), exceptions: [],
  };
  const writes = [{ path: 'policy.proposed.json', content: JSON.stringify(proposal) + '\n' }];
  for (const scenario of ['record', 'existing', 'missing-rules']) {
    const refuse = scenario !== 'record';
    cases.set(`${reader}-${scenario}`, {
      reader, scenario, dir: `fixtures/${reader}`, argv: ['record', 'run-good.json', '--treatment', 'good'],
      now: instant, covers: ['control', scenario], result: null, writes: refuse ? [] : writes,
      code: refuse ? 2 : 0, stdout: refuse ? '' : 'PROPOSED\n', stderr: refuse ? 'evals-baseline: cannot create proposal\n' : '',
    });
  }
}

for (const reader of ['promptfoo', 'deepeval']) {
  const check = (...args) => addCheck(reader, ...args);
  check('good', 'run-good.json', 'good', 'pass', 'PASS', []);
  check('worse', 'run-worse.json', 'worse', 'regression', 'REGRESSION', losses(kenya));
  check('absent', 'run-absent.json', 'worse', 'missing', 'INCOMPLETE', ['candidate - missing']);
  check('extra', 'run-extra.json', 'extra', 'unexpected', 'INVALID', ['candidate - unexpected']);
  check('error-one', 'run-error-one.json', 'error-one', 'unscored', 'INCOMPLETE', [
    `candidate ${peru} unscored`, `candidate ${ids['PE.fmt']} unscored`,
  ]);
  check('hostile', 'reports/new result.json', 'worse', 'privacy literal-path', 'REGRESSION', losses(kenya));
  check('exchange', 'candidate.json', 'swap', 'regression gain', 'REGRESSION', [...losses(peru), `gain ${kenya}`]);
  check('approved', 'reference.json', 'reference', 'pass outstanding', 'PASS', [`outstanding ${kenya}`]);
  check('mixed', 'run-mixed.json', 'worse', 'precedence', 'INVALID', ['candidate - run-passed', ...losses(kenya)], true);
  check('empty', 'run-empty.json', 'worse', 'empty', 'INVALID', ['candidate - invalid'], true);
  check('reformatted', 'run-reformatted.json', 'worse', 'binding', 'INVALID', ['candidate - binding'], true);
  check('unapproved', 'candidate.json', 'swap', 'control approval', 'INVALID', [
    `control ${kenya} unverified-approval`, `reference ${kenya} unapproved`,
  ], true);
  if (reader === 'deepeval') {
    check('many', 'run-many.json', 'worse', 'annotation-limit', 'REGRESSION', [
      ...losses(kenya), ...losses(ids['FR.cap']), ...losses(ids['JP.cap']), ...losses(peru),
    ], true);
  }
  addProposals(reader);
}

const usageCases = {
  empty: [], show: ['show', 'run.json'],
  strict: ['check', 'run.json', '--treatment', 'good', '--strict'],
  baseline: ['check', 'run.json', '--treatment', 'good', '--baseline', 'x'],
  extra: ['check', 'run.json', '--treatment', 'good', 'other.json'],
  repeated: ['check', 'run.json', '--treatment', 'good', '--treatment', 'other'],
  reordered: ['check', '--treatment', 'good', 'run.json'],
  replace: ['record', 'run.json', '--treatment', 'good', '--replace'],
  json: ['check', '--json'],
  'json-value': ['check', 'run.json', '--treatment', 'good', '--json', 'false'],
};

for (const [scenario, stdout] of [['version', '2.0.0\n'], ['help', usage]]) {
  cases.set(scenario, {
    reader: null, scenario, dir: 'fixtures', argv: [`--${scenario}`], now: instant, covers: [scenario],
    result: null, code: 0, stdout, stderr: '', writes: [],
  });
}

for (const [label, argv] of Object.entries(usageCases)) {
  const scenario = `usage-${label}`;
  const result = label.startsWith('json') ? decision('INVALID', ['control - invalid']) : null;
  cases.set(scenario, {
    reader: null, scenario, dir: 'fixtures', argv, now: instant, covers: ['usage'], result, code: 2,
    stdout: result ? JSON.stringify(result) + '\n' : '', stderr: result ? '' : usage, writes: [],
  });
}

export const expectedIds = [...cases.keys()];

function editedCandidate(reader, scenario, original) {
  if (scenario === 'empty') return '';
  const run = JSON.parse(original);
  if (scenario === 'hostile') {
    const payload = 'private%0A::set-output name=x::value\r\n::error::forged\u001b[2J\u202e';
    if (reader === 'promptfoo') run.results.results[0].response.output = payload;
    else run.testCases[0].actualOutput = payload;
  } else if (scenario === 'mixed') {
    if (reader === 'promptfoo') run.results.stats.successes = 2;
    else run.testPassed = 2;
  } else if (scenario === 'many') {
    for (const test of run.testCases) {
      test.actualOutput = 'Wrong';
      test.success = false;
      const metric = test.metricsData.find(m => m.name === 'Accuracy');
      metric.score = 0;
      metric.success = false;
    }
    const totals = run.metricsScores.find(m => m.metric === 'Accuracy');
    totals.scores.fill(0);
    totals.passes = run.testPassed = 0;
    totals.fails = run.testFailed = run.testCases.length;
  }
  return JSON.stringify(run);
}

function expectedFiles({ reader, scenario, dir, argv }) {
  if (reader === null) return {};
  const read = name => readFixtureText(dir.slice('fixtures/'.length), name);
  const controls = ['manifest.json', 'policy.json', 'evals-trust.json'];
  const selected = Object.fromEntries(controls.map(name => [name, read(name)]));
  const trust = JSON.parse(selected['evals-trust.json']);
  selected[trust.referenceFile] = read(trust.referenceFile);
  const file = argv[1];
  if (argv[0] === 'record') {
    selected['rules.json'] = scenario === 'missing-rules' ? null : read('rules.json');
    selected['policy.proposed.json'] = scenario === 'existing' ? '{"previous":"keep"}\n' : null;
  } else if (scenario === 'absent') {
    selected[file] = null;
  } else if (scenario === 'reformatted') {
    selected[file] = read('run-worse.json') + '\n';
  } else if (scenario === 'unapproved') {
    selected[file] = read(file);
    selected['evals-trust.json'] = JSON.stringify({ ...trust, approvals: [] });
  } else if (['hostile', 'mixed', 'empty', 'many'].includes(scenario)) {
    selected[file] = editedCandidate(reader, scenario, read('run-worse.json'));
    trust.candidates.find(receipt => receipt.treatment === 'worse').sha256 = hash(selected[file]);
    selected['evals-trust.json'] = JSON.stringify(trust);
    if (scenario === 'hostile') for (const name of controls) selected[`reports/${name}`] = '{}';
  } else {
    selected[file] = read(file);
  }
  return selected;
}

export function vectorProblems(vector, pool) {
  const expected = cases.get(vector.id);
  if (!expected) return ['id'];
  const problems = Object.keys(expected).filter(field => !isDeepStrictEqual(vector[field], expected[field]));
  const files = Object.fromEntries(Object.entries(vector.files).map(([name, key]) => [name, key === null ? null : pool[key]]));
  if (!isDeepStrictEqual(files, expectedFiles(expected))) problems.push('files');
  return problems;
}
