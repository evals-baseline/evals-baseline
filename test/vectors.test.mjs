import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseVectors } from '../build/lib/vectors.mjs';
import { repositoryRoot } from './support/fixtures.mjs';
import { ids } from './support/v2.mjs';
import { expectedIds, vectorProblems } from './support/vector-run.mjs';
import { vectorDocument, vectorText } from './support/vectors.mjs';

const text = readFileSync(join(repositoryRoot, 'fixtures', 'vectors.json'), 'utf8');
const corpus = JSON.parse(text);
const byId = id => corpus.vectors.find(vector => vector.id === id);
const bytes = (vector, name) => corpus.files[vector.files[name]];
const sha256 = value => createHash('sha256').update(value).digest('hex');
const readers = ['promptfoo', 'deepeval'];

test('the offline generator reproduces the checked-in 2.0 corpus byte for byte', () => {
  const generated = vectorDocument();
  assert.equal(corpus.specification, '2.0');
  assert.equal(sha256(text), sha256(vectorText(generated)));
  assert.deepEqual(parseVectors(text), generated);
  assert.match(corpus.about.join(' '), /node fixtures\/suites\/derive-vectors\.mjs/);
  assert.match(corpus.about.join(' '), /null.*absent/);
});

test('every case has independent expectations, in order, with checks counted once across report formats', () => {
  assert.deepEqual(corpus.vectors.map(v => v.id), expectedIds);
  assert.deepEqual(corpus.counts, {
    vectors: 59, readerCases: 23, byReader: { promptfoo: 11, deepeval: 12 },
    runs: { package: 59, copy: 59, action: 41 },
  });
});

for (const vector of corpus.vectors) {
  test(`${vector.id}: literal invocation, decision, streams and effects agree with the independent case`, () => {
    assert.deepEqual(vectorProblems(vector, corpus.files), []);
    assert.ok(existsSync(join(repositoryRoot, vector.dir)));
  });
}

test('the sorted pool stores each referenced byte string once and preserves unedited fixture bytes', () => {
  const keys = new Set(corpus.vectors.flatMap(v => Object.values(v.files)).filter(key => key !== null));
  assert.deepEqual(Object.keys(corpus.files), [...keys].sort());
  assert.equal(new Set(Object.values(corpus.files)).size, keys.size);
  for (const key of keys) {
    if (key.startsWith('derived/')) continue;
    assert.equal(sha256(corpus.files[key]), sha256(readFileSync(join(repositoryRoot, key))), key);
  }
});

for (const reader of readers) {
  const get = label => byId(`${reader}-${label}`);
  test(`${reader}: missing and empty differ, binding uses exact bytes, hostility is real and never printed`, () => {
    const absent = get('absent-json');
    const empty = get('empty-json');
    const changed = get('reformatted-json');
    const worse = get('worse-json');
    assert.equal(absent.files[absent.argv[1]], null);
    assert.equal(bytes(empty, empty.argv[1]), '');
    assert.equal(bytes(changed, changed.argv[1]), `${bytes(worse, worse.argv[1])}\n`);
    for (const format of ['json', 'human']) {
      const hostile = get(`hostile-${format}`);
      const native = JSON.parse(bytes(hostile, hostile.argv[1]));
      const payload = reader === 'promptfoo' ? native.results.results[0].response.output : native.testCases[0].actualOutput;
      assert.match(payload, /%0A.*\r\n::error::/);
      assert.ok(payload.includes('\u001b') && payload.includes('\u202e'));
      assert.doesNotMatch(hostile.stdout + hostile.stderr, /::error::|private|\u001b|\u202e/);
      assert.deepEqual(hostile.result, worse.result);
    }
  });

  test(`${reader}: a missing approval alone removes the same exchange's performance claims`, () => {
    const valid = get('exchange-json');
    const invalid = get('unapproved-json');
    const trust = JSON.parse(bytes(valid, 'evals-trust.json'));
    assert.deepEqual(trust.approvals.map(a => a.id), [ids['KE.cap']]);
    assert.deepEqual(JSON.parse(bytes(invalid, 'evals-trust.json')), { ...trust, approvals: [] });
    for (const name of ['reference.json', 'candidate.json', 'manifest.json', 'policy.json']) {
      assert.equal(valid.files[name], invalid.files[name]);
    }
    assert.deepEqual(get('approved-json').result.outstanding, [ids['KE.cap']]);
  });

  test(`${reader}: record binds the selected bytes and does not install or overwrite a proposal`, () => {
    const recorded = get('record');
    const proposal = JSON.parse(recorded.writes[0].content);
    assert.equal(proposal.manifestSha256, sha256(bytes(recorded, 'manifest.json')));
    assert.equal(proposal.referenceSha256, sha256(bytes(recorded, 'run-good.json')));
    assert.deepEqual(proposal.rules, JSON.parse(bytes(recorded, 'rules.json')));
    assert.deepEqual(proposal.exceptions, []);
    assert.notEqual(bytes(get('existing'), 'policy.proposed.json'), recorded.writes[0].content);
    assert.equal(get('missing-rules').files['rules.json'], null);
    for (const label of ['record', 'existing', 'missing-rules']) {
      for (const name of ['policy.json', 'evals-trust.json']) assert.ok(bytes(get(label), name));
    }
  });
}

const invisible = /[\x7f-\xa0\u061c\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/u;

test('serialization escapes control, line and direction characters but preserves their neighbours and input bytes', () => {
  const visible = String.fromCharCode(0xa1, 0x61b, 0x61d, 0x2010, 0x2027, 0x2030);
  const controls = '\x7f\x80\x9f\xa0\u061c\u200b\u200d\u200f\u2028\u2029\u202e\u202f\u2060\u2065\u206a\u206f\ufeff';
  const input = { value: `${visible}${controls}\r\n\t\u0000` };
  const serialized = vectorText(input);
  assert.ok(serialized.includes(visible));
  assert.doesNotMatch(serialized, invisible);
  assert.deepEqual(JSON.parse(serialized), input);
  assert.doesNotMatch(text, invisible);
});

for (const [field, id, mutate] of [
  ['id', 'promptfoo-worse-json', v => { v.id = 'unreviewed'; }],
  ['result', 'deepeval-worse-json', v => { v.result.findings.pop(); }],
  ['result', 'promptfoo-exchange-json', v => { v.result.gains = []; }],
  ['result', 'promptfoo-approved-json', v => { v.result.outstanding = []; }],
  ['stdout', 'deepeval-extra-human', v => { v.stdout = v.stdout.trimEnd(); }],
  ['stderr', 'usage-show', v => { v.stderr = ''; }],
  ['code', 'promptfoo-absent-human', v => { v.code = 2; }],
  ['argv', 'promptfoo-good-json', v => { v.argv[3] = 'worse'; }],
  ['now', 'deepeval-error-one-json', v => { v.now = '2020-01-01T12:00:00.000Z'; }],
  ['covers', 'deepeval-mixed-json', v => { v.covers = ['pass']; }],
  ['writes', 'deepeval-record', v => { v.writes = []; }],
  ['writes', 'promptfoo-record', v => { v.writes[0].content += ' '; }],
  ['writes', 'promptfoo-existing', v => { v.writes = byId('promptfoo-record').writes; }],
]) {
  test(`the handwritten oracle detects drift in ${field} for ${id}`, () => {
    const vector = structuredClone(byId(id));
    mutate(vector);
    assert.notDeepEqual(vector, byId(id));
    assert.ok(vectorProblems(vector, corpus.files).includes(field));
  });
}

test('a missing pool entry, wrong native bytes and a substituted receipt are not self-certifying', () => {
  const vector = byId('promptfoo-worse-human');
  for (const value of [undefined, `${bytes(vector, vector.argv[1])}\n`]) {
    assert.ok(vectorProblems(vector, { ...corpus.files, [vector.files[vector.argv[1]]]: value }).includes('files'));
  }
  const altered = { ...vector.files, 'evals-trust.json': byId('promptfoo-hostile-human').files['evals-trust.json'] };
  assert.ok(vectorProblems({ ...vector, files: altered }, corpus.files).includes('files'));
});
