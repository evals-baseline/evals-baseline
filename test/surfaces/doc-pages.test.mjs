import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPECIFICATION_ADDRESS } from './doc-constants.mjs';
import { docProblems } from './doc-rules.mjs';
import { appended, real } from './doc-fixtures.mjs';

const pages = Object.keys(real.documents).filter((path) => path.startsWith('docs/'));
const STRAY_ADDRESS = 'https://meshin.co/resources/evals-baseline/';

test('holds the documents of this repository to the rules through at least the six pages under docs', () => {
  assert.ok(pages.length >= 6, `only ${pages.length} pages were found under docs, and a rule that reads fewer proves nothing`);
});

for (const page of pages) {
  test(`goes red on a leftover marker in ${page}`, () => {
    assert.deepEqual(docProblems(appended(page, 'Left over: TODO')), [`${page} holds a leftover marker: TODO`]);
  });

  test(`goes red on an address of meshin.co in ${page} that is not the specification's, and accepts the specification's`, () => {
    assert.deepEqual(docProblems(appended(page, `See ${STRAY_ADDRESS}.`)), [`${page} holds an address on meshin.co that is not the specification's: ${STRAY_ADDRESS}`]);
    assert.deepEqual(docProblems(appended(page, `See ${SPECIFICATION_ADDRESS}.`)), []);
  });

  test(`goes red on a command in ${page} that is not run through npx, and on one with a flag its verb does not take`, () => {
    const bare = docProblems(appended(page, '```text\nevals-baseline show x.json\n```'));
    assert.deepEqual(bare, [`${page} shows evals-baseline without npx, which is not on the PATH after npm install --save-dev: evals-baseline show x.json`]);
    const flagged = docProblems(appended(page, '`npx evals-baseline show x.json --strict`'));
    assert.deepEqual(flagged, [`${page} shows a command with a flag its verb does not take: npx evals-baseline show x.json --strict`]);
  });

  test(`goes red on an npm script in ${page} that does not exist`, () => {
    assert.deepEqual(docProblems(appended(page, 'Run `npm run nothing`.')), [`${page} says npm run nothing, and package.json declares no script of that name`]);
  });
}
