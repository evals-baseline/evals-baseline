import { CONTROL_LIMIT, RUN_LIMIT, decode } from './json.mjs';
import { sha256 } from './digest.mjs';
import { readBytes, writeProposal } from './files.mjs';
import { validatePlan, validatePolicy } from './controls.mjs';

export function record(referencePath, treatment) {
  const manifestBytes = readBytes('manifest.json', CONTROL_LIMIT);
  const manifest = decode(manifestBytes, CONTROL_LIMIT);
  const rules = decode(readBytes('rules.json', CONTROL_LIMIT), CONTROL_LIMIT);
  validatePlan(manifest, rules);
  const referenceBytes = readBytes(referencePath, RUN_LIMIT);
  decode(referenceBytes, RUN_LIMIT);
  const proposal = {
    schema: 'policy/2.0',
    manifestSha256: sha256(manifestBytes),
    referenceSha256: sha256(referenceBytes),
    referenceTreatment: treatment,
    rules,
    exceptions: [],
  };
  validatePolicy(proposal);
  const text = `${JSON.stringify(proposal)}\n`;
  decode(Buffer.from(text), CONTROL_LIMIT);
  writeProposal(text);
}
