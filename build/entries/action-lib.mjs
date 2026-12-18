import { validateResult } from '../../src/result.mjs';

const actionAnnotationLimit = 10;

export function actionOutput(result, observedExit) {
  if (!validateResult(result, observedExit)) return null;
  const { status, exit, findings } = result;
  const shown = Math.min(findings.length, actionAnnotationLimit);
  let stdout = '';
  for (let i = 0; i < shown; i++) {
    const { side, slot, code } = findings[i];
    stdout += `::error::${side} ${slot ?? '-'} ${code}\n`;
  }
  if (findings.length > actionAnnotationLimit) {
    stdout += '::notice::Additional findings omitted. See the result output.\n';
  }
  const output = `status=${status}\nexit-code=${exit}\nresult=${JSON.stringify(result)}\n`;
  return { stdout, output, exit };
}
