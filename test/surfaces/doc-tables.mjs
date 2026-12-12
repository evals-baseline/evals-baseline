export function tableRows(text, headerPattern) {
  const lines = text.split('\n');
  const header = lines.findIndex((line) => headerPattern.test(line));
  if (header === -1) return null;
  const rows = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith('|')) break;
    rows.push(line.split('|').slice(1, -1).map((part) => part.trim()));
  }
  return rows;
}
