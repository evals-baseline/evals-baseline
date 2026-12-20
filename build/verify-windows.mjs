import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createScratch, snapshotDirectory } from './lib/scratch.mjs';
import { parseVectors, VECTOR_FILE } from './lib/vectors.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const windows = process.platform === 'win32';
const { files, vectors } = parseVectors(readFileSync(join(root, VECTOR_FILE), 'utf8'));
const byId = new Map(vectors.map(vector => [vector.id, vector]));
const scenarios = ['good', 'worse', 'extra', 'error-one', 'absent', 'exchange'];

function expected(id) {
  assert.ok(byId.has(id), `Missing vector: ${id}`);
  return byId.get(id);
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function exercise(cli, cwd, vector, operand) {
  const argv = [...vector.argv];
  if (operand) argv[1] = operand;
  const label = `${cli.name} ${vector.id} ${operand ?? ''}`;
  const before = snapshotDirectory(cwd);
  const result = invoke(cwd, cli.file, [...cli.prefix, ...argv]);
  assert.equal(result.status, vector.code, `${label}: ${result.stderr}`);
  assert.deepEqual(result.stdout, Buffer.from(vector.stdout), `${label}: stdout`);
  assert.deepEqual(result.stderr, Buffer.from(vector.stderr), `${label}: stderr`);
  for (const { path, content } of vector.writes) {
    const output = join(cwd, path);
    assert.deepEqual(readFileSync(output), Buffer.from(content), `${label}: ${path}`);
    unlinkSync(output);
  }
  assert.deepEqual(snapshotDirectory(cwd), before, `${label}: unexpected file changes`);
}

function prepare(directory, installed, vector, absolute) {
  const cwd = mkdtempSync(join(directory, 'consumer Ω '));
  const relative = join('saved runs Δ', 'raw report Ω.json');
  const path = join(cwd, relative);
  mkdirSync(dirname(path));
  const [command, input, , treatment] = vector.argv;
  const trust = JSON.parse(files[vector.files['evals-trust.json']]);
  for (const [name, key] of Object.entries(vector.files)) {
    if (key === null) continue;
    const bytes = readFileSync(join(installed, vector.dir, name));
    assert.deepEqual(bytes, Buffer.from(files[key]), `${vector.id}: packed ${name}`);
    if (name === input) writeFileSync(path, bytes);
    if (name !== input || (command === 'check' && name === trust.referenceFile)) {
      writeFileSync(join(cwd, name), bytes);
    }
  }
  const hash = name => sha256(readFileSync(join(cwd, name)));
  assert.equal(hash('manifest.json'), trust.manifestSha256);
  assert.equal(hash('policy.json'), trust.policySha256);
  if (command === 'check') assert.equal(hash(trust.referenceFile), trust.reference.sha256);
  if (vector.files[input] !== null) {
    const receipt = command === 'record' ? trust.reference : trust.candidates.find(item => item.treatment === treatment);
    assert.equal(receipt.treatment, treatment);
    assert.equal(sha256(readFileSync(path)), receipt.sha256);
  }
  return { cwd, path, operand: absolute ? path : relative };
}

function replaceWithCrlf(path) {
  const original = readFileSync(path, 'utf8');
  const changed = original.includes('\n') ? original.replaceAll('\n', '\r\n') : `${original}\r\n`;
  assert.deepEqual(JSON.parse(changed), JSON.parse(original));
  writeFileSync(path, changed);
  assert.notEqual(sha256(readFileSync(path)), sha256(original));
}

function verifyReader(directory, installed, cli, reader, absolute) {
  for (const scenario of scenarios) {
    const json = expected(`${reader}-${scenario}-json`);
    const { cwd, path, operand } = prepare(directory, installed, json, absolute);
    exercise(cli, cwd, json, operand);
    exercise(cli, cwd, expected(`${reader}-${scenario}-human`), operand);
    if (scenario === 'worse') {
      replaceWithCrlf(path);
      exercise(cli, cwd, expected(`${reader}-reformatted-json`), operand);
    }
  }
  const record = expected(`${reader}-record`);
  const { cwd, operand } = prepare(directory, installed, record, absolute);
  exercise(cli, cwd, record, operand);
  const existing = expected(`${reader}-existing`);
  const proposal = 'policy.proposed.json';
  writeFileSync(join(cwd, proposal), files[existing.files[proposal]]);
  exercise(cli, cwd, existing, operand);
  console.log(`${cli.name} ${reader} ${absolute ? 'absolute' : 'relative'}: PASS/0 REGRESSION/1 INVALID/2 INCOMPLETE/3, CRLF binding, record and overwrite refusal, exact bytes`);
}

function invoke(cwd, file, args) {
  const batch = windows && file.endsWith('.cmd');
  if (batch) {
    const command = [file, ...args].map(arg => {
      assert.doesNotMatch(arg, /["%\r\n]/);
      return `"${arg}"`;
    }).join(' ');
    file = process.env.ComSpec ?? 'cmd.exe';
    args = ['/d', '/v:off', '/s', '/c', `"${command}"`];
  }
  const result = spawnSync(file, args, { cwd, windowsVerbatimArguments: batch, timeout: 30_000 });
  if (result.error) throw result.error;
  return result;
}

function npm(cwd, ...args) {
  const file = windows ? join(dirname(process.execPath), 'npm.cmd') : 'npm';
  const result = invoke(cwd, file, [...args, '--offline', '--ignore-scripts', '--no-audit', '--no-fund']);
  assert.equal(result.status, 0, `${args[0]}: ${result.stderr}`);
  return result.stdout;
}

function install(directory) {
  const [pack] = JSON.parse(npm(root, 'pack', '--json', '--pack-destination', directory));
  assert.equal(pack.name, 'evals-baseline');
  const tarball = join(directory, pack.filename);
  const integrity = `sha512-${createHash('sha512').update(readFileSync(tarball)).digest('base64')}`;
  assert.equal(pack.integrity, integrity);
  const consumer = join(directory, 'local install Δ');
  mkdirSync(consumer);
  writeFileSync(join(consumer, 'package.json'), '{"name":"consumer","private":true}\n');
  npm(consumer, 'install', '--save-dev', '--package-lock', tarball);
  const lock = JSON.parse(readFileSync(join(consumer, 'package-lock.json')));
  const entry = lock.packages['node_modules/evals-baseline'];
  assert.equal(entry.integrity, integrity);
  assert.equal(entry.version, pack.version);
  console.log(`Installed ${pack.filename} ${integrity}`);
  const modules = join(consumer, 'node_modules');
  const name = windows ? 'evals-baseline.cmd' : 'evals-baseline';
  return { installed: join(modules, 'evals-baseline'), cli: { name, file: join(modules, '.bin', name), prefix: [] } };
}

function standalone(directory) {
  const manifest = JSON.parse(readFileSync(join(root, 'dist', 'manifest.json')));
  const file = 'dist/evals-baseline.mjs';
  const copy = join(directory, 'standalone Ω', 'evals-baseline.mjs');
  mkdirSync(dirname(copy));
  copyFileSync(join(root, file), copy);
  assert.equal(sha256(readFileSync(copy)), manifest.generated[file]);
  return { name: 'standalone', file: process.execPath, prefix: [copy] };
}

if (process.argv[2]) {
  assert.equal(process.platform, 'win32');
  assert.equal(process.versions.node.split('.')[0], process.argv[2]);
}
console.log(`${process.platform} ${process.version}`);
const scratch = createScratch('windows');
try {
  const { directory } = scratch;
  const { installed, cli } = install(directory);
  const empty = mkdtempSync(join(directory, 'version '));
  for (const surface of [cli, standalone(directory)]) {
    exercise(surface, empty, expected('version'));
    for (const reader of ['promptfoo', 'deepeval']) {
      for (const absolute of [false, true]) verifyReader(directory, installed, surface, reader, absolute);
    }
  }
} finally {
  scratch.dispose();
}
