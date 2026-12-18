import { copyFileSync, cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MINI_VERSION_LINE, miniSources } from './mini-sources.mjs';
import { ROOT, scratchDirectory } from './support.mjs';

export function miniRepository(t, { sources = miniSources(), version = MINI_VERSION_LINE } = {}) {
  const root = scratchDirectory(t, 'build');
  cpSync(join(ROOT, 'build'), join(root, 'build'), { recursive: true });
  copyFileSync(join(ROOT, 'action.yml'), join(root, 'action.yml'));
  writeFileSync(join(root, 'package.json'), JSON.stringify({ version, type: 'module' }));
  mkdirSync(join(root, 'src'));
  for (const [name, text] of Object.entries(sources)) {
    writeFileSync(join(root, 'src', `${name}.mjs`), text);
  }
  return root;
}
