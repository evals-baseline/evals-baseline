import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMIT_PLACEHOLDER } from './doc-constants.mjs';
import { docProblems } from './doc-rules.mjs';
import { ACTION_PAGE, everywhere, lineStarting, planted, prepended, real, withDocument, withoutDocument } from './doc-fixtures.mjs';

const COMMIT_REFERENCE = `(?:${COMMIT_PLACEHOLDER}|[0-9a-f]{40})`;
const NO_ACTION_PIN = `${ACTION_PAGE} has no Action line pinned to a full-length commit SHA`;
const NO_COPY_PIN = `${ACTION_PAGE} has no copy line pinned to a full-length commit SHA`;

function repinned(before, after, to) {
  const pattern = new RegExp(`${before}${COMMIT_REFERENCE}${after}`, 'g');
  const page = real.documents[ACTION_PAGE];
  assert.ok(page.search(pattern) !== -1, `${pattern} is not in ${ACTION_PAGE}, so the specimen would plant nothing`);
  return withDocument(ACTION_PAGE, page.replace(pattern, () => `${before}${to}${after}`));
}

test('goes red when the Action page is gone, and says what the rules read from it', () => {
  assert.deepEqual(docProblems(withoutDocument(ACTION_PAGE)), [`there is no ${ACTION_PAGE}, and the rules read the Action's pins, inputs and runtime from it`]);
});

test('goes red on an Action page whose Action lines name a short SHA instead of a full-length one', () => {
  const problems = docProblems(repinned('evals-baseline@', '', '3d3c42e'));
  assert.ok(problems.includes(NO_ACTION_PIN), problems.join('\n'));
});

test('goes red on an Action page whose copy line names a short SHA instead of a full-length one', () => {
  assert.deepEqual(docProblems(repinned('evals-baseline/', '/dist', '3d3c42e')), [NO_COPY_PIN]);
});

test('goes red on an Action page whose copy line leaves out the file the build generates', () => {
  const problems = docProblems(everywhere(ACTION_PAGE, '/dist/evals-baseline.mjs', '/dist/other.mjs'));
  assert.ok(problems.includes(NO_COPY_PIN), problems.join('\n'));
});

test('accepts an Action line and a copy line pinned to a real 40-character SHA', () => {
  const sha = '3d3c42e5aac5ba805825da76410c181273ba90b1';
  const page = real.documents[ACTION_PAGE].replace(new RegExp(COMMIT_REFERENCE, 'g'), sha);
  assert.deepEqual(docProblems(withDocument(ACTION_PAGE, page)), []);
});

test('goes red on an Action page that names the v1 tag before it names the commit', () => {
  const problems = docProblems(prepended(ACTION_PAGE, 'Use evals-baseline/evals-baseline@v1 if you must.'));
  assert.deepEqual(problems, [`${ACTION_PAGE} names the v1 tag before it names a commit`]);
});

test('goes red on an Action page that leaves out the permission the Action needs', () => {
  assert.deepEqual(docProblems(everywhere(ACTION_PAGE, 'contents: read', 'removed')), [`${ACTION_PAGE} does not tell the reader to grant contents: read`]);
});

for (const text of ['PROMPTFOO_FAILED_TEST_EXIT_CODE', 'if: always()']) {
  test(`goes red on an Action page that never says ${text}, because promptfoo exits 100 on a failing test`, () => {
    assert.deepEqual(docProblems(everywhere(ACTION_PAGE, text, 'removed')), [`${ACTION_PAGE} does not mention ${text}`]);
  });
}

test('goes red on an Action page that gives an Action input another default than action.yml', () => {
  const row = lineStarting(ACTION_PAGE, '| `baseline`');
  const document = planted(ACTION_PAGE, row, row.replace('evals-baseline.json', 'other.json'));
  assert.deepEqual(docProblems(document), [`${ACTION_PAGE} gives the Action input baseline the default other.json, and action.yml gives it evals-baseline.json`]);
});

test('goes red on an Action page that lists an input action.yml does not declare', () => {
  const row = lineStarting(ACTION_PAGE, '| `baseline`');
  const document = planted(ACTION_PAGE, row, `${row}\n| \`token\` | \`x\` | a token |`);
  assert.deepEqual(docProblems(document), [`${ACTION_PAGE} lists the Action input token, and action.yml does not declare it`]);
});

test('goes red on an Action page that leaves out an input action.yml declares', () => {
  const row = lineStarting(ACTION_PAGE, '| `baseline`');
  assert.deepEqual(docProblems(planted(ACTION_PAGE, `${row}\n`, '')), [`action.yml declares the input baseline, and ${ACTION_PAGE} does not list it`]);
});

test('goes red on an Action page that gives the required input a default', () => {
  const row = lineStarting(ACTION_PAGE, '| `run-file`');
  const document = planted(ACTION_PAGE, row, row.replace('none, required', '`run.json`'));
  assert.deepEqual(docProblems(document), [`${ACTION_PAGE} gives the Action input run-file the default run.json, and action.yml makes it required`]);
});

test('goes red on an Action page that makes an optional input required', () => {
  const row = lineStarting(ACTION_PAGE, '| `baseline`');
  const document = planted(ACTION_PAGE, row, row.replace('`evals-baseline.json`', 'none, required'));
  assert.deepEqual(docProblems(document), [`${ACTION_PAGE} makes the Action input baseline required, and action.yml gives it the default evals-baseline.json`]);
});

test('goes red on an Action page that never mentions the output of the Action', () => {
  assert.deepEqual(docProblems(everywhere(ACTION_PAGE, '`findings`', 'the count')), [`${ACTION_PAGE} does not mention the Action output findings`]);
});

test('takes the runtime from action.yml, so a move to another runtime that the Action page does not follow goes red', () => {
  const moved = real.actionYml.replace('using: node24', 'using: node26');
  assert.notEqual(moved, real.actionYml);
  assert.deepEqual(docProblems({ ...real, actionYml: moved }), [`${ACTION_PAGE} does not name the Action runtime node26 that action.yml declares`]);
});
