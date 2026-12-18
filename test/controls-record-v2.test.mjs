import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { numeric } from './support/decision-samples.mjs';
import { workspace } from './support/v2.mjs';

const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));

function prepare(t) {
  const data = numeric('deepeval', 'H', ['0.70', false], ['0.70', false], {
    bound: { min: JSON.rawJSON('0.600000000000000000001') },
    allowedLoss: JSON.rawJSON('2.0000e4'),
  });
  const cwd = workspace(data);
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const file = name => join(cwd, name);
  const reference = data.trust.referenceFile;
  const rules = data.policy.rules;
  writeFileSync(file('rules.json'), JSON.stringify(rules));
  const run = () => spawnSync(process.execPath, [cli, 'record', reference, '--treatment', 'new-review'], {
    cwd, env: {}, encoding: 'utf8', timeout: 5000,
  });
  return { file, reference, rules, run };
}

test('record binds original bytes, preserves decimal spelling and proposes no waiver even for a failed reference', t => {
  const { file, reference, rules, run } = prepare(t);
  appendFileSync(file('manifest.json'), '\n');
  appendFileSync(file(reference), ' ');
  rmSync(file('evals-trust.json'));
  const installed = readFileSync(file('policy.json'));
  const hash = name => createHash('sha256').update(readFileSync(file(name))).digest('hex');
  const proposal = {
    schema: 'policy/2.0', manifestSha256: hash('manifest.json'), referenceSha256: hash(reference),
    referenceTreatment: 'new-review', rules, exceptions: [],
  };
  const child = run();
  assert.equal(child.status, 0);
  assert.equal(child.stdout, 'PROPOSED\n');
  assert.equal(child.stderr, '');
  assert.equal(readFileSync(file('policy.proposed.json'), 'utf8'), `${JSON.stringify(proposal)}\n`);
  assert.deepEqual(readFileSync(file('policy.json')), installed);
  assert.equal(hash(reference), proposal.referenceSha256);
});

test('record refuses a proposal beyond the control limit even if every input fits', t => {
  const { file, rules, run } = prepare(t);
  const rule = { ...rules[0], unit: '' };
  const limit = 1_048_576;
  rule.unit = 'u'.repeat(limit - Buffer.byteLength(JSON.stringify([rule])));
  writeFileSync(file('rules.json'), JSON.stringify([rule]));
  const child = run();
  assert.equal(child.status, 2);
  assert.equal(existsSync(file('policy.proposed.json')), false);
});

test('record never replaces an existing proposal or accepts an oversized native reference', t => {
  const { file, reference, run } = prepare(t);
  const proposal = file('policy.proposed.json');
  writeFileSync(proposal, 'pending review');
  assert.equal(run().status, 2);
  assert.equal(readFileSync(proposal, 'utf8'), 'pending review');
  rmSync(proposal);
  writeFileSync(file(reference), `0${' '.repeat(8_388_608)}`);
  assert.equal(run().status, 2);
  assert.equal(existsSync(proposal), false);
});

test('record refuses bad exact allowances, duplicate decoded keys and invalid references before creation', t => {
  const { file, reference, rules, run } = prepare(t);
  for (const [name, contents] of [
    ['rules.json', JSON.stringify([{ ...rules[0], allowedLoss: JSON.rawJSON('20000.000000000000001') }])],
    ['rules.json', '[]'],
    [reference, '{"id":1,"\\u0069d":2}'],
    [reference, 'invalid reference'],
  ]) {
    writeFileSync(file('rules.json'), JSON.stringify(rules));
    writeFileSync(file(name), contents);
    const child = run();
    assert.equal(child.status, 2);
    assert.equal(child.stdout, '');
    assert.doesNotMatch(child.stderr, /PROPOSED|invalid reference|rules\.json/);
    assert.equal(existsSync(file('policy.proposed.json')), false);
  }
});
