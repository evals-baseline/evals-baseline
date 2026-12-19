import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ids } from '../support/v2.mjs';
import { BASELINE_PAGE, README, SITUATIONS_PAGE } from './doc-constants.mjs';
import { ROOT, runNode, scratchDirectory } from './support.mjs';

const kenya = ids['KE.cap'];
const peru = ids['PE.cap'];
const losses = slot => ['excess-loss', 'hard-breach', 'new-failure'].map(code => `candidate ${slot} ${code}`);
const exchange = ['REGRESSION (1)', ...losses(peru), `gain ${kenya}`];
const clean = '{"schema":"result/2.0","status":"PASS","exit":0,"findings":[],"gains":[],"outstanding":[]}';

function example(document, suite, invocation, exit, ...output) {
  const path = suite.includes('/') ? '../../../' : '../../';
  return { document, folder: `fixtures/${suite}`, command: `node ${path}src/cli.mjs ${invocation}`, exit, output };
}

const swap = example(README, 'promptfoo/exchange', 'check candidate.json --treatment swap', 1, ...exchange);
const knownFailure = example(SITUATIONS_PAGE, 'promptfoo/exchange', 'check reference.json --treatment reference', 0, 'PASS (0)', `outstanding ${kenya}`);

export const registered = [
  swap,
  { ...knownFailure, document: README, follows: swap },
  example(BASELINE_PAGE, 'promptfoo', 'record run-good.json --treatment good', 0, 'PROPOSED'),
  example(SITUATIONS_PAGE, 'deepeval/exchange', 'check candidate.json --treatment swap', 1, ...exchange),
  knownFailure,
  example(SITUATIONS_PAGE, 'promptfoo', 'check run-worse.json --treatment worse', 1, 'REGRESSION (1)', ...losses(kenya)),
  example(SITUATIONS_PAGE, 'deepeval', 'check run-good-again.json --treatment good-again --json', 0, clean),
  example(SITUATIONS_PAGE, 'deepeval', 'check run-error-one.json --treatment error-one', 3, 'INCOMPLETE (3)',
    `candidate ${peru} unscored`, `candidate ${ids['PE.fmt']} unscored`),
  example(SITUATIONS_PAGE, 'promptfoo', 'check run-extra.json --treatment extra', 2, 'INVALID (2)', 'candidate - unexpected'),
  example(SITUATIONS_PAGE, 'deepeval', 'check run-nometric.json --treatment nometric', 3, 'INCOMPLETE (3)',
    ...['KE', 'FR', 'JP', 'PE'].map(country => `candidate ${ids[`${country}.fmt`]} missing`)),
  example(SITUATIONS_PAGE, 'promptfoo', 'check missing.json --treatment worse', 3, 'INCOMPLETE (3)', 'candidate - missing'),
  example(SITUATIONS_PAGE, 'deepeval', 'check run-worse.json --treatment other', 2, 'INVALID (2)', 'candidate - binding'),
];

function filesIn(cwd) {
  return Object.fromEntries(readdirSync(cwd).map(name => [name, readFileSync(join(cwd, name), 'utf8')]));
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function proposedPolicy(files) {
  const policy = {
    schema: 'policy/2.0',
    manifestSha256: digest(files['manifest.json']),
    referenceSha256: digest(files['run-good.json']),
    referenceTreatment: 'good',
    rules: JSON.parse(files['rules.json']),
    exceptions: [],
  };
  assert.deepEqual(policy, JSON.parse(files['policy.json']));
  return `${JSON.stringify(policy)}\n`;
}

function prepare(t, folder, report) {
  const checkout = scratchDirectory(t, 'guide');
  const cwd = join(checkout, folder);
  mkdirSync(cwd, { recursive: true });
  symlinkSync(join(ROOT, 'src'), join(checkout, 'src'), 'junction');
  const reference = folder.endsWith('/exchange') ? 'reference.json' : 'run-good.json';
  const names = new Set(['evals-trust.json', 'manifest.json', 'rules.json', 'policy.json', reference, report]);
  for (const name of names) {
    if (name !== 'missing.json') copyFileSync(join(ROOT, folder, name), join(cwd, name));
  }
  return cwd;
}

export function replay(t, { folder, command, exit, output }, previousDirectory) {
  const [, script, verb, report, ...args] = command.split(' ');
  const cwd = previousDirectory ?? prepare(t, folder, report);
  const expected = filesIn(cwd);
  if (verb === 'record') expected['policy.proposed.json'] = proposedPolicy(expected);
  const result = runNode([script, verb, report, ...args], { cwd });
  assert.equal(result.stderr, '');
  assert.equal(result.code, exit, result.output);
  assert.equal(result.stdout, `${output.join('\n')}\n`);
  assert.deepEqual(filesIn(cwd), expected);
  return cwd;
}
