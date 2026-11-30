import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { readDocuments } from './documents.mjs';
import { scratchDirectory } from './support.mjs';

const ROOT_DOCUMENTS = { 'README.md': 'readme', 'CONTRIBUTING.md': 'contributing', 'SECURITY.md': 'security' };

function project(t, files) {
  const root = scratchDirectory(t, 'documents');
  for (const [path, text] of Object.entries({ ...ROOT_DOCUMENTS, ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

test('reads the three documents of the root first, then every markdown page under docs in path order, nested pages included', (t) => {
  const documents = readDocuments(project(t, { 'docs/b.md': 'b', 'docs/a/c.md': 'c', 'docs/a-b.md': 'ab' }));
  assert.deepEqual(Object.keys(documents), ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'docs/a-b.md', 'docs/a/c.md', 'docs/b.md']);
  assert.deepEqual(Object.values(documents), ['readme', 'contributing', 'security', 'ab', 'c', 'b']);
});

test('leaves out what is not a page: other file types under docs, and markdown outside docs and outside the root documents', (t) => {
  const root = project(t, { 'notes/x.md': 'x', 'CHANGELOG.md': 'log', 'docs/page.md': 'page', 'docs/hero.svg': '<svg/>', 'docs/page.md.bak': 'old' });
  assert.deepEqual(Object.keys(readDocuments(root)), ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'docs/page.md']);
});

test('refuses a project with no docs folder, so that a guard built on it cannot pass on nothing', (t) => {
  const root = scratchDirectory(t, 'documents');
  for (const [path, text] of Object.entries(ROOT_DOCUMENTS)) writeFileSync(join(root, path), text);
  assert.throws(() => readDocuments(root), { code: 'ENOENT' });
});

for (const missing of Object.keys(ROOT_DOCUMENTS)) {
  test(`refuses a project with no ${missing}`, (t) => {
    const root = project(t, { 'docs/a.md': 'a' });
    rmSync(join(root, missing));
    assert.throws(() => readDocuments(root), { code: 'ENOENT' });
  });
}
