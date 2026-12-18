import { COMMAND_NAME, CONTRIBUTING, README, SECURITY } from './doc-constants.mjs';
import { fencesOf, shellLines } from './transcript-steps.mjs';

const MESHIN_ADDRESS = /https?:\/\/(?:www\.)?meshin\.co[^\s)>\]'"`]*/g;
const LEFTOVER_MARKER = /\b(?:TODO|TBD|FIXME)\b/g;
const DECISION_OUTSIDE = /\bL\d{2}\b/g;
const SECTION_NUMBER = /\bsections? \d+(?:\.\d+)?/gi;
const NPM_SCRIPT = /\bnpm run ([\w:-]+)/g;
const TRAILING_PUNCTUATION = /[.,;:]+$/;
const COMMAND = /^(evals-baseline|npx(?: --no-install)? evals-baseline|(?:\.\/)?node_modules\/\.bin\/evals-baseline|node (?:[^\s]*\/)?(?:evals-baseline|cli)\.mjs)(?:\s+(.*))?$/;
const ARGUMENTS = /^(?:--help|--version|check (?!-)\S+ --treatment (?!-)\S+(?: --json)?|record (?!-)\S+ --treatment (?!-)\S+)$/;
const LABELS = { [README]: 'the README', [CONTRIBUTING]: 'the contributing file', [SECURITY]: 'the security policy' };

export const labelOf = (path) => LABELS[path] ?? path;
export const unique = (values) => [...new Set(values)];

function addressProblems(label, text) {
  return unique((text.match(MESHIN_ADDRESS) ?? []).map((address) => address.replace(TRAILING_PUNCTUATION, '')))
    .map((address) => `${label} holds an unsupported address: ${address}`);
}

function leftoverProblems(label, text) {
  const markers = unique(text.match(LEFTOVER_MARKER) ?? []).map((marker) => `${label} holds a leftover marker: ${marker}`);
  const outside = unique(text.match(DECISION_OUTSIDE) ?? []).map(
    (decision) => `${label} holds a reference to a decision outside this repository: ${decision}`,
  );
  const numbered = unique((text.match(SECTION_NUMBER) ?? []).map((citation) => citation.toLowerCase())).map(
    (citation) => `${label} cites "${citation}", and the guides have no numbered sections`,
  );
  return [...markers, ...outside, ...numbered];
}

function commandProblems(label, text) {
  const problems = [];
  const prose = text.split('\n');
  const check = (line, inline) => {
    const command = line.trim().replace(/^(?:\$ |(?:- )?run:\s+)/, '');
    const match = COMMAND.exec(command);
    if (!match || (inline && !match[2] && [COMMAND_NAME, './node_modules/.bin/evals-baseline'].includes(command))) return;
    if (match[1] === COMMAND_NAME) problems.push(`${label} shows a local package command without a launcher: ${command}`);
    else if (!ARGUMENTS.test(match[2] ?? '')) problems.push(`${label} shows an unsupported invocation: ${command}`);
  };
  for (const { at, lines, closed, language } of fencesOf(text)) {
    if (!closed) problems.push(`${label} has an unclosed fence at line ${at - 1}`);
    for (const line of language === 'sh' ? shellLines(lines) : lines) check(line, false);
    prose.fill('', at - 2, at + lines.length);
  }
  for (const [, span] of prose.join('\n').matchAll(/`([^`\n]+)`/g)) check(span, true);
  return problems;
}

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
