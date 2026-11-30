import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cli } from '../../src/command.mjs';
import { promptfooFile } from '../support/command.mjs';
import { BASELINE_PAGE, README, SITUATIONS_PAGE } from './doc-constants.mjs';
import { makeIo } from '../support/io.mjs';
import { ROOT } from './support.mjs';

export const PACKAGE_NAME = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).name;
export const FIXTURE_FOLDER = 'fixtures/promptfoo';
export const INSTALLED_EXAMPLES = `node_modules/${PACKAGE_NAME}/${FIXTURE_FOLDER}`;
export const COPY_COMMAND = `cp -R ${INSTALLED_EXAMPLES} ${PACKAGE_NAME}-examples`;
export const COMMAND_PREFIX = `npx ${PACKAGE_NAME} `;

const examplesFolder = (...fixtures) => fixtures.map((fixture) => ({ path: fixture, fixture, copied: true }));
const packedExample = (fixture) => ({ path: `${INSTALLED_EXAMPLES}/${fixture}`, fixture });
const yourRunFile = (fixture) => ({ path: 'results.json', fixture });

export const SPECIMENS = [
  {
    document: README,
    situation: 'a stranger checks the example run that ships in the package',
    files: [packedExample('run-worse.json'), packedExample('evals-baseline.json')],
    commands: [['check', `${INSTALLED_EXAMPLES}/run-worse.json`, '--baseline', `${INSTALLED_EXAMPLES}/evals-baseline.json`, '--strict']],
  },
  {
    document: README,
    situation: 'the first record of a run file, then a check of the same file',
    files: [yourRunFile('run-good.json')],
    commands: [['record', 'results.json', '--tolerance', '0'], ['check', 'results.json']],
  },
  {
    document: README,
    situation: 'a record that gives no tolerance',
    files: [yourRunFile('run-good.json')],
    commands: [['record', 'results.json']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'a score fell',
    files: examplesFolder('evals-baseline.json', 'run-worse.json'),
    commands: [['check', 'run-worse.json', '--strict']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'fewer samples than the baseline holds, and a score fell',
    files: examplesFolder('evals-baseline.json', 'planted/run-fewer-samples-and-a-drop.json'),
    commands: [['check', 'planted/run-fewer-samples-and-a-drop.json', '--strict']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'a metric disappeared from the run',
    files: examplesFolder('evals-baseline.json', 'run-nometric.json'),
    commands: [['check', 'run-nometric.json', '--strict']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'a test failed to run',
    files: examplesFolder('evals-baseline.json', 'run-error-one.json'),
    commands: [['check', 'run-error-one.json', '--strict']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'the tests are not the ones that were recorded',
    files: examplesFolder('evals-baseline.json', 'run-swapped.json'),
    commands: [['check', 'run-swapped.json', '--strict']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'more samples than the baseline holds',
    files: examplesFolder('evals-baseline.json', 'planted/run-more-samples.json'),
    commands: [['check', 'planted/run-more-samples.json', '--strict']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'the run file does not exist',
    files: examplesFolder('evals-baseline.json'),
    commands: [['check', 'missing.json']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'the baseline does not exist',
    files: examplesFolder('run-good.json'),
    commands: [['check', 'run-good.json', '--baseline', 'missing-baseline.json', '--strict']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'a run with no named metric',
    files: examplesFolder('evals-baseline.json', 'run-unnamed.json'),
    commands: [['record', 'run-unnamed.json', '--tolerance', '0']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'a tolerance that disagrees with the one the baseline holds',
    files: examplesFolder('evals-baseline.json', 'run-good.json'),
    commands: [['record', 'run-good.json', '--tolerance', '0.05']],
  },
  {
    document: SITUATIONS_PAGE,
    situation: 'a record over a baseline that it would change, refused and then replaced',
    files: examplesFolder('evals-baseline.json', 'run-worse.json'),
    commands: [['record', 'run-worse.json'], ['record', 'run-worse.json', '--replace']],
  },
  {
    document: BASELINE_PAGE,
    situation: 'what the reader took from a run file',
    files: examplesFolder('run-good.json'),
    commands: [['show', 'run-good.json']],
  },
];

const projectOf = (files) => makeIo(Object.fromEntries(files.map(({ path, fixture }) => [path, promptfooFile(fixture)])));

function printedBy({ situation, document, files, commands }) {
  const project = projectOf(files);
  return commands.map((argv) => {
    const { stdout, stderr } = cli(argv, project);
    return { situation, document, command: `${COMMAND_PREFIX}${argv.join(' ')}`, output: [...stdout, ...stderr] };
  });
}

export const registered = SPECIMENS.flatMap(printedBy);
export const fixturesRead = [...new Set(SPECIMENS.flatMap(({ files }) => files.map(({ fixture }) => `${FIXTURE_FOLDER}/${fixture}`)))];
export const documentsReadingTheCopy = [...new Set(SPECIMENS.filter(({ files }) => files.some(({ copied }) => copied)).map(({ document }) => document))];
