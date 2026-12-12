import { COMMAND_NAME, CONTRIBUTING, README, SECURITY, SPECIFICATION_ADDRESS } from './doc-constants.mjs';

const FLAGS_BY_VERB = { check: ['--baseline', '--strict'], record: ['--baseline', '--tolerance', '--replace'], show: [] };
const MESHIN_ADDRESS = /https?:\/\/(?:www\.)?meshin\.co[^\s)>\]'"`]*/g;
const LEFTOVER_MARKER = /\b(?:TODO|TBD|FIXME)\b/g;
const DECISION_OUTSIDE = /\bL\d{2}\b/g;
const SECTION_NUMBER = /\bsections? \d+(?:\.\d+)?/gi;
const NPM_SCRIPT = /\bnpm run ([\w:-]+)/g;
const TRAILING_PUNCTUATION = /[.,;:]+$/;
const COMMAND = /^(?:npx )?(?:evals-baseline|node evals-baseline\.mjs)\s/;
const COMMAND_PARTS = /^(?:npx )?(?:evals-baseline|node evals-baseline\.mjs)\s+(\S+)(.*)$/;
const BANNER = /^(?:npx )?evals-baseline \d+\.\d+\.\d+\S* \(specification \d+\.\d+\)(?: |$)/;
const LABELS = { [README]: 'the README', [CONTRIBUTING]: 'the contributing file', [SECURITY]: 'the security policy' };

export const labelOf = (path) => LABELS[path] ?? path;
export const unique = (values) => [...new Set(values)];

function addressProblems(label, text) {
  return unique((text.match(MESHIN_ADDRESS) ?? []).map((address) => address.replace(TRAILING_PUNCTUATION, '')))
    .filter((address) => address !== SPECIFICATION_ADDRESS)
    .map((address) => `${label} holds an address on meshin.co that is not the specification's: ${address}`);
}

function leftoverProblems(label, text) {
  const markers = unique(text.match(LEFTOVER_MARKER) ?? []).map((marker) => `${label} holds a leftover marker: ${marker}`);
  const outside = unique(text.match(DECISION_OUTSIDE) ?? []).map(
    (decision) => `${label} holds a reference to a decision outside this repository: ${decision}`,
  );
  const numbered = unique((text.match(SECTION_NUMBER) ?? []).map((citation) => citation.toLowerCase())).map(
    (citation) => `${label} cites "${citation}", and the published specification has no numbered sections`,
  );
  return [...markers, ...outside, ...numbered];
}

function commandsIn(text) {
  const fenced = /^```[^\n]*\n([\s\S]*?)^```/gm;
  const lines = [...text.matchAll(fenced)].flatMap(([, body]) => body.split('\n'));
  const spans = [...text.replace(fenced, '').matchAll(/`([^`\n]+)`/g)].map(([, span]) => span);
  return [...lines, ...spans]
    .map((candidate) => candidate.trim().replace(/^\$ /, ''))
    .filter((candidate) => COMMAND.test(candidate) && !BANNER.test(candidate));
}

function commandProblem(label, command) {
  const [, verb, rest] = COMMAND_PARTS.exec(command);
  const known = Object.hasOwn(FLAGS_BY_VERB, verb);
  if (!known && verb !== '--version') return `${label} shows a command with a verb that does not exist: ${command}`;
  const flags = rest.match(/--[a-z-]+/g) ?? [];
  if (known && !flags.every((flag) => FLAGS_BY_VERB[verb].includes(flag))) {
    return `${label} shows a command with a flag its verb does not take: ${command}`;
  }
  const bare = `${label} shows ${COMMAND_NAME} without npx, which is not on the PATH after npm install --save-dev:`;
  return command.startsWith(`${COMMAND_NAME} `) ? `${bare} ${command}` : null;
}

const commandProblems = (label, text) => commandsIn(text).map((command) => commandProblem(label, command)).filter((problem) => problem !== null);

function scriptProblems(label, text, declared) {
  return unique([...text.matchAll(NPM_SCRIPT)].map(([, name]) => name))
    .filter((name) => !declared.includes(name))
    .map((name) => `${label} says npm run ${name}, and package.json declares no script of that name`);
}

export function everyDocumentProblems(documents, packageJson) {
  const declared = Object.keys(JSON.parse(packageJson).scripts ?? {});
  return Object.entries(documents).flatMap(([path, text]) => {
    const label = labelOf(path);
    return [
      ...addressProblems(label, text),
      ...leftoverProblems(label, text),
      ...commandProblems(label, text),
      ...scriptProblems(label, text, declared),
    ];
  });
}
