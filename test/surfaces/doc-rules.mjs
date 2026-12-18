import { ACTION_PAGE, CITATION, COMMAND_NAME, CONTRIBUTING, README, REPORT_PAGE, SECURITY } from './doc-constants.mjs';
import { releaseProblems } from './doc-pins.mjs';
import { actionProblems } from './doc-rules-action.mjs';
import { everyDocumentProblems, labelOf } from './doc-rules-all.mjs';
import { contributingProblems } from './doc-rules-contributing.mjs';
import { tableRows } from './doc-tables.mjs';
import { shellBlocks } from './transcript-steps.mjs';

const FINDING_HEADER = /^\| Finding \| Meaning and next action \|$/;
const NODE_MINIMUM = /Node\.js (\d+) or later/g;
const READ_FROM = {
  [ACTION_PAGE]: "the Action's pins, inputs and runtime",
  [REPORT_PAGE]: 'the table of finding ids',
};

const missingPageProblems = (documents) =>
  Object.entries(READ_FROM)
    .filter(([path]) => !(path in documents))
    .map(([path, what]) => `there is no ${path}, and the rules read ${what} from it`);

const citationProblems = (readme) => (readme.includes(CITATION) ? [] : ['the README does not hold the citation block']);

function installProblems(readme, { name, version }) {
  const archive = `${name}-${version}.tgz`;
  const required = [
    'npm pack --ignore-scripts',
    `npm install --save-dev ../${name}/${archive}`,
    `node_modules/${name}/fixtures/`,
  ];
  const launcher = `./node_modules/.bin/${name}`;
  const runnable = shellBlocks(readme).some(([versionLine, check]) =>
    versionLine === `${launcher} --version` && check?.startsWith(`${launcher} check `));
  return runnable && required.every(line => readme.includes(`\`${line}\``)) ? [] : [`the README lacks the installation for ${archive}`];
}

function findingProblems(page, findingIds) {
  const rows = tableRows(page, FINDING_HEADER);
  if (rows === null) return [`${REPORT_PAGE} has no table of finding ids`];
  const listed = rows.map(([id = '']) => id.replaceAll('`', ''));
  return [
    ...findingIds.filter((id) => !listed.includes(id)).map((id) => `the tool prints the finding id ${id}, and ${REPORT_PAGE} does not list it`),
    ...listed.filter((id) => !findingIds.includes(id)).map((id) => `${REPORT_PAGE} lists the finding id ${id}, and the tool never prints it`),
    ...listed.filter((id, index) => listed.indexOf(id) !== index).map(id => `${REPORT_PAGE} lists ${id} more than once`),
    ...rows.flatMap(([, reason], index) => reason ? [] : [`${REPORT_PAGE} does not explain ${listed[index]}`]),
  ];
}

function nodeProblems(documents, manifest) {
  const declared = manifest.engines?.node;
  if (declared === undefined) return ['package.json names no engines.node'];
  return Object.entries(documents).flatMap(([path, text]) => {
    const versions = [...new Set([...text.matchAll(NODE_MINIMUM)].map(([, said]) => said))];
    if (!versions.length && [README, CONTRIBUTING, ACTION_PAGE].includes(path)) {
      return [`${labelOf(path)} does not say which Node.js version it needs`];
    }
    return versions.filter(said => declared !== `>=${said}`)
      .map(said => `${labelOf(path)} says Node.js ${said} or later, and package.json engines.node is ${declared}`);
  });
}

const securityProblems = (security) =>
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.test(security) ? [] : ['the security policy names no address to report to'];

function packageProblems(manifest) {
  const importable = ['exports', 'main', 'module'].filter((field) => field in manifest);
  return [
    ...importable.map(
      (field) => `package.json declares ${field}, which makes the package importable: its three surfaces are the command, the copied file and the Action`,
    ),
    ...(manifest.bin?.[COMMAND_NAME] === undefined ? [`package.json has no bin named ${COMMAND_NAME}, and the documentation tells the reader to run it`] : []),
    ...(manifest.bin?.[COMMAND_NAME] !== undefined && manifest.bin[COMMAND_NAME] !== 'src/cli.mjs' ? [`package.json bin ${COMMAND_NAME} must run src/cli.mjs`] : []),
  ];
}

export function docProblems({ documents, actionYml, packageJson, findingIds }) {
  const manifest = JSON.parse(packageJson);
  return [
    ...missingPageProblems(documents),
    ...citationProblems(documents[README]),
    ...installProblems(documents[README], manifest),
    ...(ACTION_PAGE in documents ? actionProblems(documents[ACTION_PAGE], actionYml) : []),
    ...(REPORT_PAGE in documents ? findingProblems(documents[REPORT_PAGE], findingIds) : []),
    ...releaseProblems(documents, manifest),
    ...nodeProblems(documents, manifest),
    ...everyDocumentProblems(documents, packageJson),
    ...contributingProblems(documents[CONTRIBUTING]),
    ...securityProblems(documents[SECURITY]),
    ...packageProblems(manifest),
  ];
}
