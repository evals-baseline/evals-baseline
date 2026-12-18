import { createHash } from 'node:crypto';
import { readFixtureText } from './fixtures.mjs';

export const sha256 = text => createHash('sha256').update(text).digest('hex');

export function filePool() {
  const entries = new Map();
  const keys = new Map();
  function store(key, text) {
    if (keys.has(text)) return keys.get(text);
    if (entries.has(key)) throw new Error(`Different inputs share ${key}`);
    entries.set(key, text);
    keys.set(text, key);
    return key;
  }
  function native(reader, name) {
    const key = `fixtures/${reader}/${name}`;
    return entries.has(key) ? key : store(key, readFixtureText(reader, name));
  }
  return {
    store, native, text: key => entries.get(key),
    files: () => Object.fromEntries([...entries.keys()].sort().map(key => [key, entries.get(key)])),
  };
}

export function replayInputs(pool, reader) {
  const load = (dir, names) => Object.fromEntries(names.map(name => [name, pool.native(dir, name)]));
  const controls = ['manifest.json', 'policy.json', 'evals-trust.json'];
  const files = load(reader, [...controls, 'run-good.json']);
  const exchange = load(`${reader}/exchange`, [...controls, 'reference.json']);
  const swapped = { ...exchange, ...load(`${reader}/exchange`, ['candidate.json']) };
  const trust = input => JSON.parse(pool.text(input['evals-trust.json']));
  const derived = (name, text) => pool.store(`derived/${reader}/${name}`, text);
  const anchor = trust(swapped);
  anchor.approvals = [];
  const unapproved = { ...swapped, 'evals-trust.json': derived('unapproved.json', JSON.stringify(anchor)) };
  const worse = pool.text(pool.native(reader, 'run-worse.json'));

  function bound(scenario, candidate, text) {
    const receipt = trust(files);
    receipt.candidates.find(record => record.treatment === 'worse').sha256 = sha256(text);
    return {
      ...files,
      [candidate]: derived(`${scenario}.json`, text),
      'evals-trust.json': derived(`${scenario}-trust.json`, JSON.stringify(receipt)),
    };
  }

  const hostile = JSON.parse(worse);
  const mixed = JSON.parse(worse);
  const message = 'private%0A::set-output name=x::value\r\n::error::forged\u001b[2J\u202e';
  if (reader === 'promptfoo') {
    hostile.results.results[0].response.output = message;
    mixed.results.stats.successes = 2;
  } else {
    hostile.testCases[0].actualOutput = message;
    mixed.testPassed = 2;
  }
  const path = 'reports/new result.json';
  const hostileFiles = bound('hostile', path, JSON.stringify(hostile));
  for (const name of controls) hostileFiles[`reports/${name}`] = derived('decoy.json', '{}');
  const checks = {
    good: files,
    worse: { ...files, ...load(reader, ['run-worse.json']) },
    absent: { ...files, 'run-absent.json': null },
    extra: { ...files, ...load(reader, ['run-extra.json']) },
    'error-one': { ...files, ...load(reader, ['run-error-one.json']) },
    hostile: hostileFiles,
    exchange: swapped,
    approved: exchange,
    mixed: bound('mixed', 'run-mixed.json', JSON.stringify(mixed)),
    empty: bound('empty', 'run-empty.json', ''),
    reformatted: { ...files, 'run-reformatted.json': derived('reformatted.json', `${worse}\n`) },
    unapproved,
  };
  if (reader === 'deepeval') checks.many = bound('many', 'run-many.json', manyLosses(worse));
  const record = { ...files, ...load(reader, ['rules.json']), 'policy.proposed.json': null };
  return {
    checks, record,
    existing: { ...record, 'policy.proposed.json': derived('existing.json', '{"previous":"keep"}\n') },
    missingRules: { ...record, 'rules.json': null },
  };
}

function manyLosses(worse) {
  const run = JSON.parse(worse);
  for (const row of run.testCases) {
    row.actualOutput = 'Wrong';
    row.success = false;
    Object.assign(row.metricsData.find(metric => metric.name === 'Accuracy'), { score: 0, success: false });
  }
  Object.assign(run.metricsScores.find(group => group.metric === 'Accuracy'), {
    scores: [0, 0, 0, 0], passes: 0, fails: 4,
  });
  Object.assign(run, { testPassed: 0, testFailed: 4 });
  return JSON.stringify(run);
}
