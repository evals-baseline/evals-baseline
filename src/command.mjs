import { readBytes } from './files.mjs';
import { CONTROL_LIMIT, RUN_LIMIT, decode } from './json.mjs';
import { sha256 } from './digest.mjs';
import { referenceFile } from './controls.mjs';
import { verify } from './verify.mjs';
import { compare } from './compare.mjs';
import { makeResult, validateResult } from './result.mjs';
import { render } from './render.mjs';
import { record } from './record.mjs';

const commandUsage = 'usage: evals-baseline check <candidate-file> --treatment <name> [--json]\n'
  + '       evals-baseline record <reference-file> --treatment <name>\n'
  + '       evals-baseline --help\n'
  + '       evals-baseline --version\n';

function commandFailure() {
  return makeResult([{ side: 'control', slot: null, code: 'invalid' }]);
}

function commandSnapshot(path, maxBytes) {
  try {
    const bytes = readBytes(path, maxBytes);
    return { value: decode(bytes, maxBytes), sha256: sha256(bytes) };
  } catch (error) {
    if (error?.code === 'missing' || error?.code === 'invalid' || error?.code === 'limit') {
      return { error: error.code };
    }
    throw error;
  }
}

export function check(candidatePath, treatment) {
  try {
    const inputs = {
      manifest: commandSnapshot('manifest.json', CONTROL_LIMIT),
      policy: commandSnapshot('policy.json', CONTROL_LIMIT),
      trust: commandSnapshot('evals-trust.json', CONTROL_LIMIT),
      candidate: commandSnapshot(candidatePath, RUN_LIMIT),
    };
    const referencePath = referenceFile(inputs.trust.value);
    if (referencePath !== undefined) inputs.reference = commandSnapshot(referencePath, RUN_LIMIT);
    return compare(verify(inputs, treatment));
  } catch {
    return commandFailure();
  }
}

function commandOperand(value) {
  return typeof value === 'string' && value.trim() !== '' && !value.startsWith('-');
}

function checkOutput(result, json) {
  const decision = validateResult(result, result?.exit) ? result : commandFailure();
  const body = json ? JSON.stringify(decision) : render(decision);
  return { stdout: `${body}\n`, stderr: '', exit: decision.exit };
}

function recordOutput(path, treatment) {
  try {
    record(path, treatment);
    return { stdout: 'PROPOSED\n', stderr: '', exit: 0 };
  } catch {
    return { stdout: '', stderr: 'evals-baseline: cannot create proposal\n', exit: 2 };
  }
}

export function command(argv) {
  const [verb, path, flag, treatment, format] = argv;
  if (argv.length === 1) {
    if (verb === '--version') return { stdout: '2.0.0\n', stderr: '', exit: 0 };
    if (verb === '--help') return { stdout: commandUsage, stderr: '', exit: 0 };
  }
  if (commandOperand(path) && flag === '--treatment' && commandOperand(treatment)) {
    if (verb === 'record' && argv.length === 4) return recordOutput(path, treatment);
    if (verb === 'check' && (argv.length === 4 || (argv.length === 5 && format === '--json'))) {
      return checkOutput(check(path, treatment), format === '--json');
    }
  }
  if (verb === 'check' && argv.includes('--json')) return checkOutput(commandFailure(), true);
  return { stdout: '', stderr: commandUsage, exit: 2 };
}
