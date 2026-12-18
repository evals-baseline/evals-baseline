import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CONCATENATED_MODULES, SOURCE_SET } from '../build/lib/layout.mjs';
import { repositoryRoot } from './support/fixtures.mjs';
import { concatenatedModules, importsOf, namesForbiddenInPureModules, readSource, topLevelNames } from './support/source.mjs';

const sources = new Map(concatenatedModules.map((name) => [name, readSource(name)]));

test('every top-level name is declared in exactly one module, because the generator joins the modules into one scope', () => {
  const owners = new Map();
  for (const [name, source] of sources) {
    for (const declared of topLevelNames(source)) {
      owners.set(declared, [...(owners.get(declared) ?? []), name]);
    }
  }
  const duplicated = [...owners].filter(([, modules]) => modules.length > 1).map(([declared, modules]) => `${declared}: ${modules.join(', ')}`);
  assert.deepEqual(duplicated, []);
  assert.equal(owners.size > 40, true);
});

test('every name imported from a node: module is imported by exactly one module', () => {
  const owners = new Map();
  for (const [name, source] of sources) {
    for (const { specifier, bindings } of importsOf(source)) {
      if (specifier.startsWith('node:')) {
        for (const binding of bindings) {
          owners.set(binding, [...(owners.get(binding) ?? []), name]);
        }
      }
    }
  }
  const duplicated = [...owners].filter(([, modules]) => modules.length > 1).map(([binding, modules]) => `${binding}: ${modules.join(', ')}`);
  assert.deepEqual(duplicated, []);
  const allowed = {
    digest: ['node:crypto', ['createHash']],
    files: ['node:fs', ['closeSync', 'constants', 'fstatSync', 'linkSync', 'lstatSync', 'mkdtempSync', 'openSync', 'readSync', 'rmSync', 'writeFileSync']],
    result: ['node:util', ['types']],
  };
  for (const [name, source] of sources) {
    const imports = importsOf(source).filter(({ specifier }) => specifier.startsWith('node:'));
    const [specifier, bindings] = allowed[name] ?? [];
    assert.deepEqual(imports.map((entry) => [entry.specifier, entry.bindings.sort()]), specifier ? [[specifier, bindings]] : [], name);
  }
});

test('a hidden dependency cannot evade the source import checks by changing the import form', () => {
  for (const line of [
    "import fs from 'node:fs';",
    "import { types as inspect } from 'node:util';",
    "import './unknown.mjs';",
    'import { types } from "node:util";',
    " import { types } from 'node:util';",
    "import {\n  types\n} from 'node:util';",
  ]) {
    assert.throws(() => importsOf(line), /unsupported source import/);
  }
});

test('every import specifier is a node: module or a sibling named ./name.mjs that comes earlier in the concatenation order', () => {
  concatenatedModules.forEach((name, position) => {
    for (const { specifier } of importsOf(sources.get(name))) {
      if (specifier.startsWith('node:')) {
        continue;
      }
      const sibling = /^\.\/([a-z-]+)\.mjs$/.exec(specifier);
      assert.notEqual(sibling, null, `${name} imports ${specifier}`);
      const earlier = concatenatedModules.indexOf(sibling[1]);
      assert.equal(earlier >= 0 && earlier < position, true, `${name} imports ${specifier}, which does not come earlier in the order`);
    }
  });
});

test('no module uses import.meta, export default, export { }, or export * from, which the generator cannot strip', () => {
  for (const [name, source] of sources) {
    assert.equal(/import\.meta/.test(source), false, `${name} names import.meta`);
    assert.equal(/^export\s+(default|\{|\*)/m.test(source), false, `${name} has an export form the generator refuses`);
  }
});

test('every export is written as export function, export async function, export const, export let or export class at the start of a line', () => {
  for (const [name, source] of sources) {
    const exportLines = source.split('\n').filter((line) => /\bexport\b/.test(line) && !/^\s*(\/\/|\*)/.test(line));
    for (const line of exportLines) {
      assert.match(line, /^export (async function|function|const|let|class) /, `${name}: ${line}`);
    }
  }
});

test('no module names a network, dynamic-code or evaluation facility', () => {
  const forbidden = [/\bfetch\b/, /\bhttps?\b/, /\bnet\b/, /\bdns\b/, /\btls\b/, /\bFunction\b/, /\beval\s*\(/, /\bXMLHttpRequest\b/, /\bWebSocket\b/, /\bchild_process\b/];
  for (const [name, source] of sources) {
    for (const pattern of forbidden) {
      assert.equal(pattern.test(source), false, `${name} matches ${pattern}`);
    }
  }
});

function forbiddenInSource(name, source) {
  return namesForbiddenInPureModules(name === 'files' ? source.replace(/\bprocess\.platform\b/g, '') : source);
}

test('the engine reads no clock, random source, locale or process state except the file system platform', () => {
  for (const name of concatenatedModules) {
    assert.deepEqual(forbiddenInSource(name, sources.get(name)), [], name);
  }
});

test('the source guard for the pure modules reports a clock read, a random read, a process read and a timer read when one is planted', () => {
  assert.deepEqual(namesForbiddenInPureModules('const a = new Date();'), ['\\bDate\\b']);
  assert.deepEqual(namesForbiddenInPureModules('const a = Date.now();'), ['\\bDate\\b']);
  assert.deepEqual(namesForbiddenInPureModules('const a = Math.random();'), ['\\bMath\\.random\\b']);
  assert.deepEqual(namesForbiddenInPureModules('const a = process.env.HOME;'), ['\\bprocess\\b']);
  assert.deepEqual(namesForbiddenInPureModules('const a = performance.now();'), ['\\bperformance\\b']);
  assert.deepEqual(namesForbiddenInPureModules('const a = Intl.DateTimeFormat();'), ['\\bIntl\\b']);
  assert.deepEqual(namesForbiddenInPureModules('a.localeCompare(b);'), ['\\blocaleCompare\\b']);
  assert.deepEqual(namesForbiddenInPureModules('a.toLocaleString();'), ['\\btoLocale\\w+\\b']);
  assert.deepEqual(namesForbiddenInPureModules('Temporal.Now.instant();'), ['\\bTemporal\\b']);
  assert.deepEqual(forbiddenInSource('files', 'process.platform; process.env;'), ['\\bprocess\\b']);
  assert.deepEqual(forbiddenInSource('compare', 'process.platform;'), ['\\bprocess\\b']);
  assert.deepEqual(forbiddenInSource('files', 'process.platform;'), []);
  assert.deepEqual(namesForbiddenInPureModules('const a = 1;'), []);
});

test('src/cli.mjs imports the command module and nothing else', () => {
  const entry = readSource('cli');
  assert.deepEqual(importsOf(entry).map((entryImport) => entryImport.specifier), ['./command.mjs']);
  assert.match(entry, /^#!\/usr\/bin\/env node\n/);
});

test('src holds exactly the files of the source set, so the manifest covers every file the package ships', () => {
  const present = readdirSync(join(repositoryRoot, 'src')).sort();
  assert.deepEqual(present, SOURCE_SET.map((name) => `${name}.mjs`).sort());
});

test('the order of modules this file reads is the order the generator joins them in', () => {
  assert.deepEqual(concatenatedModules, CONCATENATED_MODULES);
});

test('comparison depends only on matching, numeric operations, controls and results, not on presentation or I/O', () => {
  const allowed = new Set(['./match.mjs', './decimal.mjs', './controls.mjs', './result.mjs']);
  const dependencies = importsOf(sources.get('compare')).map(({ specifier }) => specifier);
  assert.ok(dependencies.includes('./match.mjs'));
  assert.ok(dependencies.includes('./result.mjs'));
  assert.deepEqual(dependencies.filter((name) => !allowed.has(name)), []);
  assert.equal(sources.get('compare').includes('`'), false);
});

test('presentation does not import a reader, decision, control or file access module', () => {
  const imports = importsOf(sources.get('render'));
  assert.deepEqual(imports.filter(({ specifier }) => specifier !== './result.mjs'), []);
});

test('the renderer refuses additional native values in the result or a finding', async () => {
  const { render } = await import('../src/render.mjs');
  const privateValue = '::notice::not for publication';
  const slot = '0123456789abcdef0123456789abcdef';
  const finding = { side: 'candidate', slot, code: 'hard-breach' };
  const result = { schema: 'result/2.0', status: 'REGRESSION', exit: 1, findings: [finding], gains: [], outstanding: [] };
  assert.equal(render(result), `REGRESSION (1)\ncandidate ${slot} hard-breach`);
  assert.equal(render({ ...result, output: privateValue }), 'INVALID (2)\ncontrol - invalid');
  assert.equal(render({ ...result, findings: [{ ...finding, message: privateValue }] }), 'INVALID (2)\ncontrol - invalid');
});
