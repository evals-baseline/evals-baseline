import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fixturePath } from './support/fixtures.mjs';
import { blankCodePoints, hiddenSentence } from './support/payloads.mjs';

function jsonFilesUnder(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return jsonFilesUnder(path);
    return entry.name.endsWith('.json') ? [path] : [];
  });
}

const hidden = /[^\p{L}\p{M}\p{N}\p{P}\p{S} \n]|\p{Default_Ignorable_Code_Point}|[\u2800\ufffc\u{13441}\u{13442}\u{16fe4}\u{11d45}\u{11d97}]/gu;
const hiddenCodePoints = text => (text.match(hidden) ?? []).map(character => character.codePointAt(0));

test('committed inputs and expected results contain no literal hidden payload, including under planted and exchange', () => {
  const files = jsonFilesUnder(fixturePath());
  for (const path of ['vectors.json', 'specimens.json']) assert.ok(files.includes(fixturePath(path)), path);
  for (const reader of ['promptfoo', 'deepeval']) {
    for (const path of ['run-good.json', 'planted/manifest.json', 'exchange/candidate.json']) {
      assert.ok(files.includes(fixturePath(reader, path)), `${reader}/${path}`);
    }
  }
  const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  for (const file of files) assert.deepEqual(hiddenCodePoints(utf8.decode(readFileSync(file))), [], file);
});

test('the scan catches tags, joiners, soft hyphens, blank glyphs, BOMs and terminal controls', () => {
  assert.deepEqual(hiddenCodePoints('a\u{e0069}b\u200dc\u00add'), [0xe0069, 0x200d, 0xad]);
  assert.deepEqual(hiddenCodePoints(hiddenSentence), [...hiddenSentence.slice(8)].map(c => c.codePointAt(0)));
  assert.deepEqual(hiddenCodePoints(String.fromCodePoint(...blankCodePoints)), blankCodePoints);
  assert.deepEqual(hiddenCodePoints('\ufeff\r\t\x1b\u009b\u2028\u2029\u202e'), [65279, 13, 9, 27, 155, 8232, 8233, 8238]);
  assert.deepEqual(hiddenCodePoints('plain text, \u00e9 \u65e5\u672c\n\\u200d'), []);
});
