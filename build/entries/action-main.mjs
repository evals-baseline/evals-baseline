import { appendFileSync } from 'node:fs';
import { check } from '../../src/command.mjs';
import { actionOutput } from './action-lib.mjs';

{
  function actionDecision() {
    const candidate = process.env.INPUT_CANDIDATE;
    const treatment = process.env.INPUT_TREATMENT;
    if (!candidate?.trim() || !treatment?.trim()) return null;
    const result = check(candidate, treatment);
    return actionOutput(result, result?.exit);
  }

  const decision = actionDecision();
  if (!decision) {
    process.stdout.write('::error::Invalid Action input or result.\n');
    process.exitCode = 2;
  } else {
    process.exitCode = decision.exit;
    if (decision.stdout) process.stdout.write(decision.stdout);
    const destination = process.env.GITHUB_OUTPUT;
    if (destination) {
      try {
        appendFileSync(destination, decision.output);
      } catch {
        process.stderr.write('evals-baseline: cannot write Action outputs\n');
        process.exitCode = 2;
      }
    }
  }
}
