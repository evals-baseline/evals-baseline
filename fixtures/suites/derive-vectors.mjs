import { writeFileSync } from 'node:fs';
import { fixturePath } from '../../test/support/fixtures.mjs';
import { vectorDocument, vectorText } from '../../test/support/vectors.mjs';

writeFileSync(fixturePath('vectors.json'), vectorText(vectorDocument()), 'utf8');
