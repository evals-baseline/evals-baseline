import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { FROZEN_INSTANT_VARIABLE } from '../build/lib/clock.mjs';
import { ROOT, runNode, scratchDirectory } from './surfaces/support.mjs';

const preload = join(ROOT, 'build', 'lib', 'preload-clock.mjs');
const slot = '00000000000000000000000000000001';
const findings = ['excess-loss', 'hard-breach', 'new-failure'].map((code) => ({ side: 'candidate', slot, code }));
const human = `REGRESSION (1)\n${findings.map(({ code }) => `candidate ${slot} ${code}\n`).join('')}`;
const machine = `${JSON.stringify({ schema: 'result/2.0', status: 'REGRESSION', exit: 1, findings, gains: [], outstanding: [] })}\n`;
const environments = [
  ['2026-01-01T00:00:00.000Z', 'Pacific/Kiritimati', 'ja_JP.UTF-8'],
  ['2028-12-31T23:59:59.000Z', 'America/Los_Angeles', 'en_US.UTF-8'],
];

for (const entry of ['src/cli.mjs', 'dist/evals-baseline.mjs']) {
  for (const reader of ['promptfoo', 'deepeval']) {
    test(`${entry}: the same ${reader} loss stays red across dates, locales and runner settings`, (t) => {
      const cwd = join(ROOT, 'fixtures', reader);
      const output = join(scratchDirectory(t, 'runner'), 'output');
      writeFileSync(output, 'untouched\n');
      for (const [instant, TZ, LANG] of environments) {
        const env = {
          [FROZEN_INSTANT_VARIABLE]: instant,
          TZ, LANG, LC_ALL: LANG,
          INPUT_CANDIDATE: 'run-good.json', INPUT_TREATMENT: 'good', INPUT_STRICT: 'true', GITHUB_OUTPUT: output,
        };
        const run = (...args) => runNode(['--import', preload, join(ROOT, entry), 'check', ...args], { cwd, env });
        for (const [options, expected] of [[[], human], [['--json'], machine]]) {
          const result = run('run-worse.json', '--treatment', 'worse', ...options);
          assert.equal(result.code, 1, result.output);
          assert.equal(result.stdout, expected);
          assert.equal(result.stderr, '');
        }
        assert.equal(run('run-good.json').code, 2);
        assert.equal(run('--treatment', 'good').code, 2);
        assert.equal(readFileSync(output, 'utf8'), 'untouched\n');
      }
    });
  }
}
