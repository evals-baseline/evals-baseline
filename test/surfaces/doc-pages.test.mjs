import assert from 'node:assert/strict';
import { test } from 'node:test';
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

  test(`goes red on an invented specification address in ${page}`, () => {
    assert.deepEqual(docProblems(appended(page, `See ${STRAY_ADDRESS}.`)), [`${page} holds an unsupported address: ${STRAY_ADDRESS}`]);
  });

  test(`goes red on a command in ${page} that is not run through npx, and on one with a flag its verb does not take`, () => {
    const bare = 'evals-baseline check x.json --treatment good';
    assert.deepEqual(docProblems(appended(page, `\`\`\`text\n${bare}\n\`\`\``)), [`${page} shows a local package command without a launcher: ${bare}`]);
    const flagged = 'npx evals-baseline record x.json --treatment good --json';
    assert.deepEqual(docProblems(appended(page, `\`${flagged}\``)), [`${page} shows an unsupported invocation: ${flagged}`]);
  });

  test(`goes red on an npm script in ${page} that does not exist`, () => {
    assert.deepEqual(docProblems(appended(page, 'Run `npm run nothing`.')), [`${page} says npm run nothing, and package.json declares no script of that name`]);
  });
}
