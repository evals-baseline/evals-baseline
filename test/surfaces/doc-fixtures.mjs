import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SOURCE_SET } from '../../build/lib/layout.mjs';
import { README } from './doc-constants.mjs';
import { readDocuments } from './documents.mjs';
import { ROOT } from './support.mjs';

export { ACTION_PAGE, CONTRIBUTING, README, REPORT_PAGE, SECURITY } from './doc-constants.mjs';

const read = (name) => readFileSync(join(ROOT, name), 'utf8');

const FINDING_ID = /(?:\bid: |\bkeyed\()'([a-z]+(?:-[a-z]+)+)'/g;
const printedFindingIds = () =>
  [...new Set(SOURCE_SET.flatMap((name) => [...read(`src/${name}.mjs`).matchAll(FINDING_ID)].map(([, id]) => id)))].sort();

export const real = {
  documents: readDocuments(ROOT),
  actionYml: read('action.yml'),
  packageJson: read('package.json'),
  findingIds: printedFindingIds(),
};

export const manifest = JSON.parse(real.packageJson);
export const withManifest = (changed) => ({ ...real, packageJson: JSON.stringify(changed) });
export const withoutField = (field) => withManifest(Object.fromEntries(Object.entries(manifest).filter(([key]) => key !== field)));
export const withDocument = (document, text) => ({ ...real, documents: { ...real.documents, [document]: text } });
export const withoutDocument = (path) => ({ ...real, documents: Object.fromEntries(Object.entries(real.documents).filter(([key]) => key !== path)) });

export function planted(document, from, to) {
  const count = real.documents[document].split(from).length - 1;
  assert.equal(count, 1, `${JSON.stringify(from)} occurs ${count} times in ${document}, so the specimen would plant nothing or too much`);
  return withDocument(document, real.documents[document].replace(from, to));
}

export const everywhere = (document, from, to) => {
  assert.ok(real.documents[document].includes(from), `${JSON.stringify(from)} is not in ${document}, so the specimen would plant nothing`);
  return withDocument(document, real.documents[document].split(from).join(to));
};

export const without = (document, text) => planted(document, text, '');
export const appended = (document, text) => withDocument(document, `${real.documents[document]}\n${text}\n`);
export const prepended = (document, text) => withDocument(document, `${text}\n\n${real.documents[document]}`);

export const lineStarting = (document, prefix) => {
  const found = real.documents[document].split('\n').filter((line) => line.startsWith(prefix));
  assert.equal(found.length, 1, `${found.length} lines of ${document} start with ${JSON.stringify(prefix)}`);
  return found[0];
};

export const withFence = (lines) => appended(README, `\`\`\`text\n${lines.join('\n')}\n\`\`\``);
