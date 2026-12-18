import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMIT_PLACEHOLDER } from './doc-constants.mjs';
import { ACTION_PAGE, CONTRIBUTING, README, manifest, real } from './doc-fixtures.mjs';
import { pinConsistencyProblems } from './doc-pins.mjs';
import { docProblems } from './doc-rules.mjs';

const action = 'evals-baseline/evals-baseline@';
const raw = 'https://raw.githubusercontent.com/evals-baseline/evals-baseline/';
const sha = 'abcdef1234'.repeat(4);
const other = 'fedcba0987'.repeat(4);
const templateNotice = 'This is the **unreleased 2.0.0** checkout, not a registry release or a published Action pin.';
const pinnedNotice = 'This is **2.0.0**. Check npm publication separately from the reviewed Action commit.';
const registry = 'npm install --save-dev --save-exact evals-baseline@2.0.0';
const local = 'npm install --save-dev ../evals-baseline/evals-baseline-2.0.0.tgz';
const mismatch = 'the Action, single file and manifest must use the same commit';
const registryProblem = path => `${path}: registry installs must select ${manifest.name}@${manifest.version}`;
const problems = documents => docProblems({ ...real, documents });

function section(text, heading, end, replacement) {
  const start = text.indexOf(heading);
  const stop = text.indexOf(end, start);
  assert.ok(start >= 0 && stop > start, `${heading} must precede ${end}`);
  return `${text.slice(0, start)}${heading}\n\n${replacement}\n\n${text.slice(stop)}`;
}

function guides(pin) {
  const template = pin === COMMIT_PLACEHOLDER;
  const reference = `\`${action}${pin}\``;
  const guidance = template
    ? `This checkout describes **unreleased v2**. ${reference} is a template, not a published pin. Before use, replace **every** \`${pin}\` with the same reviewed v2 commit's`
    : `${reference} is pinned to the reviewed commit's`;
  const page = section(real.documents[ACTION_PAGE], '## Pinning the Action to a commit', 'Use the commit itself',
    `${guidance} full 40-character lowercase hexadecimal SHA, without angle brackets.`);
  const readme = section(real.documents[README], '## Run the example', 'From the repository root, copy this block.',
    `**You need this v2 checkout and Node.js 22 or later.** No install, evaluator, model or API key.\n${template ? templateNotice : pinnedNotice}`);
  const install = template ? '' : `- After publication: \`${registry}\``;
  return {
    ...real.documents,
    [README]: section(readme, '## Other ways to get the tool', '- **Local npm package:**', install),
    [ACTION_PAGE]: page
      .replace(/uses: evals-baseline\/evals-baseline@.*/, `uses: ${action}${pin}`)
      .replaceAll(/https:\/\/raw\.githubusercontent\.com\/evals-baseline\/evals-baseline\/[^/\n]+\/dist\//g, `${raw}${pin}/dist/`),
  };
}

function change(documents, path, from, to) {
  assert.equal(documents[path].split(from).length, 2, from);
  assert.notEqual(from, to);
  return { ...documents, [path]: documents[path].replace(from, () => to) };
}

test('the live guide gives one pin for the Action, workflow, single file and manifest', () => {
  const page = real.documents[ACTION_PAGE];
  const pin = /`evals-baseline\/evals-baseline@([^`\n]+)`/.exec(page)?.[1];
  assert.ok(pin === COMMIT_PLACEHOLDER || /^[a-f0-9]{40}$/.test(pin));
  assert.ok(page.includes(`uses: ${action}${pin}\n`));
  assert.ok(page.includes(`\`${raw}${pin}/dist/evals-baseline.mjs\``));
  assert.ok(page.includes(`\`${raw}${pin}/dist/manifest.json\``));
  assert.deepEqual(pinConsistencyProblems(real.documents), []);
});

for (const pin of [COMMIT_PLACEHOLDER, sha, other]) {
  test(`matching guidance, workflow and downloads accept ${pin} without repinning checkout`, () => {
    assert.deepEqual(problems(guides(pin)), []);
  });
}

for (const invalid of ['main', 'v1', 'v2', 'latest', '', 'HEAD', sha.slice(1), sha.slice(0, 7), sha.toUpperCase(), `${sha}0`, `${sha}-tip`, '<sha>', '<full-length commit SHA>1']) {
  for (const [name, example] of [['Action', `${action}${invalid}`], ['copy', `${raw}${invalid}/dist/evals-baseline.mjs`]]) {
    test(`a ${name} reference cannot use ${JSON.stringify(invalid)} even when a valid pin is also present`, () => {
      const changed = guides(COMMIT_PLACEHOLDER);
      changed[README] += `\n\`${example}\`\n`;
      assert.deepEqual(pinConsistencyProblems(changed), [`${README}: invalid ${name} pin`]);
    });
  }
}

for (const [where, occurrence] of [
  [ACTION_PAGE, `${action}${COMMIT_PLACEHOLDER}`],
  [ACTION_PAGE, `${raw}${COMMIT_PLACEHOLDER}/dist/manifest.json`],
  [README, `${raw}${COMMIT_PLACEHOLDER}/dist/evals-baseline.mjs`],
  [README, `${action}${COMMIT_PLACEHOLDER}`],
]) {
  for (const pin of [COMMIT_PLACEHOLDER, other]) {
    test(`a single mismatched ${occurrence} in ${where} is refused even after replacing every other pin with ${sha}: ${pin}`, () => {
      const changed = guides(sha);
      changed[where] += `\n\`${occurrence.replace(COMMIT_PLACEHOLDER, pin)}\``;
      assert.deepEqual(pinConsistencyProblems(changed), [mismatch]);
    });
  }
}

for (const [role, occurrence, issue] of [
  ['prose', `\`${action}${sha}\``, 'pinning'],
  ['workflow', `uses: ${action}${sha}`, 'trusted workflow'],
  ['standalone', `\`${raw}${sha}/dist/evals-baseline.mjs\``, 'download URLs'],
  ['manifest', `\`${raw}${sha}/dist/manifest.json\``, 'download URLs'],
]) {
  test(`the ${role} reference is required even if every remaining pin is correct`, () => {
    assert.ok(problems(change(guides(sha), ACTION_PAGE, occurrence, '')).includes(`${ACTION_PAGE}: ${issue}`));
  });

  for (const pin of [other, COMMIT_PLACEHOLDER, sha.slice(0, 7)]) {
    test(`changing just the ${role} pin to ${pin} fails the guide check`, () => {
      const edited = change(guides(sha), ACTION_PAGE, occurrence, occurrence.replace(sha, pin));
      const kind = role === 'prose' || role === 'workflow' ? 'Action' : 'copy';
      const expected = pin.length === 7 ? `${ACTION_PAGE}: invalid ${kind} pin` : mismatch;
      assert.ok(problems(edited).includes(expected), expected);
    });
  }
}

test('filling every placeholder without changing the notices or registry instructions is not a release guide', () => {
  const documents = guides(COMMIT_PLACEHOLDER);
  documents[ACTION_PAGE] = documents[ACTION_PAGE].replaceAll(COMMIT_PLACEHOLDER, sha);
  const errors = problems(documents);
  assert.ok(errors.includes(`${README}: release`));
  assert.ok(errors.includes(`${ACTION_PAGE}: pinning`));
  assert.ok(errors.includes(registryProblem(README)));
});

for (const [pin, page, from, to] of [
  [COMMIT_PLACEHOLDER, README, templateNotice, ''],
  [COMMIT_PLACEHOLDER, README, '**unreleased 2.0.0**', '**published 2.0.0**'],
  [COMMIT_PLACEHOLDER, README, templateNotice, pinnedNotice],
  [COMMIT_PLACEHOLDER, ACTION_PAGE, '**unreleased v2**', '**released v2**'],
  [COMMIT_PLACEHOLDER, ACTION_PAGE, 'is a template, not a published pin.', 'is a published pin.'],
  [COMMIT_PLACEHOLDER, ACTION_PAGE, 'replace **every**', 'replace one'],
  [sha, README, pinnedNotice, templateNotice],
  [sha, README, pinnedNotice, ''],
  [sha, README, pinnedNotice, 'This is **2.0.0**. Use the reviewed Action commit.'],
  [sha, README, pinnedNotice, 'Version **2.0.0**\n\nIt is published on npm.'],
  [sha, README, pinnedNotice, '```text\nVersion 2.0.0 is published on npm.\n```'],
  [sha, README, pinnedNotice, 'This is **1.0.0**. Check npm publication separately from the reviewed Action commit.'],
  [sha, README, pinnedNotice, 'The Action pin proves npm publication for **2.0.0**.'],
  [sha, ACTION_PAGE, 'is pinned to', ''],
  [sha, ACTION_PAGE, 'is pinned to', 'is a template, not a published pin. Replace it with'],
  [sha, ACTION_PAGE, 'is pinned to', `is pinned to \`${COMMIT_PLACEHOLDER}\` instead of`],
]) {
  test(`${page} cannot substitute ${JSON.stringify(to)} for ${from} in the ${pin} guide`, () => {
    const issue = page === README ? 'release' : 'pinning';
    assert.deepEqual(problems(change(guides(pin), page, from, to)), [`${page}: ${issue}`]);
  });
}

for (const pin of [COMMIT_PLACEHOLDER, sha]) {
  for (const wrong of ['evals-baseline', 'evals-baseline@latest', 'evals-baseline@^2.0.0', 'evals-baseline@~2.0.0',
    'evals-baseline@1.0.0', 'evals-baseline@2.0.0-beta', 'other@2.0.0', '@other/evals-baseline@2.0.0']) {
    test(`the ${pin} guide cannot recommend ${wrong} alongside valid installation instructions`, () => {
      const documents = guides(pin);
      documents[README] += `\nAlso run \`npm install --save-dev --save-exact ${wrong}\`.\n`;
      assert.deepEqual(problems(documents), [registryProblem(README)]);
    });
  }
  test(`a fenced install in a second guide cannot contradict the ${pin} guide`, () => {
    const documents = guides(pin);
    documents[CONTRIBUTING] += '\n```sh\nnpm i -D \\\n  evals-baseline@latest\n```\n';
    assert.deepEqual(problems(documents), [registryProblem(CONTRIBUTING)]);
  });
}

for (const version of ['2.0', '2.0.0-rc.1', '2.0.0+build.17', '2.0.0-rc.1+build.17', '2.0.0.1']) {
  test(`a ${version} publication notice cannot borrow the exact version from the registry command`, () => {
    const notice = `Version **${version}** is published on npm.`;
    assert.deepEqual(problems(change(guides(sha), README, pinnedNotice, notice)), [`${README}: release`]);
  });
}

for (const [kind, text, expected] of [
  ['wrapped claim', 'Version 2.0.0 is now published\non npm.', [`${README}: release`]],
  ['claim after a condition', 'After publication, run the command.\nVersion 2.0.0 is now published on npm.', [`${README}: release`]],
  ['wrapped second claim', 'After publication, run the command. Version 2.0.0 is now published\non npm.', [`${README}: release`]],
  ['conditional second sentence', 'Run the local example. Once 2.0.0 is published on npm: run the command.', []],
  ['unconditional second item', '- Once 2.0.0 is published on npm:\n- Version 2.0.0 is now published on npm.', [`${README}: release`]],
  ['conditional list item', `- Once 2.0.0 is published on npm: \`${registry}\``, []],
  ['wrapped conditional item', `- Once 2.0.0 is published\n  on npm: \`${registry}\``, []],
  ['separate paragraphs', 'Version 2.0.0 is now published\n\non npm.', []],
  ['inline example', '`Version 2.0.0 is published on npm.`', []],
  ['fenced example', '```text\nVersion 2.0.0 is published on npm.\n```', []],
]) {
  test(`the unreleased guide distinguishes unconditional publication claims: ${kind}`, () => {
    const documents = guides(COMMIT_PLACEHOLDER);
    documents[README] += `\n\n${text}\n`;
    assert.deepEqual(problems(documents), expected);
  });
}

test('a publication notice may wrap within a paragraph', () => {
  const notice = 'Version **2.0.0** is published\non npm.';
  assert.deepEqual(problems(change(guides(sha), README, pinnedNotice, notice)), []);
});

test('an added publication claim cannot override an unreleased notice', () => {
  const documents = guides(COMMIT_PLACEHOLDER);
  documents[README] += '\nVersion 2.0.0 is now published on npm.\n';
  assert.deepEqual(problems(documents), [`${README}: release`]);
});

for (const [pin, path, claim, issue] of [
  [COMMIT_PLACEHOLDER, ACTION_PAGE, 'This is a published pin.', 'pinning'],
  [COMMIT_PLACEHOLDER, CONTRIBUTING, 'Version 2.0.0 is published on npm.', 'release'],
  [sha, README, `Before use, replace **every** \`${COMMIT_PLACEHOLDER}\`.`, 'release'],
  [sha, CONTRIBUTING, templateNotice, 'release'],
]) {
  test(`a second notice in ${path} cannot contradict the ${pin} guide: ${claim}`, () => {
    const documents = guides(pin);
    documents[path] += `\n${claim}\n`;
    assert.deepEqual(problems(documents), [`${path}: ${issue}`]);
  });
}

test('an unrelated Action repository with a shared suffix does not set this project’s pin', () => {
  const documents = guides(sha);
  documents[CONTRIBUTING] += `\nUse \`other-${action}${other}\` for that project.\n`;
  assert.deepEqual(problems(documents), []);
});

test('a raw URL needs a slash and path after its commit', () => {
  const documents = guides(sha);
  documents[README] += `\n\`${raw}${sha}\``;
  assert.deepEqual(problems(documents), [`${README}: invalid copy pin`]);
});

test('an independently declared npm release can accompany a reviewed commit pin', () => {
  const notice = 'Version **2.0.0** is published on npm. The Action uses a separately reviewed commit.';
  assert.deepEqual(problems(change(guides(sha), README, pinnedNotice, notice)), []);
});

test('the guide can say it pins the Action before giving the exact reference', () => {
  const from = `\`${action}${sha}\` is pinned to the reviewed commit's`;
  const to = `This guide pins \`${action}${sha}\` to the reviewed commit's`;
  assert.deepEqual(problems(change(guides(sha), ACTION_PAGE, from, to)), []);
});

test('a reviewed commit can be given before the pinned Action reference', () => {
  const from = `\`${action}${sha}\` is pinned to the reviewed commit's`;
  const to = `The Action is pinned to a reviewed commit: \`${action}${sha}\`. Use its`;
  assert.deepEqual(problems(change(guides(sha), ACTION_PAGE, from, to)), []);
});

test('a release simulation names the exact package without claiming publication', () => {
  const notice = '**2.0.0 cutover simulation, not a release.** No registry publication or live pin is asserted.';
  const simulated = change(guides(sha), README, pinnedNotice, notice);
  assert.deepEqual(problems(change(simulated, ACTION_PAGE, "is pinned to the reviewed commit's", 'uses the same')), []);
});

test('an exact example in another document does not replace the README registry command', () => {
  const documents = change(guides(sha), README, registry, '');
  documents[CONTRIBUTING] += `\nAfter publication: \`${registry}\`.\n`;
  assert.deepEqual(problems(documents), [registryProblem(README)]);
});

for (const condition of ['After npm publication', 'Once 2.0.0 is published on npm']) {
  test(`a prerelease guide may show the exact command conditionally: ${condition}`, () => {
    const documents = guides(COMMIT_PLACEHOLDER);
    documents[README] += `\n${condition}: \`${registry}\`.\n`;
    assert.deepEqual(problems(documents), []);
  });
}

test('a reviewed commit does not replace the registry install and a registry install does not replace the tarball', () => {
  const pinned = guides(sha);
  assert.deepEqual(problems(change(pinned, README, registry, '')), [registryProblem(README)]);
  assert.deepEqual(problems(change(pinned, README, registry, registry.replace('2.0.0', '1.0.0'))), [registryProblem(README)]);
  assert.deepEqual(problems(change(pinned, README, local, '')), ['the README lacks the installation for evals-baseline-2.0.0.tgz']);
});

test('the registry operand follows the actual manifest, not an embedded current version', () => {
  const packageJson = JSON.stringify({ ...manifest, version: '2.0.1' });
  const errors = docProblems({ ...real, documents: guides(sha), packageJson });
  assert.ok(errors.includes(`${README}: registry installs must select evals-baseline@2.0.1`));
});
