import { COUNTS_LINE, LEAVING_RULE, ONE_LINE_ANSWER, REFUSAL_HEADING, REFUSED, SPECIFICATION_ADDRESS } from './doc-constants.mjs';

function refusalRows(contributing) {
  const lines = contributing.split('\n');
  const heading = lines.indexOf(REFUSAL_HEADING);
  if (heading === -1) return null;
  const table = [];
  for (const line of lines.slice(heading + 1)) {
    if (line.startsWith('|')) table.push(line);
    else if (table.length > 0) break;
  }
  return table.slice(2).map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
}

function refusalProblems(contributing) {
  const rows = refusalRows(contributing);
  if (rows === null) return [`the contributing file has no heading ${REFUSAL_HEADING}`];
  if (rows.length !== REFUSED.length) {
    return [`the contributing file holds ${rows.length} refusals, and the list in doc-constants.mjs holds ${REFUSED.length}`];
  }
  return rows
    .flatMap(([refused, reason], index) => [
      refused === REFUSED[index]
        ? null
        : `refusal ${index + 1} of the contributing file is "${refused}", and doc-constants.mjs has "${REFUSED[index]}"`,
      reason === '' ? `refusal ${index + 1} of the contributing file gives no reason` : null,
    ])
    .filter((problem) => problem !== null);
}

export function contributingProblems(contributing) {
  const required = [
    ['the counts line', COUNTS_LINE],
    ['the one-line answer', ONE_LINE_ANSWER],
    ['the way an entry leaves the list', LEAVING_RULE],
  ];
  return [
    ...required.filter(([, text]) => !contributing.includes(text)).map(([name]) => `the contributing file does not hold ${name}`),
    ...(contributing.includes(SPECIFICATION_ADDRESS) ? [] : ['the contributing file does not link the specification']),
    ...refusalProblems(contributing),
  ];
}
