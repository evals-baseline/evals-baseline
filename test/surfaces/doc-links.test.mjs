import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anchorsOf, linkProblems, orphanProblems, publicReadmeProblems, slugOf } from './doc-links.mjs';
import { real } from './doc-fixtures.mjs';

const ROOT_URL = 'https://github.com/evals-baseline/evals-baseline/blob/HEAD';
const missingOnDisk = () => false;
const onDisk = (...paths) => (path) => paths.includes(path);

const NOTES = ['# Notes', '', '## Setting up', '', '## What `--json` changes', '', '## Example', '', '## Example', ''].join('\n');
const documents = (readme, others = {}) => ({ 'README.md': readme, 'docs/notes.md': NOTES, ...others });
const problemsIn = (readme, others, exists = missingOnDisk) => linkProblems(documents(readme, others), exists);

test('finds no problem in the links of the documents of this repository, and finds links to check', () => {
  assert.deepEqual(linkProblems(real.documents), []);
  assert.deepEqual(orphanProblems(real.documents), []);
  assert.deepEqual(publicReadmeProblems(real.documents), []);
  for (const name of ['docs/baseline.md', 'docs/github-action.md', 'docs/situations.md', 'docs/exit-codes.md',
    'docs/reading-a-report.md', 'docs/why-a-baseline.md', 'SECURITY.md', 'CONTRIBUTING.md']) {
    assert.ok(Object.hasOwn(real.documents, name), name);
  }
});

test('makes the anchor the way GitHub does: lower case, punctuation dropped, hyphens kept, one hyphen per space', () => {
  assert.equal(slugOf('Same average, different failure'), 'same-average-different-failure');
  assert.equal(slugOf('What `--json` changes'), 'what---json-changes');
  assert.equal(slugOf('A record: would it change? (no)'), 'a-record-would-it-change-no');
  assert.equal(slugOf('See [the page](x.md) now'), 'see-the-page-now');
});

test('numbers the anchors of headings that repeat, and reads no heading inside a fenced block', () => {
  const text = ['## Example', '', '## Example', '', '```sh', '# not a heading', '```', '', '## Example'].join('\n');
  assert.deepEqual([...anchorsOf(text)], ['example', 'example-1', 'example-2']);
});

test('goes red on a relative link to a page that does not exist', () => {
  assert.deepEqual(problemsIn('[x](docs/gone.md)'), ['README.md links to docs/gone.md, and docs/gone.md does not exist']);
});

test('goes red on a relative link, from a page in docs, that climbs out of it to a page that does not exist', () => {
  const others = { 'docs/a.md': '[x](../nothing.md)' };
  assert.deepEqual(problemsIn('fine', others), ['docs/a.md links to ../nothing.md, and nothing.md does not exist']);
});

test('goes red on a link that leaves the repository', () => {
  assert.deepEqual(problemsIn('[x](../outside.md)'), ['README.md links to ../outside.md, and it leaves the repository']);
});

test('goes red on a link to an anchor that the page does not have', () => {
  assert.deepEqual(problemsIn('[x](docs/notes.md#missing)'), ['README.md links to docs/notes.md#missing, and docs/notes.md has no heading with the anchor #missing']);
});

test('goes red on a link to an anchor of the same page that the page does not have', () => {
  assert.deepEqual(problemsIn('# Top\n\n[x](#missing)'), ['README.md links to #missing, and README.md has no heading with the anchor #missing']);
});

test('goes red on an absolute link to a repository page that does not exist, and on one with a wrong anchor', () => {
  assert.deepEqual(problemsIn(`[x](${ROOT_URL}/docs/gone.md)`), [`README.md links to ${ROOT_URL}/docs/gone.md, and docs/gone.md does not exist`]);
  assert.deepEqual(problemsIn(`[x](${ROOT_URL}/docs/notes.md#wrong)`), [`README.md links to ${ROOT_URL}/docs/notes.md#wrong, and docs/notes.md has no heading with the anchor #wrong`]);
});

test('goes red on a link that gives an anchor to a file that is not a markdown page', () => {
  assert.deepEqual(problemsIn('[x](LICENSE#top)', {}, onDisk('LICENSE')), ['README.md links to LICENSE#top, and LICENSE is not a markdown page, so it has no anchors']);
});

test('goes red on a link reference that no definition answers, and compares keys without case or spacing', () => {
  assert.deepEqual(problemsIn('[x][nowhere]'), ['README.md uses the link reference [nowhere] and defines none']);
  assert.deepEqual(problemsIn('[x][Some  Key]\n\n[some key]: docs/notes.md'), []);
});

test('goes red on a link that a definition gives, when that definition names a page that does not exist', () => {
  assert.deepEqual(problemsIn('[x][gone]\n\n[gone]: docs/gone.md'), ['README.md links to docs/gone.md, and docs/gone.md does not exist']);
});

test('reads a link whose text runs over two lines', () => {
  assert.deepEqual(problemsIn('[the page that\nhas a long name](docs/gone.md)'), ['README.md links to docs/gone.md, and docs/gone.md does not exist']);
});

for (const [name, link] of [
  ['a relative link to a page', '[x](docs/notes.md)'],
  ['an anchor of a page', '[x](docs/notes.md#setting-up)'],
  ['an anchor made from a heading with code in it', '[x](docs/notes.md#what---json-changes)'],
  ['the numbered anchor of a repeated heading', '[x](docs/notes.md#example-1)'],
  ['an absolute link to a page and an anchor', `[x](${ROOT_URL}/docs/notes.md#setting-up)`],
  ['an anchor of the same page', '# Top\n\n[x](#top)'],
  ['a link to a file on disk that is not a page', '[x](LICENSE)'],
  ['an address on another site', '[x](https://example.com/gone.md#nowhere)'],
  ['an address of the repository that is not a file', '[x](https://github.com/evals-baseline/evals-baseline/issues)'],
  ['a mail address', '[x](mailto:someone@example.com)'],
  ['a link in a fenced block', '```markdown\n[x](docs/gone.md)\n```'],
  ['a link in a code span', 'Write `[x](docs/gone.md)` like this.'],
  ['a link whose text is a code span', '[`x`](docs/notes.md)'],
  ['an image on disk', '![x](LICENSE)'],
]) {
  test(`stays green on ${name}`, () => {
    assert.deepEqual(problemsIn(link, {}, onDisk('LICENSE')), []);
  });
}

test('goes red on a page under docs that the README does not link', () => {
  assert.deepEqual(orphanProblems(documents('nothing here')), ['docs/notes.md is not linked from README.md']);
});

test('counts a link through a definition that a link uses, and not a definition that nothing uses', () => {
  assert.deepEqual(orphanProblems(documents('[x][notes]\n\n[notes]: docs/notes.md')), []);
  assert.deepEqual(orphanProblems(documents('[notes]: docs/notes.md')), ['docs/notes.md is not linked from README.md']);
});

test('does not count a link from another page, because a stranger starts at the README', () => {
  const others = { 'docs/a.md': '[x](notes.md)' };
  assert.deepEqual(orphanProblems(documents('[x](docs/a.md)', others)), ['docs/notes.md is not linked from README.md']);
});

test('counts an absolute link to the page, which is how the README reaches it on npm', () => {
  assert.deepEqual(orphanProblems(documents(`[x](${ROOT_URL}/docs/notes.md)`)), []);
});

test('a relative guide link breaks on npm even beside a second correct link to the same page', () => {
  const links = documents(`[x](${ROOT_URL}/docs/notes.md)\n[x][guide]\n\n[guide]: docs/notes.md#setting-up`);
  assert.deepEqual(publicReadmeProblems(links), ['README.md needs a public repository link for docs/notes.md#setting-up']);
});

test('a code sample or text resembling an address cannot replace a public link', () => {
  const links = documents(`\`[x](${ROOT_URL}/docs/notes.md)\` ${ROOT_URL}/docs/notes.md`);
  assert.deepEqual(orphanProblems(links), ['docs/notes.md is not linked from README.md']);
});

test('a missing security or contributing link leaves the corresponding policy unreachable on npm', () => {
  const links = documents(`[x](${ROOT_URL}/docs/notes.md)`, { 'SECURITY.md': 's', 'CONTRIBUTING.md': 'c' });
  assert.deepEqual(orphanProblems(links), ['SECURITY.md is not linked from README.md', 'CONTRIBUTING.md is not linked from README.md']);
});

for (const path of ['HANDOFF.md', 'docs/assertion-level-comparison.md', '.agents/openspec/specs/reporting/spec.md']) {
  test(`a local ${path} does not make a new public dependency on it valid`, () => {
    assert.deepEqual(problemsIn(`[x](${ROOT_URL}/${path})`, {}, onDisk(path)),
      [`README.md links to ${ROOT_URL}/${path}, and ${path} is not a public file`]);
  });
}
