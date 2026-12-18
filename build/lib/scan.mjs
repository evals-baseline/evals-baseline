import { isBuiltin } from 'node:module';

export const NETWORK_NAMES = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'sendBeacon'];
export const NETWORK_MODULES = ['http', 'https', 'http2', 'net', 'tls', 'dgram', 'dns', 'dns/promises', 'quic'];
export const DYNAMIC_CODE_NAMES = ['eval', 'Function'];
export const DYNAMIC_CODE_MODULES = ['vm'];

const LITERAL_SPECIFIERS = [
  /^[ \t]*import\s*(['"])([^'"\n]*)\1/gm,
  /^[ \t]*(?:import|export)\b[^'";]*?\bfrom\s*(['"])([^'"\n]*)\1/gm,
  /\b(?:import|require|getBuiltinModule)\s*\(\s*(['"])([^'"\n]*)\1/g,
];

const COMPUTED_SPECIFIERS = /\b(import|require|getBuiltinModule)\s*\((?!\s*(['"])[^'"\n]*\2\s*(?:,|\)))/g;

const lineAt = (text, index) => text.slice(0, index).split('\n').length;
const withoutNodePrefix = (specifier) => specifier.replace(/^node:/, '');

function specifiersIn(text) {
  return LITERAL_SPECIFIERS.flatMap((pattern) =>
    [...text.matchAll(pattern)].map((match) => ({ specifier: match[2], line: lineAt(text, match.index) })),
  );
}

function namesIn(text, names) {
  return names.flatMap((name) =>
    [...text.matchAll(new RegExp(`(?<![-\\w$])${name}(?![-\\w$])`, 'g'))].map((match) => ({ name, line: lineAt(text, match.index) })),
  );
}

function importViolations(text, specifiers) {
  const violations = [];
  for (const { specifier, line } of specifiers) {
    if (!specifier.startsWith('node:')) {
      violations.push({ line, message: `import of '${specifier}' is not node:-prefixed` });
    } else if (!isBuiltin(specifier)) {
      violations.push({ line, message: `import of '${specifier}' is not a Node built-in` });
    }
  }
  for (const match of text.matchAll(COMPUTED_SPECIFIERS)) {
    const form = match[1] === 'import' ? 'dynamic import' : match[1];
    violations.push({ line: lineAt(text, match.index), message: `${form} with a computed specifier` });
  }
  return violations;
}

const moduleViolations = (specifiers, modules, label) =>
  specifiers
    .filter(({ specifier }) => modules.includes(withoutNodePrefix(specifier)))
    .map(({ specifier, line }) => ({ line, message: `${label} module "${withoutNodePrefix(specifier)}"` }));

const nameViolations = (text, names, label) =>
  namesIn(text, names).map(({ name, line }) => ({ line, message: `${label} name "${name}"` }));

const GUARDS = [
  { guard: 'imports', violations: importViolations },
  {
    guard: 'network',
    violations: (text, specifiers) => [
      ...nameViolations(text, NETWORK_NAMES, 'network API'),
      ...moduleViolations(specifiers, NETWORK_MODULES, 'network'),
    ],
  },
  {
    guard: 'dynamic-code',
    violations: (text, specifiers) => [
      ...nameViolations(text, DYNAMIC_CODE_NAMES, 'dynamic code'),
      ...moduleViolations(specifiers, DYNAMIC_CODE_MODULES, 'dynamic code'),
    ],
  },
];

export const GUARD_COUNT = GUARDS.length;

export function scanText(text) {
  const specifiers = specifiersIn(text);
  return GUARDS.flatMap(({ guard, violations }) =>
    violations(text, specifiers)
      .sort((a, b) => a.line - b.line)
      .map((violation) => ({ guard, ...violation })),
  );
}
