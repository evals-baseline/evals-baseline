import { writeFileSync } from 'node:fs';
import { fixturePath } from '../../test/support/fixtures.mjs';
import { specimenIndexText } from '../../test/support/specimen-run.mjs';
import { specimens } from '../../test/support/specimen-table.mjs';

writeFileSync(fixturePath('specimens.json'), specimenIndexText(specimens));
