import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const fixturePath = (...parts) => join(repositoryRoot, 'fixtures', ...parts);

export const readFixtureText = (tool, file) => readFileSync(fixturePath(tool, file), 'utf8');

export function filesFor(data, candidate = JSON.stringify(data.candidate), reference = JSON.stringify(data.reference)) {
  return {
    'candidate.json': candidate,
    [data.trust.referenceFile]: reference,
    'manifest.json': JSON.stringify(data.manifest),
    'policy.json': JSON.stringify(data.policy),
    'evals-trust.json': JSON.stringify(data.trust),
  };
}
