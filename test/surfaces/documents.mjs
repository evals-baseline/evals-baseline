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

const draft = 'docs/assertion-level-comparison.md';
const draftBullet = '- [Assertion-level comparison][assertion-level-comparison]: a proposal for a future major version,\n  not a feature of 1.x.';
const draftDefinition = `[assertion-level-comparison]: https://github.com/evals-baseline/evals-baseline/blob/HEAD/${draft}`;

const draftHeading = '**Historical draft from 1.x**, not the v2 instructions:';

function withoutLocalDraft(readme) {
  if (!readme.includes('[assertion-level-comparison]')) return readme;
  const eol = readme.includes('\r\n') ? '\r\n' : '\n';
  const bullet = draftBullet.replace('\n', eol);
  const labelled = `${draftHeading}${eol}${eol}${bullet}`;
  let text = `${eol}${readme}`;
  for (const entry of [labelled, bullet, draftDefinition]) {
    const at = text.indexOf(`${eol}${entry}`);
    const end = at + eol.length + entry.length;
    if (at < 0) continue;
    if (text.startsWith(eol, end)) text = text.slice(0, at) + text.slice(end);
    else if (end === text.length) text = text.slice(0, at + eol.length);
  }
  return text.slice(eol.length);
}

export function readDocuments(root) {
  const paths = [...ROOT_DOCUMENTS, ...pagesUnder(root, DOCS_FOLDER).filter(path => path !== draft).sort()];
  const pages = Object.fromEntries(paths.map(path => [path, readFileSync(join(root, path), 'utf8')]));
  pages['README.md'] = withoutLocalDraft(pages['README.md']);
  return pages;
}
