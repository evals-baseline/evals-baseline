import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { basename, dirname, join, posix, relative } from 'node:path';
import { ActionMetadataRefusal, validateActionYml } from './action-yml.mjs';
import { ACTION_FILE, COPY_FILE } from './layout.mjs';
import { createScratch, snapshotDirectory } from './scratch.mjs';
import { runScriptAsync } from './surfaces.mjs';
import { VECTOR_FILE, VectorRefusal, actionInputsFor, parseVectors, safePath } from './vectors.mjs';

const profiles = { promptfoo: 'promptfoo@0.125.1', deepeval: 'deepeval@4.3.3' };
const previous = 'before=keep\n';

export class ParityRefusal extends Error {}

export const isRefusal = error =>
  error instanceof ParityRefusal || error instanceof VectorRefusal || error instanceof ActionMetadataRefusal;

function requireFile(root, path) {
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) {
    const label = relative(root, path);
    throw new ParityRefusal(`${label.startsWith('..') ? path : label} is missing`);
  }
  return path;
}

function loadInputs(root, distDir) {
  const read = name => readFileSync(requireFile(root, join(root, name)), 'utf8');
  const manifest = read('package.json');
  let bin;
  try {
    bin = JSON.parse(manifest)?.bin?.['evals-baseline'];
  } catch {
    throw new ParityRefusal('package.json is not JSON');
  }
  if (typeof bin !== 'string') throw new ParityRefusal('package.json declares no bin named evals-baseline');
  if (!safePath(bin.replace(/^\.\//, ''))) throw new ParityRefusal('package.json declares an unsafe bin path');
  const corpus = parseVectors(read(VECTOR_FILE));
  validateActionYml(read('action.yml'));
  const scripts = {
    package: requireFile(root, join(root, bin)),
    copy: requireFile(root, join(distDir, COPY_FILE)),
    action: requireFile(root, join(distDir, ACTION_FILE)),
  };
  return { corpus, scripts };
}

function install(directory, scripts) {
  for (const surface of ['copy', 'action']) {
    const folder = join(directory, 'installed', surface);
    mkdirSync(folder, { recursive: true });
    const target = join(folder, basename(scripts[surface]));
    copyFileSync(scripts[surface], target);
    scripts[surface] = target;
  }
}

function coverageProblems({ vectors, files }) {
  const missing = new Set(Object.keys(profiles).flatMap(reader =>
    ['PASS', 'REGRESSION', 'INCOMPLETE', 'INVALID'].map(status => `${reader} ${status}`)));
  missing.add('invalid usage');
  missing.add('successful proposal');
  for (const [index, vector] of vectors.entries()) {
    const { argv, code, stderr, writes, result, reader } = vector;
    if (actionInputsFor(argv)) {
      const key = vector.files['manifest.json'];
      if (key === null || key === undefined) continue;
      let manifest;
      try {
        manifest = JSON.parse(files[key]);
      } catch {
        continue;
      }
      if (manifest?.profile !== profiles[reader]) {
        throw new VectorRefusal(`${VECTOR_FILE}: vector ${index + 1} has a reader inconsistent with its manifest`);
      }
      if (!vector.covers.includes('control')) missing.delete(`${reader} ${result.status}`);
    } else if (code === 2 && stderr.startsWith('usage: ') && vector.covers.includes('usage')) {
      missing.delete('invalid usage');
    } else if (argv[0] === 'record' && code === 0 && writes.length === 1 && writes[0].path === 'policy.proposed.json') {
      missing.delete('successful proposal');
    }
  }
  return [...missing].map(item => `parity: coverage: missing ${item}`);
}

function materialise(cwd, selected, files) {
  mkdirSync(cwd, { recursive: true });
  for (const [name, key] of Object.entries(selected)) {
    if (key === null) continue;
    const path = join(cwd, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, files[key]);
  }
}

function fileProblems(vector, before, after) {
  const expected = new Map(Object.entries(before));
  const writes = new Set();
  for (const { path, content } of vector.writes) {
    const name = posix.join(vector.dir, path);
    writes.add(name);
    expected.set(name, createHash('sha256').update(content).digest('hex'));
  }
  const problems = [];
  for (const [name, digest] of expected) {
    if (after[name] === digest) continue;
    const change = Object.hasOwn(after, name) ? 'changed' : writes.has(name) ? 'missing' : 'removed';
    problems.push(`${change} ${posix.relative(vector.dir, name)}`);
  }
  for (const name of Object.keys(after)) {
    if (!expected.has(name)) problems.push(`added ${posix.relative(vector.dir, name)}`);
  }
  return problems;
}

function annotations(findings) {
  const commands = findings.slice(0, 10).map(({ side, slot, code }) => `::error::${side} ${slot ?? '-'} ${code}\n`);
  if (findings.length > 10) commands.push('::notice::Additional findings omitted. See the result output.\n');
  return commands.join('');
}

async function runAction(request, inputs, result, output) {
  writeFileSync(output, previous);
  const env = { INPUT_CANDIDATE: inputs.candidate, INPUT_TREATMENT: inputs.treatment, GITHUB_OUTPUT: output };
  const outcome = await runScriptAsync({ ...request, env });
  const expected = `${previous}status=${result.status}\nexit-code=${result.exit}\nresult=${JSON.stringify(result)}\n`;
  return {
    outcome, stdout: annotations(result.findings), stderr: '',
    appended: statSync(output, { throwIfNoEntry: false })?.isFile() && readFileSync(output, 'utf8') === expected,
  };
}

async function execute({ vector, surface, inputs }, index, directory, scripts, files) {
  const prefix = `parity: ${vector.id}: ${surface}: `;
  const runRoot = join(directory, `run-${index}`);
  const cwd = join(runRoot, vector.dir);
  const request = { script: scripts[surface], cwd, instant: vector.now };
  try {
    materialise(cwd, vector.files, files);
    const before = snapshotDirectory(runRoot);
    const { outcome, stdout, stderr, appended } = surface === 'action'
      ? await runAction(request, inputs, vector.result, join(directory, `output-${index}`))
      : { outcome: await runScriptAsync({ ...request, args: vector.argv }), stdout: vector.stdout, stderr: vector.stderr };
    const problems = [];
    if (outcome.code !== vector.code) problems.push(`exit ${outcome.code}, expected ${vector.code}`);
    if (outcome.stdout !== stdout) problems.push('stdout differs');
    if (outcome.stderr !== stderr) problems.push('stderr differs');
    if (appended === false) problems.push('GITHUB_OUTPUT differs');
    problems.push(...fileProblems(vector, before, snapshotDirectory(runRoot)));
    return problems.map(problem => prefix + problem);
  } catch (error) {
    return [`${prefix}did not finish: ${error.message}`];
  }
}

async function replay(corpus, directory, scripts) {
  const jobs = [];
  for (const vector of corpus.vectors) {
    jobs.push({ vector, surface: 'package' }, { vector, surface: 'copy' });
    const inputs = actionInputsFor(vector.argv);
    if (inputs) jobs.push({ vector, surface: 'action', inputs });
  }
  let next = 0;
  const reports = [];
  const worker = async () => {
    while (next < jobs.length) {
      const index = next++;
      reports[index] = await execute(jobs[index], index, directory, scripts, corpus.files);
    }
  };
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8, jobs.length) }, worker));
  return reports.flat();
}

export async function runParity({ root, distDir }) {
  const { corpus, scripts } = loadInputs(root, distDir);
  const missing = coverageProblems(corpus);
  if (missing.length) return { ok: false, lines: missing };
  const scratch = createScratch('parity');
  try {
    install(scratch.directory, scripts);
    const problems = await replay(corpus, scratch.directory, scripts);
    if (problems.length) return { ok: false, lines: [...problems, `parity: ${problems.length} mismatches`] };
    const { vectors, readerCases, byReader, runs } = corpus.counts;
    const cases = `${readerCases} reader cases (promptfoo ${byReader.promptfoo}, deepeval ${byReader.deepeval})`;
    return { ok: true, lines: [`parity: ${vectors} vectors; ${cases}; package ${runs.package}, copy ${runs.copy}, action ${runs.action}; no mismatches`] };
  } finally {
    scratch.dispose();
  }
}
