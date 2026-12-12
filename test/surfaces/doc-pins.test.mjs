import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMIT_PLACEHOLDER } from './doc-constants.mjs';
import { pinConsistencyProblems } from './doc-pins.mjs';
import { ACTION_PAGE, README, real } from './doc-fixtures.mjs';

const FIRST = '3d3c42e5aac5ba805825da76410c181273ba90b1';
const SECOND = '951c731d4c1e7c5e0f4d0e6b8a7f3a2b1c0d9e8f';
const ACTION_REPOSITORY = 'evals-baseline/evals-baseline';
const ACTION_PIN = `${ACTION_REPOSITORY}@`;
const COPY_PIN_START = `${ACTION_REPOSITORY}/`;
const COPY_PIN_END = '/dist/evals-baseline.mjs';

const replacedEverywhere = (text, from, to) => {
  assert.ok(text.includes(from), `${from} is not in the page, so the specimen would plant nothing`);
  return text.split(from).join(to);
};

function pinned(actionReference, copyReference) {
  const withActionLines = replacedEverywhere(real.documents[ACTION_PAGE], `${ACTION_PIN}${COMMIT_PLACEHOLDER}`, `${ACTION_PIN}${actionReference}`);
  const page = replacedEverywhere(withActionLines, `${COPY_PIN_START}${COMMIT_PLACEHOLDER}${COPY_PIN_END}`, `${COPY_PIN_START}${copyReference}${COPY_PIN_END}`);
  return { ...real.documents, [ACTION_PAGE]: page };
}

const disagreement = (...entries) => `the pins name more than one commit: ${entries.join(', ')}`;

test('finds the pins of this repository consistent, and finds enough of them for that to mean something', () => {
  assert.deepEqual(pinConsistencyProblems(real.documents), []);
  const held = real.documents[ACTION_PAGE].split(COMMIT_PLACEHOLDER).length - 1;
  assert.ok(held >= 3, `${ACTION_PAGE} holds ${held} placeholders, and the Action line, the copy line and the workflow example make three`);
});

test('accepts every pin filled in with the same real SHA, which is the state after the release fill', () => {
  assert.deepEqual(pinConsistencyProblems(pinned(FIRST, FIRST)), []);
});

test('accepts a page whose prose still names the placeholder while its pins hold a real SHA', () => {
  const filled = pinned(FIRST, FIRST);
  const prose = `Replace \`${COMMIT_PLACEHOLDER}\` with the 40-character SHA.`;
  assert.deepEqual(pinConsistencyProblems({ ...filled, [ACTION_PAGE]: `${filled[ACTION_PAGE]}\n${prose}\n` }), []);
});

test('goes red on a fill that stopped after the Action lines, so that the copy line still holds the placeholder', () => {
  assert.deepEqual(pinConsistencyProblems(pinned(FIRST, COMMIT_PLACEHOLDER)), [
    disagreement(`${FIRST} in ${ACTION_PAGE}`, `${COMMIT_PLACEHOLDER} in ${ACTION_PAGE}`),
  ]);
});

test('goes red on a fill that stopped after the copy line, so that the Action lines still hold the placeholder', () => {
  assert.deepEqual(pinConsistencyProblems(pinned(COMMIT_PLACEHOLDER, FIRST)), [
    disagreement(`${COMMIT_PLACEHOLDER} in ${ACTION_PAGE}`, `${FIRST} in ${ACTION_PAGE}`),
  ]);
});

test('goes red on Action lines and a copy line that name two different SHAs', () => {
  assert.deepEqual(pinConsistencyProblems(pinned(FIRST, SECOND)), [
    disagreement(`${FIRST} in ${ACTION_PAGE}`, `${SECOND} in ${ACTION_PAGE}`),
  ]);
});

test('goes red on a pin in another document that names another commit than the Action page does', () => {
  const documents = { ...pinned(FIRST, FIRST), [README]: `${real.documents[README]}\nuses: ${ACTION_PIN}${SECOND}\n` };
  assert.deepEqual(pinConsistencyProblems(documents), [
    disagreement(`${SECOND} in ${README}`, `${FIRST} in ${ACTION_PAGE}`),
  ]);
});

test('does not read a short SHA, the v1 tag or a branch name as a pin, because the Action page rules refuse those on their own', () => {
  const stray = `${ACTION_PIN}3d3c42e ${ACTION_PIN}v1 ${COPY_PIN_START}main${COPY_PIN_END}`;
  assert.deepEqual(pinConsistencyProblems({ ...real.documents, [README]: `${real.documents[README]}\n${stray}\n` }), []);
});

test('names no problem on documents that hold no pin at all, because there is then nothing to disagree', () => {
  assert.deepEqual(pinConsistencyProblems({ [README]: 'no pins here' }), []);
});
