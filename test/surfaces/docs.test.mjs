import assert from 'node:assert/strict';
import { test } from 'node:test';
import { specificationVersion } from '../../src/read-baseline.mjs';
import {
  CITATION,
  COUNTS_LINE,
  LEAVING_RULE,
  ONE_LINE_ANSWER,
  REFUSAL_HEADING,
  REFUSED,
  SPECIFICATION_ADDRESS,
} from './doc-constants.mjs';
import { docProblems } from './doc-rules.mjs';
import { labelOf } from './doc-rules-all.mjs';
import {
  ACTION_PAGE,
  CONTRIBUTING,
  README,
  SECURITY,
  appended,
  everywhere,
  lineStarting,
  manifest,
  planted,
  real,
  withFence,
  withManifest,
  without,
  withoutField,
} from './doc-fixtures.mjs';

const BANNER_LINE = 'evals-baseline 1.0.0 (specification 1.0) check evals-baseline.json: promptfoo 0.125.1, 2 metrics, 4 cases';
const BARE_PROBLEM = 'the README shows evals-baseline without npx, which is not on the PATH after npm install --save-dev:';
const importable = (field) =>
  `package.json declares ${field}, which makes the package importable: its three surfaces are the command, the copied file and the Action`;

test('the documents, action.yml and package.json of this repository have no problem', () => {
  assert.deepEqual(docProblems(real), []);
});

test('the source prints the nine finding ids that the counts line promises, so the finding table is checked against a real list', () => {
  assert.deepEqual(real.findingIds, [
    'bad-baseline',
    'bad-run',
    'below-baseline',
    'cases-changed',
    'internal-error',
    'missing-metric',
    'no-baseline',
    'sample-count',
    'unreadable-metric',
  ]);
  assert.ok(COUNTS_LINE.includes('nine finding ids'));
});

test('the citation block and the specification address name the specification version that the code implements', () => {
  assert.equal(CITATION.includes(`[evals-baseline specification ${specificationVersion}]`), true);
  assert.equal(SPECIFICATION_ADDRESS.endsWith(`/${specificationVersion}`), true);
});

test('the README holds the citation block, and the problem names it when it is gone', () => {
  assert.deepEqual(docProblems(everywhere(README, CITATION, '')), ['the README does not hold the citation block']);
});

test('goes red on a citation block with one word changed', () => {
  assert.deepEqual(
    docProblems(everywhere(README, 'guards its agent evaluations', 'guards its evaluations')),
    ['the README does not hold the citation block'],
  );
});

test('goes red on a citation block that names the repository instead of the address', () => {
  const problems = docProblems(everywhere(README, `(${CITATION.split('(')[1]}`, '(https://github.com/evals-baseline/evals-baseline).'));
  assert.deepEqual(problems, ['the README does not hold the citation block']);
});

for (const address of ['https://meshin.co/specs/evals-baseline/1.0.0/', 'https://meshin.co/resources/evals-baseline/']) {
  test(`goes red on a README that points at ${address}, an address the specification never settled`, () => {
    const problems = docProblems(appended(README, `See ${address}.`));
    assert.deepEqual(problems, [`the README holds an address on meshin.co that is not the specification's: ${address}`]);
  });

  test(`goes red on a contributing file that points at ${address}, an address the specification never settled`, () => {
    const problems = docProblems(appended(CONTRIBUTING, `See ${address}.`));
    assert.deepEqual(problems, [`the contributing file holds an address on meshin.co that is not the specification's: ${address}`]);
  });
}

test('takes the package name from package.json, so a rename that the README does not follow goes red', () => {
  const problems = docProblems(withManifest({ ...manifest, name: 'renamed' }));
  assert.deepEqual(problems, ['the README does not hold an npm install line for renamed']);
});

test('goes red on a README that shows a verb the command does not have', () => {
  assert.deepEqual(
    docProblems(withFence(['npx evals-baseline verify x.json'])),
    ['the README shows a command with a verb that does not exist: npx evals-baseline verify x.json'],
  );
});

test('reads a command behind a dollar prompt, written as the copied file, and in a code span', () => {
  const commands = ['npx evals-baseline verify b.json', 'node evals-baseline.mjs verify c.json'];
  assert.deepEqual(
    docProblems(withFence(['$ npx evals-baseline verify b.json', 'node evals-baseline.mjs verify c.json'])),
    commands.map((command) => `the README shows a command with a verb that does not exist: ${command}`),
  );
  assert.deepEqual(
    docProblems(appended(README, 'Run `npx evals-baseline verify d.json` now.')),
    ['the README shows a command with a verb that does not exist: npx evals-baseline verify d.json'],
  );
});

test('does not read the banner line of a transcript as a command', () => {
  const transcript = ['$ npx evals-baseline check results.json', BANNER_LINE, 'evals-baseline: no findings'];
  assert.deepEqual(docProblems(withFence(transcript)), []);
  assert.deepEqual(docProblems(withFence(['$ npx evals-baseline --version', 'evals-baseline 1.0.0 (specification 1.0)'])), []);
});

test('still reads a bad command that sits beside a transcript banner', () => {
  assert.deepEqual(
    docProblems(withFence([BANNER_LINE, 'npx evals-baseline verify x.json'])),
    ['the README shows a command with a verb that does not exist: npx evals-baseline verify x.json'],
  );
});

for (const command of [
  'npx evals-baseline check x.json --fail',
  'npx evals-baseline check x.json --tolerance 0.1',
  'npx evals-baseline record x.json --strict',
  'npx evals-baseline show x.json --baseline b.json',
]) {
  test(`goes red on a README that shows "${command}"`, () => {
    assert.deepEqual(docProblems(withFence([command])), [`the README shows a command with a flag its verb does not take: ${command}`]);
  });
}

for (const command of [
  'npx evals-baseline check x.json --baseline b.json --strict',
  'npx evals-baseline record x.json --baseline b.json --tolerance 0.02',
  'npx evals-baseline show x.json',
  'npx evals-baseline --version',
  'node evals-baseline.mjs check x.json --strict',
]) {
  test(`accepts "${command}"`, () => {
    assert.deepEqual(docProblems(withFence([command])), []);
  });
}

for (const command of ['evals-baseline check x.json', 'evals-baseline --version']) {
  test(`goes red on a README that shows "${command}" without npx, because a local install puts no command on the PATH`, () => {
    assert.deepEqual(docProblems(withFence([command])), [`${BARE_PROBLEM} ${command}`]);
  });
}

test('reads a bare command behind a dollar prompt and in a code span', () => {
  assert.deepEqual(docProblems(withFence(['$ evals-baseline show x.json'])), [`${BARE_PROBLEM} evals-baseline show x.json`]);
  assert.deepEqual(docProblems(appended(README, 'Run `evals-baseline show x.json` now.')), [`${BARE_PROBLEM} evals-baseline show x.json`]);
});

test('does not read the package name in an install, uninstall or npx line as a bare command, now that the package and the command share a name', () => {
  assert.deepEqual(
    docProblems(withFence(['$ npm install --save-dev evals-baseline', '$ npm uninstall evals-baseline', '$ npx evals-baseline'])),
    [],
  );
  assert.deepEqual(docProblems(appended(README, 'Install `npm install --save-dev evals-baseline`, then run `npx evals-baseline`.')), []);
});

test('goes red on a bare command that follows an install line, the one place where the package name and the command meet', () => {
  assert.deepEqual(
    docProblems(withFence(['$ npm install --save-dev evals-baseline', '$ evals-baseline record x.json'])),
    [`${BARE_PROBLEM} evals-baseline record x.json`],
  );
});

for (const word of ['TODO', 'TBD', 'FIXME']) {
  test(`goes red on a ${word} left in the README, the contributing file or the security policy`, () => {
    assert.deepEqual(docProblems(appended(README, `Left over: ${word}`)), [`the README holds a leftover marker: ${word}`]);
    assert.deepEqual(docProblems(appended(CONTRIBUTING, `Left over: ${word}`)), [`the contributing file holds a leftover marker: ${word}`]);
    assert.deepEqual(docProblems(appended(SECURITY, `Left over: ${word}`)), [`the security policy holds a leftover marker: ${word}`]);
  });
}

test('goes red on a reference to a locked decision of the site repository, which means nothing here', () => {
  assert.deepEqual(docProblems(appended(README, 'See L71.')), ['the README holds a reference to a decision outside this repository: L71']);
  assert.deepEqual(docProblems(appended(CONTRIBUTING, 'See L73.')), ['the contributing file holds a reference to a decision outside this repository: L73']);
  assert.deepEqual(docProblems(appended(SECURITY, 'See L78.')), ['the security policy holds a reference to a decision outside this repository: L78']);
});

test('goes red on a citation of a numbered section, because the published specification has none', () => {
  const none = 'and the published specification has no numbered sections';
  assert.deepEqual(docProblems(appended(README, 'See section 2.3.')), [`the README cites "section 2.3", ${none}`]);
  assert.deepEqual(docProblems(appended(CONTRIBUTING, 'Sections 5 and 6 fix it.')), [`the contributing file cites "sections 5", ${none}`]);
});

test('goes red on a README that does not say which Node it needs', () => {
  const said = /Node\.js \d+ or later/.exec(real.documents[README])[0];
  assert.deepEqual(docProblems(everywhere(README, said, 'a recent Node')), ['the README does not say which Node.js version it needs']);
});

test('goes red on a package.json that asks for another Node minimum than the documents say, and names each document that says it', () => {
  const said = /Node\.js (\d+) or later/.exec(real.documents[README])[1];
  assert.equal(manifest.engines.node, `>=${said}`);
  const saying = Object.entries(real.documents).filter(([, page]) => page.includes(`Node.js ${said} or later`)).map(([path]) => labelOf(path));
  assert.ok(saying.length >= 3, `only ${saying.join(', ')} say it, and the README, the contributing file and the Action page each should`);
  const problems = docProblems(withManifest({ ...manifest, engines: { node: '>=99' } }));
  assert.deepEqual(problems, saying.map((label) => `${label} says Node.js ${said} or later, and package.json engines.node is >=99`));
});

test('goes red on a page that says another Node minimum than package.json, while the README is right', () => {
  const said = /Node\.js (\d+) or later/.exec(real.documents[ACTION_PAGE])[1];
  const problems = docProblems(everywhere(ACTION_PAGE, `Node.js ${said} or later`, 'Node.js 99 or later'));
  assert.deepEqual(problems, [`${ACTION_PAGE} says Node.js 99 or later, and package.json engines.node is >=${said}`]);
});

test('goes red on a package.json with no engines.node', () => {
  assert.deepEqual(docProblems(withoutField('engines')), ['package.json names no engines.node']);
});

for (const field of ['exports', 'main', 'module']) {
  test(`goes red on a package.json that declares ${field}, which makes the package importable`, () => {
    assert.deepEqual(docProblems(withManifest({ ...manifest, [field]: './src/index.mjs' })), [importable(field)]);
  });
}

test('goes red on a package.json without the bin that the documentation tells the reader to run', () => {
  assert.deepEqual(docProblems(withoutField('bin')), ['package.json has no bin named evals-baseline, and the documentation tells the reader to run it']);
});

test('goes red on a README or a contributing file that tells the reader to run an npm script that does not exist', () => {
  const none = 'and package.json declares no script of that name';
  assert.deepEqual(docProblems(appended(README, 'Run `npm run nothing`.')), [`the README says npm run nothing, ${none}`]);
  assert.deepEqual(docProblems(appended(CONTRIBUTING, 'Run `npm run nothing`.')), [`the contributing file says npm run nothing, ${none}`]);
});

for (const [name, text] of [
  ['the counts line', COUNTS_LINE],
  ['the one-line answer', ONE_LINE_ANSWER],
  ['the way an entry leaves the list', LEAVING_RULE],
]) {
  test(`goes red on a contributing file without ${name}`, () => {
    assert.deepEqual(docProblems(without(CONTRIBUTING, text)), [`the contributing file does not hold ${name}`]);
  });
}

test('goes red on a contributing file that never links the specification', () => {
  assert.deepEqual(
    docProblems(everywhere(CONTRIBUTING, SPECIFICATION_ADDRESS, 'the specification')),
    ['the contributing file does not link the specification'],
  );
});

test('goes red on a contributing file with a refusal removed, and says how many it holds', () => {
  const row = lineStarting(CONTRIBUTING, `| ${REFUSED[3]}`);
  const expected = `the contributing file holds ${REFUSED.length - 1} refusals, and the list in doc-constants.mjs holds ${REFUSED.length}`;
  assert.deepEqual(docProblems(planted(CONTRIBUTING, `${row}\n`, '')), [expected]);
});

test('goes red on a contributing file with a refusal added', () => {
  const last = REFUSED[REFUSED.length - 1];
  const row = lineStarting(CONTRIBUTING, `| ${last}`);
  const document = planted(CONTRIBUTING, row, `${row}\n| Anything else | Because |`);
  const expected = `the contributing file holds ${REFUSED.length + 1} refusals, and the list in doc-constants.mjs holds ${REFUSED.length}`;
  assert.deepEqual(docProblems(document), [expected]);
});

test('goes red on a contributing file with a refusal reworded, and names which one', () => {
  const document = planted(CONTRIBUTING, REFUSED[6], 'Calling a model or any paid API');
  assert.deepEqual(docProblems(document), [`refusal 7 of the contributing file is "Calling a model or any paid API", and doc-constants.mjs has "${REFUSED[6]}"`]);
});

test('goes red on a contributing file with two refusals swapped', () => {
  const [first, second] = [REFUSED[0], REFUSED[1]];
  const marked = planted(CONTRIBUTING, first, '@@');
  const swapped = { ...marked, documents: { ...marked.documents, [CONTRIBUTING]: marked.documents[CONTRIBUTING].replace(second, first).replace('@@', second) } };
  assert.deepEqual(docProblems(swapped), [
    `refusal 1 of the contributing file is "${second}", and doc-constants.mjs has "${first}"`,
    `refusal 2 of the contributing file is "${first}", and doc-constants.mjs has "${second}"`,
  ]);
});

test('goes red on a refusal with no reason', () => {
  const row = lineStarting(CONTRIBUTING, `| ${REFUSED[8]}`);
  assert.deepEqual(docProblems(planted(CONTRIBUTING, row, `| ${REFUSED[8]} |  |`)), ['refusal 9 of the contributing file gives no reason']);
});

test('the refusal list sits under its own heading, and the problem names the heading when it is gone', () => {
  assert.ok(real.documents[CONTRIBUTING].includes(`\n${REFUSAL_HEADING}\n`));
  assert.deepEqual(docProblems(without(CONTRIBUTING, `${REFUSAL_HEADING}\n`)), [`the contributing file has no heading ${REFUSAL_HEADING}`]);
});

test('goes red on a security policy that names no address to report to', () => {
  const address = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(real.documents[SECURITY])[0];
  assert.deepEqual(docProblems(everywhere(SECURITY, address, 'the maintainer')), ['the security policy names no address to report to']);
});
