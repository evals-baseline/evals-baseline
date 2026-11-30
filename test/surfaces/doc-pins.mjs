import { COMMITTED_DIRECTORY, COPY_FILE } from '../../build/lib/layout.mjs';
import { COMMIT_PLACEHOLDER } from './doc-constants.mjs';

const ACTION_REPOSITORY = 'evals-baseline/evals-baseline';
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const REFERENCE = `(${escaped(COMMIT_PLACEHOLDER)}|[0-9a-f]{40})`;
const PINS = [
  new RegExp(`${ACTION_REPOSITORY}@${REFERENCE}`, 'g'),
  new RegExp(`${ACTION_REPOSITORY}/${REFERENCE}/${COMMITTED_DIRECTORY}/${escaped(COPY_FILE)}`, 'g'),
];

const pinsIn = (document, text) => PINS.flatMap((pin) => [...text.matchAll(pin)].map(([, reference]) => ({ reference, held: `${reference} in ${document}` })));

export function pinConsistencyProblems(documents) {
  const pins = Object.entries(documents).flatMap(([document, text]) => pinsIn(document, text));
  const references = new Set(pins.map(({ reference }) => reference));
  if (references.size <= 1) return [];
  return [`the pins name more than one commit: ${[...new Set(pins.map(({ held }) => held))].join(', ')}`];
}
