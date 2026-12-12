import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { README, SITUATIONS_PAGE } from './doc-constants.mjs';
import { readDocuments } from './documents.mjs';
import { ROOT } from './support.mjs';
import { COMMAND_PREFIX, COPY_COMMAND, FIXTURE_FOLDER, PACKAGE_NAME, documentsReadingTheCopy, fixturesRead, registered } from './transcript-specimens.mjs';
import { PROMPT, stepsOf, toolLinePattern } from './transcript-steps.mjs';

const documents = readDocuments(ROOT);

const KIND = {
  shownButNotRegistered: 'a transcript that a document shows and no specimen registers',
  registeredButNotShown: 'a specimen that is registered and that its document does not show',
  shownRepeatedly: 'a specimen that its document shows more than once',
  registeredRepeatedly: 'a specimen that is registered more than once',
  outputWithoutCommand: 'tool output with no command above it',
  outputOfAnotherCommand: 'output under a command that is not the tool',
  fixtureNotPacked: 'a fixture that a specimen reads and the tarball does not hold',
  packedFixtureNotRead: 'a fixture in the tarball that no specimen reads',
  copyCommandMissing: 'the command that copies the packed examples, missing from a document whose transcripts read the copy',
};

function filesInTarball() {
  const packed = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(packed.status, 0, String(packed.error ?? packed.stderr));
  return JSON.parse(packed.stdout)[0].files.map(({ path }) => path);
}

const tarball = filesInTarball();

const keyOf = ({ document, command, output }) => [document, command, ...output].join('\n');
const timesIn = (transcripts, wanted) => transcripts.filter((transcript) => keyOf(transcript) === keyOf(wanted)).length;
const isTheTool = ({ command }) => command?.startsWith(COMMAND_PREFIX) === true;
const hasOutput = ({ output }) => output.length > 0;
const problem = (kind, detail) => `${kind}: ${detail}`;
const where = ({ document, at }) => `${document} line ${at}`;

function problemsAboutRegistrations(shown) {
  return registered.flatMap((specimen) => {
    const timesRegistered = timesIn(registered, specimen);
    const timesShown = timesIn(shown, specimen);
    return [
      timesRegistered > 1 ? problem(KIND.registeredRepeatedly, keyOf(specimen)) : null,
      timesShown === 0 ? problem(KIND.registeredButNotShown, `${specimen.situation}\n${keyOf(specimen)}`) : null,
      timesShown > 1 ? problem(KIND.shownRepeatedly, `${specimen.situation}\n${keyOf(specimen)}`) : null,
    ].filter((found) => found !== null);
  });
}

function problemsAboutPackedFixtures(packed) {
  return [
    ...fixturesRead.filter((path) => !packed.includes(path)).map((path) => problem(KIND.fixtureNotPacked, path)),
    ...packed.filter((path) => path.startsWith(`${FIXTURE_FOLDER}/`) && !fixturesRead.includes(path)).map((path) => problem(KIND.packedFixtureNotRead, path)),
  ];
}

function problemsAboutCopyCommand(documents) {
  return documentsReadingTheCopy
    .filter((document) => !documents[document]?.includes(`${PROMPT}${COPY_COMMAND}`))
    .map((document) => problem(KIND.copyCommandMissing, `${document}: ${COPY_COMMAND}`));
}

function problemsOf(documents, packed = tarball) {
  const isToolLine = toolLinePattern(Object.values(documents).join('\n'));
  const steps = Object.entries(documents).flatMap(([document, text]) =>
    stepsOf(text, isToolLine).map((step) => ({ ...step, document })));
  const shown = steps.filter((step) => isTheTool(step) && hasOutput(step));
  return [
    ...steps.filter((step) => step.command === null && hasOutput(step)).map((step) => problem(KIND.outputWithoutCommand, `${where(step)}\n${step.output.join('\n')}`)),
    ...steps.filter((step) => step.command !== null && !isTheTool(step) && hasOutput(step)).map((step) => problem(KIND.outputOfAnotherCommand, `${where(step)}: ${step.command}`)),
    ...shown.filter((step) => timesIn(registered, step) === 0).map((step) => problem(KIND.shownButNotRegistered, `${where(step)}\n${keyOf(step)}`)),
    ...problemsAboutRegistrations(shown),
    ...problemsAboutPackedFixtures(packed),
    ...problemsAboutCopyCommand(documents),
  ];
}

const kindsOf = (changed, packed) => problemsOf(changed, packed).map((found) => found.split(': ')[0]).sort();

const printedFor = (commandFragment) => registered.find(({ command }) => command.includes(commandFragment));
const fenced = (lines) => `\`\`\`text\n${lines.join('\n')}\n\`\`\``;
const asBlock = ({ command, output }) => fenced([`${PROMPT}${command}`, ...output]);
const withBlock = (lines, document = README) => ({ ...documents, [document]: `${documents[document]}\n${fenced(lines)}\n` });
const without = (document) => Object.fromEntries(Object.entries(documents).filter(([path]) => path !== document));

function planted(document, from, to) {
  const count = documents[document].split(from).length - 1;
  assert.equal(count, 1, `${JSON.stringify(from)} must occur once in ${document}, or the specimen plants nothing`);
  return { ...documents, [document]: documents[document].replace(from, to) };
}

const wrongTranscript = [`${PROMPT}${COMMAND_PREFIX}check x.json`, 'evals-baseline: no findings'];
const moreSamples = () => asBlock(printedFor('run-more-samples'));
const both = [KIND.registeredButNotShown, KIND.shownButNotRegistered].sort();

test('every transcript in every document was printed by a registered specimen, in the document it is registered for, and every registered specimen is shown once', () => {
  assert.deepEqual(problemsOf(documents), []);
});

test('the specimens that read the copied examples are in the situations page, so the copy command is demanded where the reader needs it', () => {
  assert.equal(documentsReadingTheCopy.includes(SITUATIONS_PAGE), true);
});

for (const document of [README, SITUATIONS_PAGE]) {
  test(`goes red on a block that splices the lines of two reports into one, as the composite once did, in ${document}`, () => {
    const fell = printedFor('run-fewer-samples-and-a-drop');
    const swapped = printedFor('run-swapped').output.find((line) => line.startsWith('cases-changed'));
    const composite = [`${PROMPT}${fell.command}`, fell.output[0], fell.output[1], swapped, fell.output.at(-1)];
    assert.deepEqual(kindsOf(withBlock(composite, document)), [KIND.shownButNotRegistered]);
  });
}

test('goes red in both directions on a line of the README that differs by one digit from what the tool prints', () => {
  const edited = planted(README, 'by 0.25, more than the tolerance 0', 'by 0.26, more than the tolerance 0');
  assert.deepEqual(kindsOf(edited), both);
});

test('goes red in both directions on a line of a page that differs by one digit from what the tool prints', () => {
  const edited = planted(SITUATIONS_PAGE, 'is below the baseline 1 over 4 samples by 0.333333', 'is below the baseline 1 over 4 samples by 0.333334');
  assert.deepEqual(kindsOf(edited), both);
});

test('goes red when the block of a situation is deleted from its page, so that its registration has to go with it', () => {
  assert.deepEqual(kindsOf(planted(SITUATIONS_PAGE, moreSamples(), '')), [KIND.registeredButNotShown]);
});

for (const [document, commandFragment] of [[README, `${FIXTURE_FOLDER}/run-worse.json`], [SITUATIONS_PAGE, 'run-nometric']]) {
  test(`goes red on a report that ${document} shows twice`, () => {
    const shown = printedFor(commandFragment);
    assert.equal(shown.document, document);
    assert.deepEqual(kindsOf(withBlock([`${PROMPT}${shown.command}`, ...shown.output], document)), [KIND.shownRepeatedly]);
  });
}

test('goes red on a report that two documents both show, because it is registered for one', () => {
  const twice = { ...documents, [README]: `${documents[README]}\n${moreSamples()}\n` };
  assert.deepEqual(kindsOf(twice), [KIND.shownButNotRegistered]);
});

test('goes red on a report that sits in another document than the one it is registered for', () => {
  const moved = { ...planted(SITUATIONS_PAGE, moreSamples(), ''), [README]: `${documents[README]}\n${moreSamples()}\n` };
  assert.deepEqual(kindsOf(moved), both);
});

test('goes red when a page that holds transcripts is gone, so that deleting a page cannot make the guard pass', () => {
  const kinds = kindsOf(without(SITUATIONS_PAGE));
  const held = registered.filter(({ document }) => document === SITUATIONS_PAGE).length;
  assert.deepEqual(kinds, [...Array(held).fill(KIND.registeredButNotShown), KIND.copyCommandMissing].sort());
});

test('goes red on a transcript in a page that no specimen registers, however new the page is', () => {
  assert.deepEqual(kindsOf({ ...documents, 'docs/new.md': fenced(wrongTranscript) }), [KIND.shownButNotRegistered]);
});

for (const document of ['CONTRIBUTING.md', 'SECURITY.md']) {
  test(`goes red on a wrong transcript in ${document}, because the guard reads every document and not only the README and the pages`, () => {
    assert.deepEqual(kindsOf(withBlock(wrongTranscript, document)), [KIND.shownButNotRegistered]);
  });
}

test('goes red on output under a command that is not the tool, because the tool did not print it', () => {
  const found = withBlock([`${PROMPT}npm install --save-dev ${PACKAGE_NAME}`, 'added 1 package'], SITUATIONS_PAGE);
  assert.deepEqual(kindsOf(found), [KIND.outputOfAnotherCommand]);
});

test('goes red on tool output with no command above it, even when it is one finding line alone', () => {
  const findingLine = printedFor('run-nometric').output.find((line) => line.startsWith('missing-metric'));
  assert.deepEqual(kindsOf(withBlock([findingLine], SITUATIONS_PAGE)), [KIND.outputWithoutCommand]);
});

test('stays green on blocks that are not transcripts: a workflow step, and a command with no output under it', () => {
  assert.deepEqual(problemsOf(withBlock(['- run: npx promptfoo@0.125.1 eval --output results.json', '  if: always()'], SITUATIONS_PAGE)), []);
  assert.deepEqual(problemsOf(withBlock([`${PROMPT}npm install --save-dev ${PACKAGE_NAME}`], README)), []);
});

test('goes red on a specimen that reads fixtures the tarball does not hold', () => {
  const kinds = kindsOf(documents, tarball.filter((path) => !path.startsWith(`${FIXTURE_FOLDER}/`)));
  assert.equal(kinds.length, fixturesRead.length);
  assert.deepEqual([...new Set(kinds)], [KIND.fixtureNotPacked]);
});

test('goes red on a fixture in the tarball that no specimen reads, so that the package carries no dead weight', () => {
  assert.deepEqual(kindsOf(documents, [...tarball, `${FIXTURE_FOLDER}/run-injection.json`]), [KIND.packedFixtureNotRead]);
});

test('goes red on a page that sends the reader to copy a folder the tarball does not hold', () => {
  assert.deepEqual(kindsOf(planted(SITUATIONS_PAGE, COPY_COMMAND, 'cp -R examples copy')), [KIND.copyCommandMissing]);
});
