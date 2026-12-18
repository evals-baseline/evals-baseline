import { countsOf } from '../../build/lib/vectors.mjs';
import { ids } from './v2.mjs';
import { filePool, replayInputs, sha256 } from './vector-extras.mjs';

const about = [
  'Offline conformance for the 2.0 assertion check, proposal and command grammar. Regenerate with node fixtures/suites/derive-vectors.mjs.',
  'For each vector start an empty directory at dir. Its files maps relative names to keys in the final files object. Write only selected text as UTF-8 without conversion. A null key means deliberately absent, not empty.',
  'Files under fixtures/ preserve saved inputs. Exchange candidates, controls and derived/ data are constructed examples, not additional producer collections. The hostile case also places decoy controls beside its report.',
  'Invoke argv literally at now (UTC). Compare both streams including LF, exit code and all final file changes. writes lists the only permitted changes. result is the expected decision before presentation.',
  'Counts distinguish CLI vectors and surface executions from distinct reader/scenario pairs. Both formats count once per pair. Command, recording and approval-control probes are not additional reader cases.',
  'Package runs use the checkout bin; copy and Action runs use isolated generated scripts. No registry install or hosted runner is measured.',
];

const usage = [
  'usage: evals-baseline check <candidate-file> --treatment <name> [--json]',
  '       evals-baseline record <reference-file> --treatment <name>',
  '       evals-baseline --help',
  '       evals-baseline --version',
  '',
].join('\n');
const first = '2026-11-11T12:00:00.000Z';
const second = '2027-11-11T12:00:00.000Z';
const finding = (code, slot = null, side = 'candidate') => ({ side, slot, code });
const loss = slot => ['excess-loss', 'hard-breach', 'new-failure'].map(code => finding(code, slot));
const kenya = ids['KE.cap'];
const peru = ids['PE.cap'];

function outcome(exit, findings = [], gains = [], outstanding = []) {
  return { schema: 'result/2.0', status: ['PASS', 'REGRESSION', 'INVALID', 'INCOMPLETE'][exit], exit, findings, gains, outstanding };
}

function report(result) {
  return [
    `${result.status} (${result.exit})`,
    ...result.findings.map(({ side, slot, code }) => `${side} ${slot ?? '-'} ${code}`),
    ...result.gains.map(id => `gain ${id}`),
    ...result.outstanding.map(id => `outstanding ${id}`),
    '',
  ].join('\n');
}

const scenarios = [
  ['good', 'run-good.json', 'good', ['pass'], outcome(0)],
  ['worse', 'run-worse.json', 'worse', ['regression'], outcome(1, loss(kenya))],
  ['absent', 'run-absent.json', 'worse', ['missing'], outcome(3, [finding('missing')])],
  ['extra', 'run-extra.json', 'extra', ['unexpected'], outcome(2, [finding('unexpected')])],
  ['error-one', 'run-error-one.json', 'error-one', ['unscored'], outcome(3, [finding('unscored', peru), finding('unscored', ids['PE.fmt'])])],
  ['hostile', 'reports/new result.json', 'worse', ['privacy', 'literal-path'], outcome(1, loss(kenya))],
  ['exchange', 'candidate.json', 'swap', ['regression', 'gain'], outcome(1, loss(peru), [kenya])],
  ['approved', 'reference.json', 'reference', ['pass', 'outstanding'], outcome(0, [], [], [kenya])],
];

const jsonOnly = [
  ['mixed', 'run-mixed.json', 'worse', ['precedence'], outcome(2, [finding('run-passed'), ...loss(kenya)])],
  ['empty', 'run-empty.json', 'worse', ['empty'], outcome(2, [finding('invalid')])],
  ['reformatted', 'run-reformatted.json', 'worse', ['binding'], outcome(2, [finding('binding')])],
  ['unapproved', 'candidate.json', 'swap', ['control', 'approval'], outcome(2, [
    finding('unverified-approval', kenya, 'control'), finding('unapproved', kenya, 'reference'),
  ])],
  ['many', 'run-many.json', 'worse', ['annotation-limit'], outcome(1, [kenya, ids['FR.cap'], ids['JP.cap'], peru].flatMap(loss))],
];

function check(reader, files, [scenario, path, treatment, coverage, result], format) {
  const json = format === 'json';
  const exchange = ['exchange', 'approved', 'unapproved'].includes(scenario);
  return {
    id: `${reader}-${scenario}-${format}`, reader, scenario, dir: `fixtures/${reader}${exchange ? '/exchange' : ''}`,
    argv: ['check', path, '--treatment', treatment, ...(json ? ['--json'] : [])],
    now: json ? first : second, covers: [...coverage, format], files,
    stdout: json ? `${JSON.stringify(result)}\n` : report(result), stderr: '', code: result.exit, writes: [], result,
  };
}

function proposals(reader, pool, { record, existing, missingRules }) {
  const content = JSON.stringify({
    schema: 'policy/2.0', manifestSha256: sha256(pool.text(record['manifest.json'])),
    referenceSha256: sha256(pool.text(record['run-good.json'])), referenceTreatment: 'good',
    rules: JSON.parse(pool.text(record['rules.json'])), exceptions: [],
  });
  return [['record', record], ['existing', existing], ['missing-rules', missingRules]].map(([scenario, files]) => {
    const create = scenario === 'record';
    return {
      id: `${reader}-${scenario}`, reader, scenario, dir: `fixtures/${reader}`,
      argv: ['record', 'run-good.json', '--treatment', 'good'], now: first, covers: ['control', scenario], files,
      stdout: create ? 'PROPOSED\n' : '', stderr: create ? '' : 'evals-baseline: cannot create proposal\n', code: create ? 0 : 2,
      writes: create ? [{ path: 'policy.proposed.json', content: `${content}\n` }] : [], result: null,
    };
  });
}

function commands() {
  const checks = ['check', 'run.json', '--treatment', 'good'];
  const invalid = outcome(2, [finding('invalid', null, 'control')]);
  return [
    ['version', ['--version'], '2.0.0\n'],
    ['help', ['--help'], usage],
    ['usage-empty', []],
    ['usage-show', ['show', 'run.json']],
    ['usage-strict', [...checks, '--strict']],
    ['usage-baseline', [...checks, '--baseline', 'x']],
    ['usage-extra', [...checks, 'other.json']],
    ['usage-repeated', [...checks, '--treatment', 'other']],
    ['usage-reordered', ['check', '--treatment', 'good', 'run.json']],
    ['usage-replace', ['record', 'run.json', '--treatment', 'good', '--replace']],
    ['usage-json', ['check', '--json']],
    ['usage-json-value', [...checks, '--json', 'false']],
  ].map(([id, argv, output]) => {
    const result = argv.includes('--json') ? invalid : null;
    return {
      id, reader: null, scenario: id, dir: 'fixtures', argv, now: first, covers: [output ? id : 'usage'], files: {},
      stdout: output ?? (result ? `${JSON.stringify(result)}\n` : ''), stderr: output || result ? '' : usage,
      code: output ? 0 : 2, writes: [], result,
    };
  });
}

export function vectorDocument() {
  const pool = filePool();
  const vectors = [];
  for (const reader of ['promptfoo', 'deepeval']) {
    const inputs = replayInputs(pool, reader);
    for (const row of scenarios) {
      for (const format of ['json', 'human']) vectors.push(check(reader, inputs.checks[row[0]], row, format));
    }
    for (const row of jsonOnly) {
      if (row[0] === 'many' && reader !== 'deepeval') continue;
      vectors.push(check(reader, inputs.checks[row[0]], row, 'json'));
    }
    vectors.push(...proposals(reader, pool, inputs));
  }
  vectors.push(...commands());
  return { specification: '2.0', about, counts: countsOf(vectors), vectors, files: pool.files() };
}

export function vectorText(document) {
  const text = JSON.stringify(document, null, 2);
  const safe = text.replace(/[\x7f-\xa0\u061c\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g,
    char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return `${safe}\n`;
}
