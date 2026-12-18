export function tableRows(text, headerPattern) {
  const lines = text.split('\n');
  let rows = null;
  for (let index = 0; index < lines.length; index += 1) {
    if (!headerPattern.test(lines[index])) continue;
    const delimiter = lines[index + 1] ?? '';
    if (!/^\|(?:\s*:?-{3,}:?\s*\|)+$/.test(delimiter) || delimiter.split('|').length !== lines[index].split('|').length) continue;
    rows ??= [];
    index += 2;
    while (lines[index]?.startsWith('|')) {
      rows.push(lines[index].split('|').slice(1, -1).map(part => part.trim()));
      index += 1;
    }
  }
  return rows;
}
