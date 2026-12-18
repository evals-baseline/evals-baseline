import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { concatenatedModules } from './support/source.mjs';
import { ROOT, scratchDirectory } from './surfaces/support.mjs';

const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
const metadata = readJson('package.json');
const lock = readJson('package-lock.json');
const controls = ['manifest.json', 'rules.json', 'policy.json', 'evals-trust.json'];

function examples(reader) {
  const { referenceFile, candidates } = readJson(`fixtures/${reader}/evals-trust.json`);
  const runs = new Set([referenceFile, ...candidates.map(({ treatment }) => `run-${treatment}.json`)]);
  const exchange = [...controls, 'reference.json', 'candidate.json'].map((name) => `exchange/${name}`);
  return [...controls, ...runs, ...exchange].map((file) => `fixtures/${reader}/${file}`);
}

const expectedFiles = [
  'LICENSE', 'README.md', 'package.json',
  ...[...concatenatedModules, 'cli'].map((name) => `src/${name}.mjs`),
  ...examples('promptfoo'),
  ...examples('deepeval'),
].sort();

function assertPackage(pkg) {
  assert.equal(pkg.name, 'evals-baseline');
  assert.equal(pkg.version, '2.0.0');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.engines.node, '>=22');
  assert.deepEqual(pkg.bin, { 'evals-baseline': 'src/cli.mjs' }, 'bin');
  for (const field of ['main', 'module', 'exports', 'dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    assert.ok(!Object.hasOwn(pkg, field), `unexpected package field: ${field}`);
  }
}

test('the package exposes only the command and its lock records the same dependency-free release', () => {
  assertPackage(metadata);
  const { name, version, license, bin, engines } = metadata;
  assert.equal(lock.name, name);
  assert.equal(lock.version, version);
  assert.deepEqual(lock.packages, { '': { name, version, license, bin, engines } });
});

for (const field of ['main', 'module', 'exports', 'dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
  test(`rejects ${field} even with the right executable`, () => {
    assert.throws(() => assertPackage({ ...metadata, [field]: {} }), new RegExp(`unexpected package field: ${field}`));
  });
}

test('rejects a missing, substituted or additional command', () => {
  for (const bin of [undefined, { 'evals-baseline': 'dist/evals-baseline.mjs' }, { ...metadata.bin, second: 'src/cli.mjs' }]) {
    assert.throws(() => assertPackage({ ...metadata, bin }), /bin/);
  }
});

function assertPacked(files) {
  const packed = new Set(files);
  assert.deepEqual(expectedFiles.filter((file) => !packed.has(file)), []);
  assert.deepEqual(files.filter((file) => !expectedFiles.includes(file)), []);
  assert.equal(files.length, packed.size, 'duplicate package entries');
}

test('npm selects exactly the CLI source set and the runnable examples with their controls', (t) => {
  const home = scratchDirectory(t, 'pack');
  const result = spawnSync('npm', ['pack', ROOT, '--dry-run', '--json', '--ignore-scripts', '--offline', '--cache', join(home, 'cache')], {
    cwd: home,
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: home },
    encoding: 'utf8',
    timeout: 30000,
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr);
  const [packed] = JSON.parse(result.stdout);
  assert.equal(packed.name, metadata.name);
  assert.equal(packed.version, metadata.version);
  assertPacked(packed.files.map(({ path }) => path));
});

test('reports both missing example files and unrelated packed files', () => {
  for (const file of ['fixtures/promptfoo/run-good.json', 'fixtures/deepeval/exchange/evals-trust.json']) {
    assert.throws(() => assertPacked(expectedFiles.filter((path) => path !== file)), (error) => error.message.includes(file));
  }
  for (const file of ['fixtures/promptfoo/evals-baseline.json', 'dist/action.mjs', 'fixtures/vectors.json']) {
    assert.throws(() => assertPacked([...expectedFiles, file]), (error) => error.message.includes(file));
  }
});
