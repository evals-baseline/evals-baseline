import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { sha256 } from '../src/digest.mjs';
import { readBytes } from '../src/files.mjs';
import { CONTROL_LIMIT, RUN_LIMIT, decode } from '../src/json.mjs';

function directory(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'evals-inputs-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

test('digest covers all raw bytes, including otherwise insignificant whitespace', () => {
  assert.equal(sha256(Buffer.from('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.notEqual(sha256(Buffer.from('1')), sha256(Buffer.from('1\n')));
});

test('a path change cannot replace a captured file between verification and extraction', t => {
  const path = join(directory(t), 'report.json');
  const original = Buffer.from(' {"score":1.00000000000000001}\n');
  writeFileSync(path, original);
  const snapshot = readBytes(path, RUN_LIMIT);
  writeFileSync(path, '{"score":0}');
  assert.equal(sha256(snapshot), sha256(original));
  assert.equal(decode(snapshot, RUN_LIMIT).score.raw, '1.00000000000000001');
});

for (const limit of [CONTROL_LIMIT, RUN_LIMIT]) {
  test(`regular files stop at ${limit} bytes without truncation`, t => {
    const path = join(directory(t), 'report.json');
    const bytes = Buffer.alloc(limit + 1, 0x20);
    bytes[limit - 1] = 0x31;
    writeFileSync(path, bytes.subarray(0, limit));
    assert.equal(decode(readBytes(path, limit), limit).raw, '1');
    writeFileSync(path, bytes);
    assert.throws(() => readBytes(path, limit), { code: 'limit' });
  });
}

test('missing files are distinct from nonregular files and remote operands', t => {
  const cwd = directory(t);
  const path = join(cwd, 'private.json');
  assert.throws(() => readBytes(path, RUN_LIMIT), error => error.code === 'missing' && !error.message.includes(path));
  for (const operand of [cwd, 'https://example.invalid/report', 'file:///report', '//host/share', '\\\\host\\share']) {
    assert.throws(() => readBytes(operand, RUN_LIMIT), { code: 'invalid' });
  }
});

test('a symlink is not itself a regular file', t => {
  const cwd = directory(t);
  writeFileSync(join(cwd, 'target'), 'true');
  const alias = join(cwd, 'link');
  symlinkSync('target', alias);
  assert.throws(() => readBytes(alias, RUN_LIMIT), { code: 'invalid' });
});

const proposalName = 'policy.proposed.json';
const modulePath = new URL('../src/files.mjs', import.meta.url).href;
const publish = `import { writeProposal } from ${JSON.stringify(modulePath)};
try { writeProposal(process.argv[1]); }
catch (error) { process.exitCode = error.code === 'invalid' ? 2 : 1; }`;

async function propose(cwd, text) {
  const args = ['--input-type=module', '-e', publish, text];
  try {
    await promisify(execFile)(process.execPath, args, { cwd, env: {}, timeout: 5000 });
    return 0;
  } catch (error) {
    return error.code;
  }
}

test('competing publishers leave exactly the winning complete bytes and reject stale proposals', async t => {
  const cwd = directory(t);
  const texts = ['{"first":true}\n', '{"second":true}\n'];
  const exits = await Promise.all(texts.map(text => propose(cwd, text)));
  assert.deepEqual(exits.toSorted(), [0, 2]);
  const winner = texts[exits.indexOf(0)];
  const path = join(cwd, proposalName);
  assert.equal(readFileSync(path, 'utf8'), winner);
  assert.equal(await propose(cwd, winner), 2);
  assert.equal(readFileSync(path, 'utf8'), winner);
  assert.deepEqual(readdirSync(cwd), [proposalName]);
});

test('over-budget proposal text leaves no file even when the character count fits', async t => {
  const cwd = directory(t);
  const script = `import { writeProposal } from ${JSON.stringify(modulePath)};
  try { writeProposal(JSON.stringify('é'.repeat(524_288))); }
  catch (error) { process.exitCode = error.code === 'limit' ? 2 : 1; }`;
  const command = promisify(execFile)(process.execPath, ['--input-type=module', '-e', script], { cwd, env: {}, timeout: 5000 });
  await assert.rejects(command, { code: 2 });
  assert.deepEqual(readdirSync(cwd), []);
});

for (const exists of [true, false]) {
  test(`exclusive publication rejects a ${exists ? 'live' : 'dangling'} symlink without touching its target`, async t => {
    const cwd = directory(t);
    const link = join(cwd, proposalName);
    const target = join(cwd, 'policy.json');
    if (exists) writeFileSync(target, 'active');
    symlinkSync('policy.json', link);
    assert.equal(await propose(cwd, '{}\n'), 2);
    assert.equal(readlinkSync(link), 'policy.json');
    if (exists) assert.equal(readFileSync(target, 'utf8'), 'active');
    assert.deepEqual(readdirSync(cwd).sort(), exists ? ['policy.json', proposalName] : [proposalName]);
  });
}
