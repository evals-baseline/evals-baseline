import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { command } from '../src/command.mjs';
import { fixturePath } from './support/fixtures.mjs';
import { plant, recipeNames } from './support/planted.mjs';
import { expectCheck, inWorkspace, specimenIndexText } from './support/specimen-run.mjs';
import { specimens } from './support/specimen-table.mjs';

test('each reviewed specimen has exactly one invocation and independent decision in the index', () => {
  assert.equal(readFileSync(fixturePath('specimens.json'), 'utf8'), specimenIndexText(specimens));
  assert.equal(new Set(specimens.map(row => row.id)).size, specimens.length);
});

for (const reader of ['promptfoo', 'deepeval']) {
  const rows = specimens.filter(row => row.reader === reader);

  test(`${reader}: both formats exercise every derivation and every exit`, () => {
    assert.deepEqual(rows.map(row => row.name).sort(), [...recipeNames].sort());
    assert.deepEqual(new Set(rows.map(row => row.expected.exit)), new Set([0, 1, 2, 3]));
  });

  for (const { id, name, argv, expected } of rows) {
    test(`${id}: exact findings, gains, outstanding failures and exit without writes`, () => {
      const { files } = plant(reader, name);
      inWorkspace(files, () => expectCheck(command, argv, expected));
    });
  }

  test(`${reader}: an outstanding failure, a loss and an invalid input do not depend on the clock`, t => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 10, 11) });
    for (const year of [2026, 2027]) {
      t.mock.timers.setTime(Date.UTC(year, 10, 11));
      for (const name of ['outstanding', 'loss', 'duplicate-and-loss']) {
        const { argv, expected } = rows.find(row => row.name === name);
        inWorkspace(plant(reader, name).files, () => expectCheck(command, argv, expected));
      }
    }
  });
}
