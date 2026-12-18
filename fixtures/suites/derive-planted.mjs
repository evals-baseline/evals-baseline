import { mkdirSync, writeFileSync } from 'node:fs';
import { fixturePath } from '../../test/support/fixtures.mjs';
import { plantedIndexText } from '../../test/support/planted.mjs';

for (const reader of ['promptfoo', 'deepeval']) {
  const text = plantedIndexText(reader);
  mkdirSync(fixturePath(reader, 'planted'), { recursive: true });
  writeFileSync(fixturePath(reader, 'planted', 'manifest.json'), text);
}
