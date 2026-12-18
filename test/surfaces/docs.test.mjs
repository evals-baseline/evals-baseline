import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CITATION,
  COUNTS_LINE,
  LEAVING_RULE,
  ONE_LINE_ANSWER,
  REFUSAL_HEADING,
  REFUSED,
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

const BARE_PROBLEM = 'the README shows a local package command without a launcher:';
const importable = (field) =>
  `package.json declares ${field}, which makes the package importable: its three surfaces are the command, the copied file and the Action`;

test('the documents, action.yml and package.json of this repository have no problem', () => {
  assert.deepEqual(docProblems(real), []);
});

test('the README holds the citation block, and the problem names it when it is gone', () => {
  assert.deepEqual(docProblems(everywhere(README, CITATION, '')), ['the README does not hold the citation block']);
});

test('a citation that forgets the reviewed suite revision no longer identifies the comparison', () => {
  assert.deepEqual(docProblems(planted(README, CITATION, CITATION.replace('reviewed suite revision', 'project'))),
    ['the README does not hold the citation block']);
});

for (const address of ['https://meshin.co/spec/evals-baseline/1.0', 'https://meshin.co/spec/evals-baseline/2.0', 'https://meshin.co/resources/evals-baseline/']) {
  test(`an obsolete or unpublished specification is not a public reference: ${address}`, () => {
    for (const page of [README, CONTRIBUTING, SECURITY]) {
      assert.deepEqual(docProblems(appended(page, `See ${address}.`)), [`${labelOf(page)} holds an unsupported address: ${address}`]);
    }
  });
}

for (const [name, field, wrong] of [['a renamed package', 'name', 'renamed'], ['a stale version', 'version', '1.0.0']]) {
  test(`the local installation must agree with package.json even after ${name}`, () => {
    const changed = { ...manifest, [field]: wrong };
    assert.ok(docProblems(withManifest(changed)).includes(`the README lacks the installation for ${changed.name}-${changed.version}.tgz`));
  });
}

for (const text of [
  'npm pack --ignore-scripts',
  'npm install --save-dev ../evals-baseline/evals-baseline-2.0.0.tgz',
  './node_modules/.bin/evals-baseline --version',
  'node_modules/evals-baseline/fixtures/',
]) {
  test(`the local install names the actual packed files and command: ${text}`, () => {
    const problems = docProblems(without(README, text));
    assert.ok(problems.includes(`the README lacks the installation for ${manifest.name}-${manifest.version}.tgz`), problems.join('\n'));
  });
}

test('mentioning the binary in prose and showing its version cannot replace an executable check', () => {
  const path = './node_modules/.bin/evals-baseline';
  const changed = everywhere(README, path, './wrong');
  changed.documents[README] += `\nUse \`${path}\`.\n\n\`\`\`sh\n${path} --version\n\`\`\`\n`;
  assert.deepEqual(docProblems(changed), [`the README lacks the installation for ${manifest.name}-${manifest.version}.tgz`]);
});

test('a stale flag on a continued command is not a separate shell command', () => {
  const changed = appended(README, '```sh\nnode src/cli.mjs \\\n  check x.json \\\n  --treatment good --tolerance 1\n```');
  assert.deepEqual(docProblems(changed), ['the README shows an unsupported invocation: node src/cli.mjs check x.json --treatment good --tolerance 1']);
});

test('the documented binary cannot be silently replaced with another entry point', () => {
  const changed = { ...manifest, bin: { 'evals-baseline': 'dist/action.mjs' } };
  assert.deepEqual(docProblems(withManifest(changed)), ['package.json bin evals-baseline must run src/cli.mjs']);
});

for (const command of [
  'npx evals-baseline verify x.json',
  'npx evals-baseline show x.json',
  'npx evals-baseline check x.json --treatment good --fail',
  'npx evals-baseline check x.json --treatment good --strict',
  'npx evals-baseline record x.json --treatment good --replace',
  'npx evals-baseline record x.json --treatment good --tolerance 0.1',
  'node evals-baseline.mjs check x.json --baseline y --treatment good',
  'node dist/evals-baseline.mjs check x.json --treatment good --trust file.json',
  'node ../../src/cli.mjs check x.json --treatment good --reverse',
  './node_modules/.bin/evals-baseline check x.json',
  'node src/cli.mjs record --treatment good',
  'node src/cli.mjs record --bad --treatment good',
  'node src/cli.mjs record x.json --treatment --json',
  'node src/cli.mjs record x.json --treatment good --json',
  'node src/cli.mjs check x.json --treatment good --treatment better',
  'node src/cli.mjs check x.json --json --treatment good',
  'node src/cli.mjs check x.json --treatment good --json --json',
  'node src/cli.mjs --help check',
  'node src/cli.mjs --version --json',
  'node src/cli.mjs check x.json --treatment good || true',
]) {
  test(`rejects the unsupported command in code spans and transcripts: ${command}`, () => {
    const expected = [`the README shows an unsupported invocation: ${command}`];
    assert.deepEqual(docProblems(withFence([`$ ${command}`])), expected);
    assert.deepEqual(docProblems(appended(README, `Run \`${command}\`.`)), expected);
  });
}

test('reads a bad command following valid output, inside a workflow step and in a tilde fence', () => {
  const command = 'node evals-baseline.mjs check x.json --unknown';
  const expected = [`the README shows an unsupported invocation: ${command}`];
  assert.deepEqual(docProblems(withFence(['$ node evals-baseline.mjs check x.json --treatment good', 'PASS (0)', command])), expected);
  assert.deepEqual(docProblems(appended(README, `~~~yaml\n- run: ${command}\n~~~`)), expected);
});

for (const command of [
  'npx evals-baseline check x.json --treatment good --json',
  'node evals-baseline.mjs check x.json --treatment good',
  'node ../../src/cli.mjs record ./-x.json --treatment good',
  './node_modules/.bin/evals-baseline --version',
  'npx evals-baseline --help',
]) {
  test(`accepts the v2 command: ${command}`, () => {
    assert.deepEqual(docProblems(withFence([command])), []);
  });
}

for (const command of ['evals-baseline check x.json --treatment good', 'evals-baseline --version']) {
  test(`a local install does not put a bare command on PATH: ${command}`, () => {
    const expected = [`${BARE_PROBLEM} ${command}`];
    assert.deepEqual(docProblems(withFence([command])), expected);
    assert.deepEqual(docProblems(withFence([`$ ${command}`])), expected);
    assert.deepEqual(docProblems(appended(README, `Run \`${command}\` now.`)), expected);
  });
}

test('install, uninstall and program names are not bare invocations', () => {
  assert.deepEqual(docProblems(withFence(['$ npm install --save-dev evals-baseline@2.0.0', '$ npm uninstall evals-baseline', '$ npx evals-baseline --help'])), []);
  assert.deepEqual(docProblems(appended(README, 'Install `evals-baseline`, then run `npx evals-baseline --version`.')), []);
});

test('the command after an install still needs a launcher', () => {
  const command = 'evals-baseline record x.json --treatment good';
  assert.deepEqual(docProblems(withFence(['$ npm install --save-dev evals-baseline@2.0.0', `$ ${command}`])), [`${BARE_PROBLEM} ${command}`]);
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

test('a numbered section outside the guides is not a public reference', () => {
  const none = 'and the guides have no numbered sections';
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

test('every table needs a delimiter for the policy to render as a table', () => {
  const header = '| Finding | Meaning and next action |';
  const broken = everywhere('docs/reading-a-report.md', `${header}\n| --- | --- |`, `${header}\n`);
  assert.deepEqual(docProblems(broken), ['docs/reading-a-report.md has no table of finding ids']);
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
