import { ACTION_PAGE, CITATION, COMMAND_NAME, CONTRIBUTING, README, REPORT_PAGE, SECURITY } from './doc-constants.mjs';
import { pinConsistencyProblems } from './doc-pins.mjs';
import { actionProblems } from './doc-rules-action.mjs';
import { everyDocumentProblems, labelOf } from './doc-rules-all.mjs';
import { contributingProblems } from './doc-rules-contributing.mjs';
import { tableRows } from './doc-tables.mjs';

const FINDING_HEADER = /^\|\s*Finding\s*\|/;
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

function installProblems(readme, packageJson) {
  const { name } = JSON.parse(packageJson);
  return readme.includes(`npm install --save-dev ${name}`) ? [] : [`the README does not hold an npm install line for ${name}`];
}

function findingProblems(page, findingIds) {
  const rows = tableRows(page, FINDING_HEADER);
  if (rows === null) return [`${REPORT_PAGE} has no table of finding ids`];
  const listed = rows.map(([id]) => id.replaceAll('`', ''));
  return [
    ...findingIds.filter((id) => !listed.includes(id)).map((id) => `the tool prints the finding id ${id}, and ${REPORT_PAGE} does not list it`),
    ...listed.filter((id) => !findingIds.includes(id)).map((id) => `${REPORT_PAGE} lists the finding id ${id}, and the tool never prints it`),
  ];
}

function nodeProblems(documents, packageJson) {
  const declared = JSON.parse(packageJson).engines?.node;
  if (declared === undefined) return ['package.json names no engines.node'];
  const readmeSays = [...documents[README].matchAll(NODE_MINIMUM)];
  if (readmeSays.length === 0) return ['the README does not say which Node.js version it needs'];
  return Object.entries(documents).flatMap(([path, text]) =>
    [...new Set([...text.matchAll(NODE_MINIMUM)].map(([, said]) => said))]
      .filter((said) => declared !== `>=${said}`)
      .map((said) => `${labelOf(path)} says Node.js ${said} or later, and package.json engines.node is ${declared}`),
  );
}

const securityProblems = (security) =>
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.test(security) ? [] : ['the security policy names no address to report to'];

function packageProblems(packageJson) {
  const manifest = JSON.parse(packageJson);
  const importable = ['exports', 'main', 'module'].filter((field) => field in manifest);
  return [
    ...importable.map(
      (field) => `package.json declares ${field}, which makes the package importable: its three surfaces are the command, the copied file and the Action`,
    ),
    ...(manifest.bin?.[COMMAND_NAME] === undefined ? [`package.json has no bin named ${COMMAND_NAME}, and the documentation tells the reader to run it`] : []),
  ];
}

export function docProblems({ documents, actionYml, packageJson, findingIds }) {
  return [
    ...missingPageProblems(documents),
    ...citationProblems(documents[README]),
    ...installProblems(documents[README], packageJson),
    ...(ACTION_PAGE in documents ? actionProblems(documents[ACTION_PAGE], actionYml) : []),
    ...(REPORT_PAGE in documents ? findingProblems(documents[REPORT_PAGE], findingIds) : []),
    ...pinConsistencyProblems(documents),
    ...nodeProblems(documents, packageJson),
    ...everyDocumentProblems(documents, packageJson),
    ...contributingProblems(documents[CONTRIBUTING]),
    ...securityProblems(documents[SECURITY]),
    ...packageProblems(packageJson),
  ];
}
