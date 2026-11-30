export const PROMPT = '$ ';

const FENCED_BLOCK = /^```[^\n]*\n([\s\S]*?)^```$/gm;
const FINDING_TABLE_ROW = /^\| `([a-z]+(?:-[a-z]+)+)` \|/gm;
const NON_FINDING_LINE_STARTS = ['evals-baseline(?: \\d|:)', 'date: baseline recorded ', 'note: ', 'replaced: ', 'metric "'];

const lineNumberAt = (text, index) => text.slice(0, index).split('\n').length;
const withoutTrailingBlankLines = (lines) => lines.slice(0, lines.findLastIndex((line) => line !== '') + 1);

export function toolLinePattern(text) {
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

export function stepsOf(text, isToolLine) {
  return [...text.matchAll(FENCED_BLOCK)]
    .map((block) => ({ lines: block[1].replace(/\n$/, '').split('\n'), firstLine: lineNumberAt(text, block.index) + 1 }))
    .filter(({ lines }) => lines.some((line) => line.startsWith(PROMPT) || isToolLine.test(line)))
    .flatMap(({ lines, firstLine }) => stepsOfBlock(lines, firstLine));
}
