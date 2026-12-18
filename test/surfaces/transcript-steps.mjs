export const PROMPT = '$ ';

const tool = /^(?:npx(?: --no-install)? |node )?(?:[^\s]*\/)?(?:evals-baseline(?:\.mjs)?|cli\.mjs)(?:\s|$)/;
const report = /^(?:(?:PASS|INVALID|INCOMPLETE|REGRESSION) \(\d+\)|PROPOSED|(?:control|reference|candidate) (?:-|[0-9a-f]{32}) [a-z-]+|(?:gain|outstanding) [0-9a-f]{32}|\{.*"result\/2\.0")/;

export function* fencesOf(text) {
  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const opening = /^ *(?<delimiter>`{3,}|~{3,}) *(?<language>[^\s`]*)/.exec(lines[index]);
    if (!opening) continue;
    const { delimiter, language } = opening.groups;
    const end = new RegExp(`^ *${delimiter[0]}{${delimiter.length},} *$`);
    const start = index + 1;
    while (++index < lines.length && !end.test(lines[index])) continue;
    yield { language, lines: lines.slice(start, index), at: start + 1, closed: index < lines.length };
  }
}

export function shellLines(lines) {
  return lines.join('\n').replace(/[ \t]+\\\n[ \t]*/g, ' ').split('\n');
}

export function shellBlocks(text) {
  return [...fencesOf(text)]
    .filter(block => block.closed && block.language === 'sh')
    .map(block => shellLines(block.lines));
}

export function* stepsOf(text) {
  const blocks = [...fencesOf(text)];
  for (let b = 0; b < blocks.length; b += 1) {
    const { lines, at, language } = blocks[b];
    if (language === 'sh' && /^(?:cd |node \S*src\/cli\.mjs\b)/.test(lines[0])) {
      const commands = shellLines(lines);
      const folder = commands[0].startsWith('cd ') ? commands.shift().slice(3) : '';
      const command = commands.join('\n');
      const next = blocks[b + 1];
      const paired = next?.language === 'text' && next.closed && !next.lines.some(line => line.startsWith(PROMPT));
      yield { command, tool: tool.test(command), folder, output: paired ? next.lines : [], at: at + Number(Boolean(folder)) };
      if (paired) b += 1;
      continue;
    }
    let folder = '';
    for (let i = 0; i < lines.length;) {
      const line = lines[i];
      if (line.startsWith('$ cd ')) {
        folder = line.slice('$ cd '.length);
        i += 1;
        continue;
      }
      if (!line.startsWith(PROMPT)) {
        if (report.test(line)) yield { at: at + i };
        i += 1;
        continue;
      }
      const command = line.slice(PROMPT.length);
      const start = i;
      while (++i < lines.length && !lines[i].startsWith(PROMPT)) continue;
      const output = lines.slice(start + 1, i);
      const isTool = tool.test(command);
      if (isTool || output.some(item => report.test(item))) {
        yield { command, tool: isTool, folder, output, at: at + start };
      }
    }
  }
}
