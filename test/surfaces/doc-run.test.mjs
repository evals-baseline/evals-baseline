import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { sample, workspace } from '../support/v2.mjs';
import { ACTION_PAGE, README, manifest, real, withManifest } from './doc-fixtures.mjs';
import { docProblems } from './doc-rules.mjs';
import { ROOT, runNode, scratchDirectory } from './support.mjs';
import { fencesOf, shellBlocks } from './transcript-steps.mjs';

function commandBlocks(page, language) {
  return [...fencesOf(real.documents[page])].filter(block => block.language === language).map(block => block.lines);
}

function prepared(t, treatment) {
  const data = sample('promptfoo', 'good-again');
  data.trust.candidates[0].treatment = treatment;
  const cwd = workspace(data);
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

for (const value of ['', null]) {
  test(`a bin key without a runnable path (${JSON.stringify(value)}) cannot support the documented command`, () => {
    const changed = withManifest({ ...manifest, bin: { [manifest.name]: value } });
    assert.deepEqual(docProblems(changed), ['package.json bin evals-baseline must run src/cli.mjs']);
  });
}

function localBinary(cwd) {
  const modules = join(cwd, 'node_modules');
  const bin = join(modules, '.bin');
  mkdirSync(bin, { recursive: true });
  const pkg = join(modules, manifest.name);
  const entry = manifest.bin[manifest.name];
  assert.equal(entry, 'src/cli.mjs');
  assert.ok(manifest.files.includes('src'));
  cpSync(join(ROOT, 'src'), join(pkg, 'src'), { recursive: true });
  copyFileSync(join(ROOT, 'package.json'), join(pkg, 'package.json'));
  symlinkSync(join(pkg, entry), join(bin, manifest.name));
}

const passed = { schema: 'result/2.0', status: 'PASS', exit: 0, findings: [], gains: [], outstanding: [] };
const rejected = { ...passed, status: 'INVALID', exit: 2, findings: [{ side: 'candidate', slot: null, code: 'binding' }] };

for (const [treatment, decision] of [['prompt-b', passed], ['prompt-c', rejected]]) {
  test(`the documented package and single file commands use the launcher's receipt for ${treatment}`, t => {
    const cwd = prepared(t, treatment);
    const [, , [standalone], [version, command]] = shellBlocks(real.documents[README]);
    assert.deepEqual(shellBlocks(real.documents[ACTION_PAGE]), [[standalone]]);
    assert.equal(standalone, 'node evals-baseline.mjs check candidate.json --treatment prompt-b --json');
    assert.equal(version, './node_modules/.bin/evals-baseline --version');
    assert.equal(command, './node_modules/.bin/evals-baseline check candidate.json --treatment prompt-b --json');
    copyFileSync(join(ROOT, 'dist/evals-baseline.mjs'), join(cwd, 'evals-baseline.mjs'));
    const copy = runNode(standalone.split(' ').slice(1), { cwd });
    localBinary(cwd);
    const info = runNode(version.split(' '), { cwd });
    assert.equal(info.code, 0, info.output);
    assert.equal(info.stdout, `${manifest.version}\n`);
    assert.equal(info.stderr, '');
    const installed = runNode(command.split(' '), { cwd });
    for (const outcome of [copy, installed]) {
      assert.equal(outcome.code, decision.exit, outcome.output);
      assert.equal(outcome.stdout, `${JSON.stringify(decision)}\n`);
      assert.equal(outcome.stderr, '');
    }
  });

  test(`the protected workflow example communicates the full ${decision.status} result under the ${treatment} receipt`, t => {
    const cwd = prepared(t, treatment);
    const [yaml] = commandBlocks(ACTION_PAGE, 'yaml');
    const inputs = Object.fromEntries(yaml.flatMap(line => {
      const match = /^ {10}(candidate|treatment): (\S+)$/.exec(line);
      return match ? [[`INPUT_${match[1].toUpperCase()}`, match[2]]] : [];
    }));
    assert.deepEqual(inputs, { INPUT_CANDIDATE: 'candidate.json', INPUT_TREATMENT: 'prompt-b' });
    const output = join(scratchDirectory(t, 'runner'), 'step');
    writeFileSync(output, '');
    const action = runNode([join(ROOT, 'dist/action.mjs')], { cwd, env: { ...inputs, GITHUB_OUTPUT: output } });
    assert.equal(action.code, decision.exit, action.output);
    assert.equal(action.stderr, '');
    const expected = `status=${decision.status}\nexit-code=${decision.exit}\nresult=${JSON.stringify(decision)}\n`;
    assert.equal(readFileSync(output, 'utf8'), expected);
  });
}
