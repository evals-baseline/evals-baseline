import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repositoryRoot } from './fixtures.mjs';

export const concatenatedModules = [
  'decimal', 'json', 'digest', 'files', 'controls', 'verify', 'record',
  'promptfoo-totals', 'promptfoo', 'deepeval', 'match', 'result', 'compare', 'render', 'command',
];

export const readSource = (name) => readFileSync(join(repositoryRoot, 'src', `${name}.mjs`), 'utf8');

const importPattern = /^import \{ ([\w$, ]+) \} from '([^']+)';$/;
const declarationPattern = /^(?:export\s+)?(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm;
const destructuringPattern = /^(?:export\s+)?(?:const|let)\s+\[([^\]]+)\]/gm;

export function importsOf(source) {
  return source.split('\n').filter((line) => /^\s*import\b/.test(line)).map((line) => {
    const match = importPattern.exec(line);
    if (!match || /\bas\b/.test(match[1])) throw new Error(`unsupported source import: ${line}`);
    return { specifier: match[2], bindings: match[1].split(',').map((name) => name.trim()) };
  });
}

export function topLevelNames(source) {
  const names = [...source.matchAll(declarationPattern)].map((match) => match[1]);
  for (const match of source.matchAll(destructuringPattern)) {
    names.push(...match[1].split(',').map((part) => part.trim()).filter(Boolean));
  }
  return names;
}

export const forbiddenInPureModules = [
  /\bDate\b/, /\bMath\.random\b/, /\bprocess\b/, /\bperformance\b/, /\bIntl\b/, /\bTemporal\b/,
  /\blocaleCompare\b/, /\btoLocale\w+\b/,
];

export function namesForbiddenInPureModules(source) {
  return forbiddenInPureModules.filter((pattern) => pattern.test(source)).map((pattern) => pattern.source);
}
