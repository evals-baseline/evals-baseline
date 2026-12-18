import { cpSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { repositoryRoot } from './fixtures.mjs';
import { readSource } from './source.mjs';

export const makeScratch = () => mkdtempSync(join(tmpdir(), 'evals-baseline-mutation-'));

export function applyEdits(source, edits, label) {
  let changed = source;
  for (const [from, to] of edits) {
    const found = changed.split(from).length - 1;
    if (found !== 1) {
      throw new Error(`${label}: ${JSON.stringify(from)} occurs ${found} times in the source, not once`);
    }
    if (from === to) throw new Error(`${label}: unchanged snippet`);
    changed = changed.replace(from, () => to);
  }
  if (changed === source) throw new Error(`${label}: unchanged module`);
  return changed;
}

export async function loadMutant(scratch, { module, edits, id }) {
  const changed = applyEdits(readSource(module), edits, id);
  const directory = join(scratch, id);
  cpSync(join(repositoryRoot, 'src'), directory, { recursive: true });
  writeFileSync(join(directory, `${module}.mjs`), changed);
  const { command } = await import(pathToFileURL(join(directory, 'command.mjs')).href);
  return command;
}
