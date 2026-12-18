import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VectorRefusal, actionInputsFor, parseVectors } from '../../build/lib/vectors.mjs';

const argv = ['check', 'two words.json', '--treatment', 'good'];
const result = { schema: 'result/2.0', status: 'PASS', exit: 0, findings: [], gains: [], outstanding: [] };
const vector = (fields = {}) => ({
  id: 'clean', reader: 'promptfoo', scenario: 'good', dir: 'fixtures/promptfoo', argv,
  now: '2026-11-11T12:00:00.000Z', covers: ['pass'],
  files: { 'two words.json': 'original/run.json', 'other.json': null },
  stdout: 'PASS (0)\n', stderr: '', code: 0, result, writes: [], ...fields,
});
const document = (fields = {}) => ({
  specification: '2.0', about: ['Controlled replay.'],
  counts: { vectors: 1, readerCases: 1, byReader: { promptfoo: 1, deepeval: 0 }, runs: { package: 1, copy: 1, action: 1 } },
  vectors: [vector()], files: { 'original/run.json': ' {}\n' }, ...fields,
});

function refused(value, pattern) {
  assert.throws(() => parseVectors(JSON.stringify(value)), error => {
    assert.ok(error instanceof VectorRefusal);
    assert.match(error.message, pattern);
    return true;
  });
}

test('parsing preserves literal inputs, exact bytes, intentional absence and expected streams', () => {
  const source = document();
  const parsed = parseVectors(JSON.stringify(source));
  assert.deepEqual(parsed.vectors, source.vectors);
  assert.deepEqual(parsed.files, source.files);
});

test('refuses malformed, obsolete or empty corpora rather than reporting zero mismatches', () => {
  assert.throws(() => parseVectors('{'), /fixtures\/vectors\.json: not JSON/);
  for (const value of [null, [], {}, { vectors: {} }]) refused(value, /vectors array/);
  refused(document({ specification: '1.0' }), /specification/);
  for (const about of [undefined, 'text', [''], []]) refused(document({ about }), /missing scope/);
  refused(document({ vectors: [] }), /no vector/);
  refused(document({ vectors: ['clean'] }), /vector 1 .*not an object/);
  for (const files of [undefined, null, []]) refused(document({ files }), /files must be an object/);
  refused(document({ files: { 'original/run.json': 12 } }), /files.*text/);
  refused(document({ files: {} }), /vector 1 .*files/);
  refused(document({ vectors: [vector(), vector()] }), /clean.*twice/);
  refused(document({ counts: { ...document().counts, readerCases: 2 } }), /counts/);
});

const unsafe = [
  '', '.', '..', '../escape', 'nested/../../escape', 'a/../b', 'a/./b', 'a//b', 'a/', '/absolute',
  'file\0name', 'a\\..\\b', 'C:/file', 'C:file', '//host/name', 'NUL.json', 'trailing.', 'x\n::error::',
];

for (const path of unsafe) {
  test(`rejects ${JSON.stringify(path)} in the file pool, selection, directory and expected writes`, () => {
    refused(document({ files: { ...document().files, [path]: 'x' } }), /files.*path/);
    refused(document({ vectors: [vector({ files: { [path]: 'original/run.json' } })] }), /vector 1 .*files/);
    refused(document({ vectors: [vector({ dir: path })] }), /vector 1 .*dir/);
    refused(document({ vectors: [vector({ writes: [{ path, content: 'x' }] })] }), /vector 1 .*writes/);
  });
}

for (const [member, bad] of Object.entries({
  id: ['', 3, 'id\n::error::'], reader: ['unknown', ''], scenario: ['', 3], covers: [[], [''], 'pass'],
  argv: ['check', [null], ['a\0b'], ['check', '../escape', '--treatment', 'good'], ['record', '/absolute', '--treatment', 'good']],
  now: ['2026-01-01', '2026-02-30T12:00:00.000Z', '2026-01-01T12:00:00Z', 3],
  files: [null, [], { file: 1 }, { file: '../escape' }, { file: 'absent/key' }, { file: null, 'file/child': null }, { file: null, FILE: null }],
  stdout: [['PASS (0)'], 0, 'PASS (0)'], stderr: [[''], 3, 'no LF'], code: [-1, 4, '0', 1.5],
  writes: [{}, [{}], [{ path: 'file' }], [{ path: 'file', content: 0 }], Array(2).fill({ path: 'file', content: '' })],
  result: [null, {}, { ...result, exit: 1 }, { ...result, findings: [{}] }, { ...result, gains: [42] }, { ...result, outstanding: null }, { ...result, hidden: true }],
})) {
  test(`refuses an unusable ${member} at the offending vector, before checking counts`, () => {
    for (const value of [...bad, undefined]) {
      const vectors = [vector(), vector({ id: 'other', [member]: value })];
      refused(document({ vectors }), new RegExp(`vector 2 .*${member}`));
    }
  });
}

test('cannot use unsafe annotation text or extra fields to certify an Action result', () => {
  const finding = { side: 'candidate', slot: null, code: 'unexpected' };
  for (const change of [{ side: 'user' }, { slot: '::error::' }, { code: 'private\n::error::' }, { detail: 'private' }]) {
    const invalid = { ...result, status: 'INVALID', exit: 2, findings: [{ ...finding, ...change }] };
    refused(document({ vectors: [vector({ code: 2, result: invalid })] }), /vector 1 .*result/);
  }
});

test('Action inputs preserve one path and treatment literally in either report format', () => {
  const inputs = { candidate: 'two words.json', treatment: 'good' };
  assert.deepEqual(actionInputsFor(argv), inputs);
  assert.deepEqual(actionInputsFor([...argv, '--json']), inputs);
  assert.deepEqual(actionInputsFor(['check', './-run', '--treatment', 'a b']), { candidate: './-run', treatment: 'a b' });
});

for (const args of [
  [], ['--version'], ['--help'], ['record', ...argv.slice(1)], ['show', 'run'], ['check'], ['check', 'run'],
  ['check', 'run', '--treatment'], ['check', '--treatment', 'good', 'run'], ['check', ' ', '--treatment', 'x'],
  ['check', 'run', '--treatment', '\t'], ['check', 'run', '--treatment', '--json'], ['check', '-run', '--treatment', 'x'],
  [...argv, 'extra'], [...argv, '--treatment', 'good'], [...argv, '--json', '--json'], [...argv, '--json', 'false'],
  [...argv, '--strict'], [...argv, '--trust', 'x'], [...argv, '--baseline', 'b'], ['check', 'run', '--treatment=x'],
]) {
  test(`has no Action equivalent for ${JSON.stringify(args)}`, () => assert.equal(actionInputsFor(args), null));
}
