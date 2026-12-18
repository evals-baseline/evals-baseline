import { displayResult } from './result.mjs';

export function render(result) {
  const { status, exit, findings, gains, outstanding } = displayResult(result);
  const lines = [`${status} (${exit})`];
  for (const { side, slot, code } of findings) lines.push(`${side} ${slot ?? '-'} ${code}`);
  for (const id of gains) lines.push(`gain ${id}`);
  for (const id of outstanding) lines.push(`outstanding ${id}`);
  return lines.join('\n');
}
