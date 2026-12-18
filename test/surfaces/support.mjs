import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export function scratchDirectory(test, label) {
  const directory = mkdtempSync(join(tmpdir(), `evals-baseline-${label}-`));
  test.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

export function runNode(args, { cwd = ROOT, env = { PATH: process.env.PATH } } = {}) {
  const result = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8', timeout: 30000 });
  if (result.error) throw result.error;
  return { code: result.status, stdout: result.stdout, stderr: result.stderr, output: `${result.stdout}${result.stderr}` };
}

const tail = (output) => output.trim().split('\n').slice(-6).join(' | ');

export function proveWithSpecimen({ run, plant, token }) {
  const pristine = run();
  if (pristine.code !== 0) return { ok: false, reason: `already red on the pristine copy: ${tail(pristine.output)}` };
  if (pristine.output.includes(token)) {
    return { ok: false, reason: `already prints "${token}" on the pristine copy, so the token proves nothing` };
  }
  const restore = plant();
  let planted;
  try {
    planted = run();
  } finally {
    restore();
  }
  if (planted.code === 0) return { ok: false, reason: 'stayed green on the specimen' };
  if (!planted.output.includes(token)) return { ok: false, reason: `went red for the wrong reason: ${tail(planted.output)}` };
  return { ok: true, reason: `red on the specimen (${token}), green without it` };
}

