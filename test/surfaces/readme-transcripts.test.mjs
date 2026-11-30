import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cli } from '../../src/command.mjs';
import { promptfooFile } from '../support/command.mjs';
import { makeIo } from '../support/io.mjs';
import { ROOT } from './support.mjs';

const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

const FIXTURE_FOLDER = 'fixtures/promptfoo';
const INSTALLED_EXAMPLES = `node_modules/${manifest.name}/${FIXTURE_FOLDER}`;
const COPY_COMMAND = `cp -R ${INSTALLED_EXAMPLES} ${manifest.name}-examples`;
const COMMAND_PREFIX = `npx ${manifest.name} `;
const PROMPT = '$ ';
const FENCED_BLOCK = /^```[^\n]*\n([\s\S]*?)^```$/gm;
const FINDING_TABLE_ROW = /^\| `([a-z]+(?:-[a-z]+)+)` \|/gm;
const NON_FINDING_LINE_STARTS = ['evals-baseline(?: \\d|:)', 'date: baseline recorded ', 'note: ', 'replaced: ', 'metric "'];

const KIND = {
  shownButNotRegistered: 'a transcript the README shows and no specimen registers',
  registeredButNotShown: 'a specimen that is registered and that the README does not show',
  shownRepeatedly: 'a specimen that the README shows more than once',
  registeredRepeatedly: 'a specimen that is registered more than once',
  outputWithoutCommand: 'tool output with no command above it',
  outputOfAnotherCommand: 'output under a command that is not the tool',
  fixtureNotPacked: 'a fixture that a specimen reads and the tarball does not hold',
  packedFixtureNotRead: 'a fixture in the tarball that no specimen reads',
  copyCommandMissing: 'the command that copies the packed examples',
};

const examplesFolder = (...fixtures) => fixtures.map((fixture) => ({ path: fixture, fixture }));
const packedExample = (fixture) => ({ path: `${INSTALLED_EXAMPLES}/${fixture}`, fixture });
const yourRunFile = (fixture) => ({ path: 'results.json', fixture });

const SPECIMENS = [
  {
    situation: 'a stranger checks the example run that ships in the package',
    files: [packedExample('run-worse.json'), packedExample('evals-baseline.json')],
    commands: [['check', `${INSTALLED_EXAMPLES}/run-worse.json`, '--baseline', `${INSTALLED_EXAMPLES}/evals-baseline.json`, '--strict']],
  },
  {
    situation: 'the first record of a run file, then a check of the same file',
    files: [yourRunFile('run-good.json')],
    commands: [['record', 'results.json', '--tolerance', '0'], ['check', 'results.json']],
  },
  {
    situation: 'a record that gives no tolerance',
    files: [yourRunFile('run-good.json')],
    commands: [['record', 'results.json']],
  },
  {
    situation: 'a score fell',
    files: examplesFolder('evals-baseline.json', 'run-worse.json'),
    commands: [['check', 'run-worse.json', '--strict']],
  },
  {
    situation: 'fewer samples than the baseline holds, and a score fell',
    files: examplesFolder('evals-baseline.json', 'planted/run-fewer-samples-and-a-drop.json'),
    commands: [['check', 'planted/run-fewer-samples-and-a-drop.json', '--strict']],
  },
  {
    situation: 'a metric disappeared from the run',
    files: examplesFolder('evals-baseline.json', 'run-nometric.json'),
    commands: [['check', 'run-nometric.json', '--strict']],
  },
  {
    situation: 'a test failed to run',
    files: examplesFolder('evals-baseline.json', 'run-error-one.json'),
    commands: [['check', 'run-error-one.json', '--strict']],
  },
  {
    situation: 'the tests are not the ones that were recorded',
    files: examplesFolder('evals-baseline.json', 'run-swapped.json'),
    commands: [['check', 'run-swapped.json', '--strict']],
  },
  {
    situation: 'more samples than the baseline holds',
    files: examplesFolder('evals-baseline.json', 'planted/run-more-samples.json'),
    commands: [['check', 'planted/run-more-samples.json', '--strict']],
  },
  {
    situation: 'the run file does not exist',
    files: examplesFolder('evals-baseline.json'),
    commands: [['check', 'missing.json']],
  },
  {
    situation: 'the baseline does not exist',
    files: examplesFolder('run-good.json'),
    commands: [['check', 'run-good.json', '--baseline', 'missing-baseline.json', '--strict']],
  },
  {
    situation: 'a run with no named metric',
    files: examplesFolder('evals-baseline.json', 'run-unnamed.json'),
    commands: [['record', 'run-unnamed.json', '--tolerance', '0']],
  },
  {
    situation: 'a tolerance that disagrees with the one the baseline holds',
    files: examplesFolder('evals-baseline.json', 'run-good.json'),
    commands: [['record', 'run-good.json', '--tolerance', '0.05']],
  },
  {
    situation: 'a record over a baseline that it would change, refused and then replaced',
    files: examplesFolder('evals-baseline.json', 'run-worse.json'),
    commands: [['record', 'run-worse.json'], ['record', 'run-worse.json', '--replace']],
  },
  {
    situation: 'what the reader took from a run file',
    files: examplesFolder('run-good.json'),
    commands: [['show', 'run-good.json']],
  },
];

const projectOf = (files) => makeIo(Object.fromEntries(files.map(({ path, fixture }) => [path, promptfooFile(fixture)])));

function printedBy({ situation, files, commands }) {
  const project = projectOf(files);
  return commands.map((argv) => {
    const { stdout, stderr } = cli(argv, project);
    return { situation, command: `${COMMAND_PREFIX}${argv.join(' ')}`, output: [...stdout, ...stderr] };
  });
}

function filesInTarball() {
  const packed = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(packed.status, 0, String(packed.error ?? packed.stderr));
  return JSON.parse(packed.stdout)[0].files.map(({ path }) => path);
}

const registered = SPECIMENS.flatMap(printedBy);
const tarball = filesInTarball();
const fixturesRead = [...new Set(SPECIMENS.flatMap(({ files }) => files.map(({ fixture }) => `${FIXTURE_FOLDER}/${fixture}`)))];

const keyOf = ({ command, output }) => [command, ...output].join('\n');
const timesIn = (transcripts, wanted) => transcripts.filter((transcript) => keyOf(transcript) === keyOf(wanted)).length;

const lineNumberAt = (text, index) => text.slice(0, index).split('\n').length;
const withoutTrailingBlankLines = (lines) => lines.slice(0, lines.findLastIndex((line) => line !== '') + 1);

function toolLinePattern(text) {
  const findingNames = [...text.matchAll(FINDING_TABLE_ROW)].map(([, name]) => `${name}[ :]`);
  return new RegExp(`^(?:${[...NON_FINDING_LINE_STARTS, ...findingNames].join('|')})`);
}

function stepsOfBlock(lines, firstLine) {
  const steps = [];
  lines.forEach((line, offset) => {
    if (line.startsWith(PROMPT)) steps.push({ command: line.slice(PROMPT.length), output: [], at: firstLine + offset });
    else if (steps.length === 0) steps.push({ command: null, output: [line], at: firstLine + offset });
    else steps.at(-1).output.push(line);
  });
  return steps.map((step) => ({ ...step, output: withoutTrailingBlankLines(step.output) }));
}

function stepsOf(text) {
  const isToolLine = toolLinePattern(text);
  return [...text.matchAll(FENCED_BLOCK)]
    .map((block) => ({ lines: block[1].replace(/\n$/, '').split('\n'), firstLine: lineNumberAt(text, block.index) + 1 }))
    .filter(({ lines }) => lines.some((line) => line.startsWith(PROMPT) || isToolLine.test(line)))
    .flatMap(({ lines, firstLine }) => stepsOfBlock(lines, firstLine));
}

const isTheTool = ({ command }) => command?.startsWith(COMMAND_PREFIX) === true;
const hasOutput = ({ output }) => output.length > 0;
const problem = (kind, detail) => `${kind}: ${detail}`;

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

function problemsOf(text, packed = tarball) {
  const steps = stepsOf(text);
  const shown = steps.filter((step) => isTheTool(step) && hasOutput(step));
  return [
    ...steps.filter((step) => step.command === null && hasOutput(step)).map(({ at, output }) => problem(KIND.outputWithoutCommand, `README line ${at}\n${output.join('\n')}`)),
    ...steps.filter((step) => step.command !== null && !isTheTool(step) && hasOutput(step)).map(({ at, command }) => problem(KIND.outputOfAnotherCommand, `README line ${at}: ${command}`)),
    ...shown.filter((step) => timesIn(registered, step) === 0).map((step) => problem(KIND.shownButNotRegistered, `README line ${step.at}\n${keyOf(step)}`)),
    ...problemsAboutRegistrations(shown),
    ...problemsAboutPackedFixtures(packed),
    ...(text.includes(`${PROMPT}${COPY_COMMAND}`) ? [] : [problem(KIND.copyCommandMissing, COPY_COMMAND)]),
  ];
}

const kindsOf = (text, packed) => problemsOf(text, packed).map((found) => found.split(': ')[0]).sort();

const printedFor = (commandFragment) => registered.find(({ command }) => command.includes(commandFragment));
const fenced = (lines) => `\`\`\`text\n${lines.join('\n')}\n\`\`\``;
const asBlock = ({ command, output }) => fenced([`${PROMPT}${command}`, ...output]);
const withBlock = (lines) => `${readme}\n${fenced(lines)}\n`;

function planted(from, to) {
  const count = readme.split(from).length - 1;
  assert.equal(count, 1, `${JSON.stringify(from)} must occur once in the README, or the specimen plants nothing`);
  return readme.replace(from, to);
}

test('every transcript in the README was printed by a registered specimen, and every registered specimen is shown once', () => {
  assert.deepEqual(problemsOf(readme), []);
});

test('goes red on a block that splices the lines of two reports into one, as the composite once did', () => {
  const fell = printedFor('run-fewer-samples-and-a-drop');
  const swapped = printedFor('run-swapped').output.find((line) => line.startsWith('cases-changed'));
  const composite = [`${PROMPT}${fell.command}`, fell.output[0], fell.output[1], swapped, fell.output.at(-1)];
  assert.deepEqual(kindsOf(withBlock(composite)), [KIND.shownButNotRegistered]);
});

test('goes red in both directions on a line that differs by one digit from what the tool prints', () => {
  const edited = planted('is below the baseline 1 over 4 samples by 0.333333', 'is below the baseline 1 over 4 samples by 0.333334');
  assert.deepEqual(kindsOf(edited), [KIND.registeredButNotShown, KIND.shownButNotRegistered].sort());
});

test('goes red when a row of the gallery is deleted, so that its registration has to go with it', () => {
  const row = asBlock(printedFor('run-more-samples'));
  assert.deepEqual(kindsOf(planted(row, '')), [KIND.registeredButNotShown]);
});

test('goes red on a report that the README shows twice', () => {
  const nometric = printedFor('run-nometric');
  assert.deepEqual(kindsOf(withBlock([`${PROMPT}${nometric.command}`, ...nometric.output])), [KIND.shownRepeatedly]);
});

test('goes red on output under a command that is not the tool, because the tool did not print it', () => {
  assert.deepEqual(kindsOf(withBlock([`${PROMPT}npm install --save-dev ${manifest.name}`, 'added 1 package'])), [KIND.outputOfAnotherCommand]);
});

test('goes red on tool output with no command above it, even when it is one finding line alone', () => {
  const findingLine = printedFor('run-nometric').output.find((line) => line.startsWith('missing-metric'));
  assert.deepEqual(kindsOf(withBlock([findingLine])), [KIND.outputWithoutCommand]);
});

test('goes red on a specimen that reads fixtures the tarball does not hold', () => {
  const kinds = kindsOf(readme, tarball.filter((path) => !path.startsWith(`${FIXTURE_FOLDER}/`)));
  assert.equal(kinds.length, fixturesRead.length);
  assert.deepEqual([...new Set(kinds)], [KIND.fixtureNotPacked]);
});

test('goes red on a fixture in the tarball that no specimen reads, so that the package carries no dead weight', () => {
  assert.deepEqual(kindsOf(readme, [...tarball, `${FIXTURE_FOLDER}/run-injection.json`]), [KIND.packedFixtureNotRead]);
});

test('goes red on a README that sends the reader to copy a folder the tarball does not hold', () => {
  assert.deepEqual(kindsOf(planted(COPY_COMMAND, 'cp -R examples copy')), [KIND.copyCommandMissing]);
});
