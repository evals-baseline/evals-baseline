import assert from 'node:assert/strict';
import { appendFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { snapshotDirectory } from '../../build/lib/scratch.mjs';
import { countsOf } from '../../build/lib/vectors.mjs';
import { ROOT, runNode, scratchDirectory } from './support.mjs';

const corpus = JSON.parse(readFileSync(join(ROOT, 'fixtures/vectors.json'), 'utf8'));
const ids = ['promptfoo', 'deepeval'].flatMap(reader =>
  ['good', 'worse', 'absent', 'extra'].map(scenario => `${reader}-${scenario}-json`));
ids.push('deepeval-many-json', 'promptfoo-record', 'promptfoo-existing', 'usage-show');
const cases = ids.map(id => corpus.vectors.find(v => v.id === id));
const bin = 'src/cli.mjs';
const copy = 'dist/evals-baseline.mjs';
const action = 'dist/action.mjs';
const path = 'fixtures/vectors.json';
const parity = (root, ...args) => runNode(['build/parity.mjs', ...args], { cwd: root });

function select(root, vectors) {
  const keys = new Set(vectors.flatMap(v => Object.values(v.files)).filter(key => key !== null));
  const files = Object.fromEntries([...keys].map(key => [key, corpus.files[key]]));
  const data = { ...corpus, vectors, files, counts: countsOf(vectors) };
  writeFileSync(join(root, path), JSON.stringify(data));
}

function repository(t) {
  const root = scratchDirectory(t, 'parity-proof');
  for (const name of ['src', 'build', 'package.json', 'action.yml', copy, action]) {
    cpSync(join(ROOT, name), join(root, name), { recursive: true });
  }
  mkdirSync(join(root, 'fixtures'));
  select(root, cases);
  return root;
}

let pristine;
function clean(root) {
  const result = pristine ??= parity(root);
  assert.equal(result.code, 0, result.output);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, 'parity: 12 vectors; 9 reader cases (promptfoo 4, deepeval 5); package 12, copy 12, action 9; no mismatches\n');
}

function failures(result) {
  assert.equal(result.code, 1, result.output);
  assert.equal(result.stderr, '');
  const lines = result.stdout.trimEnd().split('\n');
  const end = lines.pop();
  assert.equal(end, `parity: ${lines.length} mismatches`);
  return lines;
}

function append(root, file, source) {
  appendFileSync(join(root, file), `\n{\n${source}\n}\n`);
}

test('CLI uses the saved pool alone, counts independent cases and never records into the checkout', t => {
  const root = repository(t);
  const before = snapshotDirectory(root);
  clean(root);
  assert.deepEqual(snapshotDirectory(root), before);
});

test('agreement on a wrong exit across all surfaces fails in case then surface order', t => {
  const root = repository(t);
  clean(root);
  for (const file of [bin, copy, action]) append(root, file, 'if (process.exitCode === 1) process.exitCode = 0;');
  assert.deepEqual(failures(parity(root)), ['promptfoo-worse-json', 'deepeval-worse-json', 'deepeval-many-json'].flatMap(id =>
    ['package', 'copy', 'action'].map(surface => `parity: ${id}: ${surface}: exit 0, expected 1`)));
});

test('the package bin is selected by metadata, --dist by caller directory, and scripts run alone', t => {
  const root = repository(t);
  const caller = scratchDirectory(t, 'caller');
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  manifest.bin['evals-baseline'] = './src/alternate.mjs';
  writeFileSync(join(root, 'package.json'), JSON.stringify(manifest));
  cpSync(join(root, bin), join(root, 'src/alternate.mjs'));
  cpSync(join(root, 'dist'), join(caller, 'elsewhere'), { recursive: true });
  for (const file of [bin, copy, action]) append(root, file, 'process.exitCode = 9;');
  for (const file of ['evals-baseline.mjs', 'action.mjs']) {
    append(caller, `elsewhere/${file}`, `
      const { readdirSync } = await import('node:fs');
      if (readdirSync(new URL('.', import.meta.url)).length !== 1) process.exitCode = 8;
    `);
  }
  const run = () => runNode([join(root, 'build/parity.mjs'), '--dist', 'elsewhere'], { cwd: caller });
  const result = run();
  assert.equal(result.code, 0, result.output);
  append(root, 'src/alternate.mjs', "if (process.argv[2] === 'show') process.stderr.write('more');");
  append(caller, 'elsewhere/evals-baseline.mjs', "if (process.argv[2] === 'show') process.stdout.write('more');");
  assert.deepEqual(failures(run()), [
    'parity: usage-show: package: stderr differs',
    'parity: usage-show: copy: stdout differs',
  ]);
});

test('extra nested files, removed controls and changed preexisting files fail only the responsible run', t => {
  const root = repository(t);
  clean(root);
  append(root, bin, `
    const fs = await import('node:fs');
    if (process.argv[2] === 'show') {
      fs.mkdirSync('new/nested', { recursive: true });
      fs.writeFileSync('new/nested/extra', 'x');
    } else if (process.argv[2] === 'record') {
      if (process.exitCode === 2) fs.writeFileSync('policy.proposed.json', 'overwritten');
      else fs.unlinkSync('policy.proposed.json');
    }
  `);
  append(root, copy, `
    if (process.argv[2] === 'record' && process.exitCode !== 2)
      (await import('node:fs')).appendFileSync('policy.proposed.json', '\\n');
  `);
  append(root, action, `
    if (process.env.INPUT_CANDIDATE === 'run-extra.json') (await import('node:fs')).unlinkSync('policy.json');
  `);
  assert.deepEqual(failures(parity(root)), [
    'parity: promptfoo-extra-json: action: removed policy.json',
    'parity: deepeval-extra-json: action: removed policy.json',
    'parity: promptfoo-record: package: missing policy.proposed.json',
    'parity: promptfoo-record: copy: changed policy.proposed.json',
    'parity: promptfoo-existing: package: changed policy.proposed.json',
    'parity: usage-show: package: added new/nested/extra',
  ]);
});

test('an extra workflow command, bad append, missing key or truncated machine result fails closed', t => {
  const root = repository(t);
  clean(root);
  append(root, action, `
    const fs = await import('node:fs');
    const file = process.env.GITHUB_OUTPUT;
    const input = process.env.INPUT_CANDIDATE;
    const lines = fs.readFileSync(file, 'utf8').split('\\n');
    if (input === 'run-good.json') process.stdout.write('::error::private\\n');
    else if (input === 'run-worse.json') fs.writeFileSync(file, lines.slice(1).join('\\n'));
    else if (input === 'run-absent.json') fs.appendFileSync(file, 'exit-code=3\\n');
    else if (input === 'run-extra.json') fs.writeFileSync(file, lines.filter(x => !x.startsWith('status=')).join('\\n'));
    else {
      const result = JSON.parse(lines[3].slice(7));
      result.findings.length = 10;
      lines[3] = 'result=' + JSON.stringify(result);
      fs.writeFileSync(file, lines.join('\\n'));
    }
  `);
  const lines = failures(parity(root));
  assert.deepEqual(lines, ids.slice(0, 9).map(id => `parity: ${id}: action: ${id.endsWith('-good-json') ? 'stdout' : 'GITHUB_OUTPUT'} differs`));
  assert.doesNotMatch(lines.join('\n'), /private/);
});

test('an omitted final LF, a dropped notice or reversed annotations do not match byte-for-byte', t => {
  const root = repository(t);
  clean(root);
  const alter = (file, edit) => {
    const original = readFileSync(join(root, file), 'utf8');
    const body = original.replace(/^#![^\n]*\n/, '');
    const filter = `{
      const chunks = [];
      const output = process.stdout.write.bind(process.stdout);
      process.stdout.write = chunk => { chunks.push(chunk); return true; };
      process.once('beforeExit', () => { const text = chunks.join(''); output(${edit}); });
    }`;
    writeFileSync(join(root, file), `${filter}\n${body}`);
  };
  alter(copy, "process.exitCode === 3 ? text.trimEnd() : text");
  alter(action, "text.includes('::notice::') ? text.split('::notice::')[0] : text.trimEnd().split('\\n').reverse().join('\\n') + (text ? '\\n' : '')");
  assert.deepEqual(failures(parity(root)), [
    'parity: promptfoo-worse-json: action: stdout differs',
    'parity: promptfoo-absent-json: copy: stdout differs',
    'parity: deepeval-worse-json: action: stdout differs',
    'parity: deepeval-absent-json: copy: stdout differs',
    'parity: deepeval-many-json: action: stdout differs',
  ]);
});

test('refuses a diminished corpus even when every retained expectation is correct', t => {
  const root = repository(t);
  clean(root);
  for (const [remove, token] of [
    [v => v.reader === 'promptfoo', 'promptfoo PASS'],
    ...['PASS', 'REGRESSION', 'INCOMPLETE', 'INVALID'].map(status => [v => v.result?.status === status, `deepeval ${status}`]),
    [v => v.id === 'usage-show', 'invalid usage'],
    [v => v.id === 'promptfoo-record', 'successful proposal'],
  ]) {
    const kept = cases.filter(v => !remove(v));
    assert.ok(kept.length < cases.length);
    select(root, kept);
    const result = parity(root);
    assert.equal(result.code, 1, result.output);
    assert.ok(result.output.includes(`coverage: missing ${token}`), result.output);
  }
});

test('rejects mislabeled reader coverage and out-of-root writes before launching any entry point', t => {
  const root = repository(t);
  const vectors = structuredClone(cases);
  vectors[0].reader = 'deepeval';
  select(root, vectors);
  assert.match(parity(root).stderr, /vector 1 .*reader/);
  vectors[0].reader = 'promptfoo';
  vectors[0].writes.push({ path: '../../escape', content: 'x' });
  select(root, vectors);
  assert.match(parity(root).stderr, /vector 1 .*writes/);
});

for (const [name, replacement, reason] of [
  [path, null, 'fixtures/vectors.json is missing'], [path, '{}', 'vectors array'], [path, '{', 'not JSON'],
  ['package.json', null, 'package.json is missing'], ['package.json', '{', 'package.json is not JSON'],
  ['package.json', '{}', 'declares no bin named evals-baseline'],
  ['package.json', '{"bin":{"evals-baseline":"../outside"}}', 'unsafe bin'],
  [bin, null, 'src/cli.mjs is missing'], [copy, null, `${copy} is missing`], [action, null, `${action} is missing`],
  ['action.yml', null, 'action.yml is missing'], ['action.yml', 'inputs:\n  strict:\n    default: true\n', 'action.yml'],
]) {
  test(`refuses ${name}: ${reason}`, t => {
    const root = repository(t);
    if (replacement === null) rmSync(join(root, name));
    else writeFileSync(join(root, name), replacement);
    const result = parity(root);
    assert.deepEqual([result.code, result.stdout], [1, '']);
    assert.ok(result.stderr.startsWith('parity: refused: ') && result.stderr.includes(reason), result.stderr);
  });
}

for (const args of [['--fix'], ['dist'], ['--dist'], ['--dist', ''], ['--dist', 'dist', '--dist', 'elsewhere']]) {
  test(`exits 2 for parity misuse ${JSON.stringify(args)}`, () => {
    const result = parity(ROOT, ...args);
    assert.deepEqual([result.code, result.stdout, result.stderr], [2, '', 'usage: node build/parity.mjs [--dist <directory>]\n']);
  });
}
