import { isDeepStrictEqual } from 'node:util';

export const VECTOR_FILE = 'fixtures/vectors.json';
export class VectorRefusal extends Error {}

const readers = ['promptfoo', 'deepeval'];
const decisions = ['PASS', 'REGRESSION', 'INVALID', 'INCOMPLETE'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const label = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(value);
const operand = value => typeof value === 'string' && value.trim() !== '' && !value.startsWith('-');
const slot = value => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
const ids = values => Array.isArray(values) && values.every(slot);
const stream = value => typeof value === 'string' && (value === '' || value.endsWith('\n'));

function refuse(message) {
  throw new VectorRefusal(`${VECTOR_FILE}: ${message}`);
}

export function safePath(path) {
  if (typeof path !== 'string' || /[\x00-\x1f\x7f<>:"\\|?*]/.test(path)) return false;
  return path.split('/').every(part => part !== '' && !/[. ]$/.test(part)
    && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part));
}

function distinctPaths(paths) {
  if (!paths.every(safePath)) return false;
  const names = new Set(paths.map(path => path.normalize('NFC').toLowerCase()));
  if (names.size !== paths.length) return false;
  for (const path of names) {
    for (let i = path.indexOf('/'); i !== -1; i = path.indexOf('/', i + 1)) {
      if (names.has(path.slice(0, i))) return false;
    }
  }
  return true;
}

export function actionInputsFor(argv) {
  const [command, candidate, flag, treatment, format] = argv;
  if (command !== 'check' || !operand(candidate) || flag !== '--treatment' || !operand(treatment)) return null;
  if (argv.length !== 4 && !(argv.length === 5 && format === '--json')) return null;
  return { candidate, treatment };
}

export function countsOf(vectors) {
  const cases = { promptfoo: new Set(), deepeval: new Set() };
  let action = 0;
  for (const vector of vectors) {
    if (!actionInputsFor(vector.argv)) continue;
    action++;
    if (!vector.covers.includes('control')) cases[vector.reader].add(vector.scenario);
  }
  const byReader = { promptfoo: cases.promptfoo.size, deepeval: cases.deepeval.size };
  const size = vectors.length;
  return {
    vectors: size, readerCases: byReader.promptfoo + byReader.deepeval, byReader,
    runs: { package: size, copy: size, action },
  };
}

function validArgs(argv) {
  if (!Array.isArray(argv) || !argv.every(arg => typeof arg === 'string' && !arg.includes('\0'))) return false;
  const [verb, file] = argv;
  if ((verb !== 'check' && verb !== 'record') || !operand(file)) return true;
  return safePath(file.startsWith('./') ? file.slice(2) : file);
}

function usableResult(value, code) {
  if (!object(value) || Object.keys(value).length !== 6 || value.schema !== 'result/2.0') return false;
  if (value.exit !== code || value.status !== decisions[code]) return false;
  if (!ids(value.gains) || !ids(value.outstanding) || !Array.isArray(value.findings)) return false;
  if ((code === 0) !== (value.findings.length === 0)) return false;
  return value.findings.every(f => object(f) && Object.keys(f).length === 3 && ['control', 'reference', 'candidate'].includes(f.side)
    && (f.slot === null || slot(f.slot)) && label(f.code));
}

function validate(vector, index, files) {
  const reject = reason => refuse(`vector ${index + 1} ${reason}`);
  const require = (condition, field) => {
    if (!condition) reject(`has no usable ${field}`);
  };
  if (!object(vector)) reject('is not an object');
  const { id, reader, scenario, dir, argv, now, covers, stdout, stderr, code, writes, result } = vector;
  require(label(id), 'id');
  require(label(scenario), 'scenario');
  require(safePath(dir), 'dir');
  require(validArgs(argv), 'argv');
  const inputs = actionInputsFor(argv);
  require(readers.includes(reader) || (reader === null && !inputs), 'reader');
  require(typeof now === 'string' && Number.isFinite(Date.parse(now)) && new Date(now).toISOString() === now, 'now');
  require(Array.isArray(covers) && covers.length > 0 && covers.every(label), 'covers');
  require(object(vector.files) && distinctPaths(Object.keys(vector.files)) && Object.values(vector.files).every(key =>
    key === null || (typeof key === 'string' && Object.hasOwn(files, key))), 'files');
  if (inputs) require(Object.hasOwn(vector.files, inputs.candidate.replace(/^\.\//, '')), 'files for candidate');
  require(stream(stdout), 'stdout');
  require(stream(stderr), 'stderr');
  require(Number.isInteger(code) && code >= 0 && code < decisions.length, 'code');
  require(Array.isArray(writes) && writes.every(write => object(write) && typeof write.content === 'string')
    && distinctPaths(writes.map(write => write.path)), 'writes');
  require(result === null ? !inputs : usableResult(result, code), 'result');
}

export function parseVectors(text) {
  let document;
  try {
    document = JSON.parse(text);
  } catch {
    refuse('not JSON');
  }
  if (!Array.isArray(document?.vectors)) refuse('expected a vectors array');
  const { vectors, files, counts, about } = document;
  if (document.specification !== '2.0') refuse('expected specification 2.0');
  if (!Array.isArray(about) || !about.length || !about.every(line => typeof line === 'string' && line.trim())) refuse('missing scope');
  if (vectors.length === 0) refuse('no vector');
  if (!object(files)) refuse('files must be an object');
  if (!distinctPaths(Object.keys(files))) refuse('files must have safe, distinct paths');
  if (!Object.values(files).every(content => typeof content === 'string')) refuse('files must contain only text');
  const seen = new Set();
  for (const [index, vector] of vectors.entries()) {
    validate(vector, index, files);
    if (seen.has(vector.id)) refuse(`id ${vector.id} appears twice`);
    seen.add(vector.id);
  }
  if (!isDeepStrictEqual(counts, countsOf(vectors))) refuse('counts disagree with vectors');
  return document;
}
