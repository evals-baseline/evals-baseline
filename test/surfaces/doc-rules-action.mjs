import { parseActionYml } from '../../build/lib/action-yml.mjs';
import { COMMITTED_DIRECTORY, COPY_FILE } from '../../build/lib/layout.mjs';
import { ACTION_PAGE, COMMIT_PLACEHOLDER } from './doc-constants.mjs';
import { tableRows } from './doc-tables.mjs';

const COMMIT_REFERENCE = `(?:${COMMIT_PLACEHOLDER}|[0-9a-f]{40})`;
const COMMIT_PINNED_ACTION = new RegExp(`evals-baseline/evals-baseline@${COMMIT_REFERENCE}`);
const COMMIT_PINNED_COPY = new RegExp(
  `evals-baseline/evals-baseline/${COMMIT_REFERENCE}/${COMMITTED_DIRECTORY}/${COPY_FILE.replace('.', '\\.')}`,
);
const REQUIRED_CELL = 'none, required';
const INPUT_HEADER = /^\|\s*Input\s*\|\s*Default\s*\|/;

function pinProblems(page) {
  const pinned = page.search(COMMIT_PINNED_ACTION);
  const firstTag = page.search(/\bv1\b/);
  return [
    pinned === -1 ? `${ACTION_PAGE} has no Action line pinned to a full-length commit SHA` : null,
    firstTag !== -1 && (pinned === -1 || firstTag < pinned) ? `${ACTION_PAGE} names the v1 tag before it names a commit` : null,
    page.search(COMMIT_PINNED_COPY) === -1 ? `${ACTION_PAGE} has no copy line pinned to a full-length commit SHA` : null,
  ].filter((problem) => problem !== null);
}

function mentionProblems(page) {
  const required = [
    ['contents: read', `${ACTION_PAGE} does not tell the reader to grant contents: read`],
    ['PROMPTFOO_FAILED_TEST_EXIT_CODE', `${ACTION_PAGE} does not mention PROMPTFOO_FAILED_TEST_EXIT_CODE`],
    ['if: always()', `${ACTION_PAGE} does not mention if: always()`],
  ];
  return required.filter(([text]) => !page.includes(text)).map(([, problem]) => problem);
}

function describeInputDifference(name, cell, declared) {
  const required = declared.required === 'true' && declared.default === undefined;
  const expected = required ? REQUIRED_CELL : `\`${declared.default}\``;
  if (cell === expected) return null;
  const pageDefault = cell.replaceAll('`', '');
  if (required) return `${ACTION_PAGE} gives the Action input ${name} the default ${pageDefault}, and action.yml makes it required`;
  if (cell === REQUIRED_CELL) return `${ACTION_PAGE} makes the Action input ${name} required, and action.yml gives it the default ${declared.default}`;
  return `${ACTION_PAGE} gives the Action input ${name} the default ${pageDefault}, and action.yml gives it ${declared.default}`;
}

function inputProblems(page, actionYml) {
  const { inputs = {}, outputs = {} } = parseActionYml(actionYml);
  const rows = (tableRows(page, INPUT_HEADER) ?? []).map(([name, cell]) => ({ name: name.replaceAll('`', ''), cell }));
  const listed = rows.flatMap(({ name, cell }) => {
    if (!(name in inputs)) return [`${ACTION_PAGE} lists the Action input ${name}, and action.yml does not declare it`];
    return [describeInputDifference(name, cell, inputs[name])].filter((problem) => problem !== null);
  });
  const named = new Set(rows.map(({ name }) => name));
  const unlisted = Object.keys(inputs)
    .filter((name) => !named.has(name))
    .map((name) => `action.yml declares the input ${name}, and ${ACTION_PAGE} does not list it`);
  const outputsNotMentioned = Object.keys(outputs)
    .filter((name) => !page.includes(`\`${name}\``))
    .map((name) => `${ACTION_PAGE} does not mention the Action output ${name}`);
  return [...listed, ...unlisted, ...outputsNotMentioned];
}

function runtimeProblems(page, actionYml) {
  const using = parseActionYml(actionYml).runs?.using;
  return using !== undefined && page.includes(`\`${using}\``) ? [] : [`${ACTION_PAGE} does not name the Action runtime ${using} that action.yml declares`];
}

export const actionProblems = (page, actionYml) => [
  ...pinProblems(page),
  ...mentionProblems(page),
  ...inputProblems(page, actionYml),
  ...runtimeProblems(page, actionYml),
];
