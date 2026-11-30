import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT_DOCUMENTS = ['README.md', 'CONTRIBUTING.md', 'SECURITY.md'];
const DOCS_FOLDER = 'docs';

function pagesUnder(root, folder) {
  return readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return pagesUnder(root, path);
    return entry.name.endsWith('.md') ? [path] : [];
  });
}

export function readDocuments(root) {
  const paths = [...ROOT_DOCUMENTS, ...pagesUnder(root, DOCS_FOLDER).sort()];
  return Object.fromEntries(paths.map((path) => [path, readFileSync(join(root, path), 'utf8')]));
}
