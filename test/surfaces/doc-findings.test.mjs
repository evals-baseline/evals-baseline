import assert from 'node:assert/strict';
import { test } from 'node:test';
import { docProblems } from './doc-rules.mjs';
import { REPORT_PAGE, everywhere, lineStarting, planted, real, withoutDocument } from './doc-fixtures.mjs';

test('goes red when the report page is gone, and says what the rules read from it', () => {
  assert.deepEqual(docProblems(withoutDocument(REPORT_PAGE)), [`there is no ${REPORT_PAGE}, and the rules read the table of finding ids from it`]);
});

test('goes red on a report page whose table leaves out a finding id the tool prints', () => {
  const row = lineStarting(REPORT_PAGE, '| `hard-breach`');
  assert.deepEqual(docProblems(planted(REPORT_PAGE, `${row}\n`, '')), [`the tool prints the finding id hard-breach, and ${REPORT_PAGE} does not list it`]);
});

test('goes red on a report page whose table lists a finding id the tool never prints', () => {
  const row = lineStarting(REPORT_PAGE, '| `hard-breach`');
  const document = planted(REPORT_PAGE, row, `${row}\n| \`made-up\` | nothing |`);
  assert.deepEqual(docProblems(document), [`${REPORT_PAGE} lists the finding id made-up, and the tool never prints it`]);
});

test('goes red when the tool starts to print a finding id that the report page does not know', () => {
  const document = { ...real, findingIds: [...real.findingIds, 'new-finding'] };
  assert.deepEqual(docProblems(document), [`the tool prints the finding id new-finding, and ${REPORT_PAGE} does not list it`]);
});

test('a duplicate reason or a missing explanation cannot pass the membership check', () => {
  const row = lineStarting(REPORT_PAGE, '| `hard-breach`');
  assert.deepEqual(docProblems(planted(REPORT_PAGE, row, `${row}\n${row}`)), [`${REPORT_PAGE} lists hard-breach more than once`]);
  assert.deepEqual(docProblems(planted(REPORT_PAGE, row, '| `hard-breach` | |')), [`${REPORT_PAGE} does not explain hard-breach`]);
});

test('the lookup table covers file, slot and reader summary findings', () => {
  for (const name of ['binding', 'hard-breach', 'run-passed']) assert.ok(real.findingIds.includes(name));
  assert.equal(real.findingIds.length, 44);
});

test('goes red on a report page with no table of finding ids', () => {
  const header = '| Finding | Meaning and next action |';
  assert.deepEqual(docProblems(everywhere(REPORT_PAGE, header, 'Findings:')), [`${REPORT_PAGE} has no table of finding ids`]);
});
