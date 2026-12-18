import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { actionOutput } from '../../build/entries/action-lib.mjs';
import { ROOT, runNode, scratchDirectory } from './support.mjs';

const entry = 'build/entries/action-lib.mjs';
const main = 'build/entries/action-main.mjs';
const missing = Array.from({ length: 11 }, (_, i) => ({
  side: 'candidate', slot: (i + 1).toString(16).padStart(32, '0'), code: 'missing',
}));
const errors = missing.slice(0, 10).map(finding => `::error::candidate ${finding.slot} missing\n`).join('');
const notice = '::notice::Additional findings omitted. See the result output.\n';

function decision(findings) {
  return { schema: 'result/2.0', status: 'INCOMPLETE', exit: 3, findings, gains: [], outstanding: [] };
}

function isolatedEntries(t) {
  const root = scratchDirectory(t, 'action-entries');
  cpSync(join(ROOT, 'src'), join(root, 'src'), { recursive: true });
  mkdirSync(join(root, 'build', 'entries'), { recursive: true });
  return root;
}

function plant(root, file, marker, replacement) {
  const original = readFileSync(join(ROOT, file), 'utf8');
  const changed = original.replace(marker, replacement);
  assert.notEqual(changed, original, `no mutation at ${marker}`);
  writeFileSync(join(root, file), changed);
}

function assertBoundary(format) {
  const ten = decision(missing.slice(0, 10));
  const eleven = decision(missing);
  assert.equal(format(ten, 3).stdout, errors, 'exactly ten error commands');
  const overflow = format(eleven, 3);
  assert.equal(overflow.stdout, errors + notice, 'exactly one overflow notice');
  assert.equal(overflow.exit, 3);
  assert.equal(overflow.output, `status=INCOMPLETE\nexit-code=3\nresult=${JSON.stringify(eleven)}\n`);
}

test('ten errors fill the annotation budget exactly and only the eleventh triggers a notice', () => {
  assertBoundary(actionOutput);
});

for (const [defect, marker, replacement, failure] of [
  ['warning severity', '::error::', '::warning::', 'exactly ten error commands'],
  ['early truncation', 'actionAnnotationLimit = 10', 'actionAnnotationLimit = 9', 'exactly ten error commands'],
  ['late truncation', 'actionAnnotationLimit = 10', 'actionAnnotationLimit = 11', 'exactly one overflow notice'],
  ['early notice', 'findings.length > actionAnnotationLimit', 'findings.length >= actionAnnotationLimit', 'exactly ten error commands'],
  ['missing notice', 'findings.length > actionAnnotationLimit', 'false', 'exactly one overflow notice'],
]) {
  test(`the annotation boundary detects ${defect}`, async t => {
    assertBoundary(actionOutput);
    const root = isolatedEntries(t);
    plant(root, entry, marker, replacement);
    const changed = await import(pathToFileURL(join(root, entry)));
    assert.throws(() => assertBoundary(changed.actionOutput), error => {
      assert.ok(error instanceof assert.AssertionError);
      return error.message.includes(failure);
    });
  });
}

test('the runner refuses a missing or inconsistent engine decision before emitting any of its fields', t => {
  const root = isolatedEntries(t);
  cpSync(join(ROOT, entry), join(root, entry));
  const output = join(root, 'out');
  const env = { INPUT_CANDIDATE: 'candidate.json', INPUT_TREATMENT: 'worse', GITHUB_OUTPUT: output };
  writeFileSync(output, 'prior=value\n');
  for (const value of ['undefined', JSON.stringify({ ...decision(missing), status: 'PASS', exit: 0, detail: 'private\n::notice::hidden' })]) {
    plant(root, main, 'check(candidate, treatment)', value);
    const run = runNode([join(root, main)], { cwd: root, env });
    assert.equal(run.code, 2);
    assert.equal(run.stdout, '::error::Invalid Action input or result.\n');
    assert.equal(run.stderr, '');
    assert.equal(readFileSync(output, 'utf8'), 'prior=value\n');
  }
});
