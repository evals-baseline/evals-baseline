import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fixturePath, readFixtureText } from './support/fixtures.mjs';
import { plant, plantedIndexText, recipeNames } from './support/planted.mjs';

const originals = {
  promptfoo: {
    'run-good.json': '24e82ad295d5ca7c8190c66c0b24cc69cb45f1b85e9c04d14536153c5934608d',
    'run-good-again.json': '1e0cdcf4a96af97930efb211aa240e8f93c5c743ca3b3047558059c492398cd9',
    'run-worse.json': 'ede6bb25a3729dee44353736f2ed403f4ad9e0aa9cee93c76d579dde22d837b5',
    'run-error-one.json': '7ad23fd56d32a7a4ee41c837602b38f8936d797a74ab1ad6a8feddee4b6d30e9',
    'run-nometric.json': '9202f79c9a031916ee38e0e1e89c0232abb9101fd43ce676a465298a8b052426',
    'run-3tests.json': 'dd0c269e04201280eace1b80ce3cffbbde091f895661185a2316cc4773d9b6cf',
    'run-swapped.json': 'a1e988a1f62188b93e487190ee11bc3d0468e045f2be44471d49750d2add8cf9',
    'run-extra.json': '7e3a498c92ad2cc1cdc60251f4df25af26a43f4d213e4b5ad7d6991e8ebef77a',
    'run-weighted.json': '4e09cca2379db044af9688993c2884cf1ce91fe2ade187393ddc0170c4436aea',
    'direction/run-cost.json': '6e5dffb9b76340dee2d869a2d5d86b151b4b9726e50e4447b12b332f843b404d',
  },
  deepeval: {
    'run-good.json': '2230ce777fcd6abc26fef6d9f6967f7786d511ffdf7d0f288edec9401212eeab',
    'run-good-again.json': '020508b26772bb29f6915f4b02de4cd45116cdfead6ffc8b2f7f1bc01ac15a24',
    'run-worse.json': 'f20553af175033d79b949a119033a42ec8b1203dc09dd69832fd2d6954435ea3',
    'run-error-one.json': '848c744ea6d5ea740c3393447741bd7ec81ce4032fea32873c5f0d0567e73ae9',
    'run-nometric.json': '6e527c2ec4e6508a9490b3e59ef269466d2d18aa53547117b493232767670853',
    'run-drop-one.json': '417fe3476fc88680cca251e1f285413ffe0728d27e577dfde7c1a54a98b192b9',
    'run-swap.json': '76fa633772df2d710f24ec3db2cac4a02045c6d172b78ea76b0de66edc4f2a32',
    'run-extra.json': 'f13fb67f84f54abf8591065afca4125e68251122ee617a97ee3bacd7322f5db0',
    'run-score-only.json': 'ff9351fd547b95e842be9c5e799a4f44b42ef70a248b05c07235bfc3e3b8c8fd',
    'run-inverted.json': '78e8e0c18136adaf32e87d5e46814af55a62c29f021c488f4efe5ee07623e671',
  },
};

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

for (const [reader, frozen] of Object.entries(originals)) {
  test(`${reader}: the study's original exports retain their exact producer bytes`, () => {
    for (const [file, sha256] of Object.entries(frozen)) {
      assert.equal(digest(readFileSync(fixturePath(reader, file))), sha256, file);
    }
  });

  test(`${reader}: no missing, orphaned or stale planted evidence`, () => {
    assert.deepEqual(readdirSync(fixturePath(reader, 'planted')), ['manifest.json']);
    const text = readFixtureText(reader, 'planted/manifest.json');
    assert.equal(text, plantedIndexText(reader));
    const { cases } = JSON.parse(text);
    assert.deepEqual(cases.map(row => row.name), recipeNames);
    for (const { name, parents, inputs } of cases) {
      const { files } = plant(reader, name);
      for (const [role, { file, sha256 }] of Object.entries(parents)) {
        assert.equal(sha256, frozen[file], `${name}: ${role}`);
      }
      assert.deepEqual(Object.keys(inputs), Object.keys(files), name);
      for (const [path, bytes] of Object.entries(files)) {
        assert.equal(inputs[path].sha256, digest(bytes), `${name}: ${path}`);
        const parent = path === 'candidate.json' ? parents.candidate : parents.reference;
        const native = (path === 'candidate.json' || path === parents.reference.file)
          && bytes === readFixtureText(reader, parent.file);
        assert.equal(inputs[path].evidence, native ? 'native' : 'controlled', `${name}: ${path}`);
      }
    }
  });

  test(`${reader}: native, edited, absent and empty candidates are distinct`, () => {
    const candidate = name => plant(reader, name).files['candidate.json'];
    const worse = readFixtureText(reader, 'run-worse.json');
    assert.equal(candidate('loss'), worse);
    assert.notEqual(candidate('duplicate-and-loss'), worse);
    assert.equal(candidate('absent'), undefined);
    assert.equal(candidate('empty'), '');
  });
}
