import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fixturePath } from '../../test/support/fixtures.mjs';
import { deriveControls } from './derive-controls-data.mjs';

for (const [relativePath, text] of deriveControls()) {
  const file = fixturePath(relativePath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
