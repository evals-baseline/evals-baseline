import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function inWorkspace(files, exercise, writes) {
  const previous = process.cwd();
  const directory = mkdtempSync(join(tmpdir(), 'evals-specimen-'));
  try {
    process.chdir(directory);
    for (const [path, bytes] of Object.entries(files)) writeFileSync(path, bytes);
    exercise();
    const final = writes ? { ...files, ...writes } : files;
    assert.deepEqual(readdirSync(directory).sort(), Object.keys(final).sort());
    for (const [path, bytes] of Object.entries(final)) {
      assert.deepEqual(readFileSync(path), Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes), path);
    }
  } finally {
    process.chdir(previous);
    rmSync(directory, { recursive: true, force: true });
  }
}

export function expectCheck(command, argv, expected) {
  const { status, exit, findings, gains, outstanding } = expected;
  const lines = [
    `${status} (${exit})`,
    ...findings.map(({ side, slot, code }) => `${side} ${slot ?? '-'} ${code}`),
    ...gains.map(id => `gain ${id}`),
    ...outstanding.map(id => `outstanding ${id}`),
  ];
  assert.deepEqual(command(argv), { stdout: `${lines.join('\n')}\n`, stderr: '', exit });
  assert.deepEqual(command([...argv, '--json']), { stdout: `${JSON.stringify(expected)}\n`, stderr: '', exit });
}

export function specimenIndexText(rows) {
  return `[\n${rows.map(row => `  ${JSON.stringify(row)}`).join(',\n')}\n]\n`;
}
