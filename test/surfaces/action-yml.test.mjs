import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ActionMetadataRefusal, parseActionYml, validateActionYml } from '../../build/lib/action-yml.mjs';
import { ROOT } from './support.mjs';

const refusal = (text) => {
  try {
    parseActionYml(text);
  } catch (error) {
    assert.ok(error instanceof ActionMetadataRefusal, `expected an ActionMetadataRefusal, got ${error}`);
    return error.message;
  }
  return assert.fail('expected the text to be refused');
};

test('reads nested mappings and plain scalars as strings', () => {
  const text = 'name: evals-baseline\ninputs:\n  candidate:\n    required: true\n';
  assert.deepEqual(parseActionYml(text), { name: 'evals-baseline', inputs: { candidate: { required: 'true' } } });
});

test('reads single-quoted and double-quoted scalars without their quotes', () => {
  assert.deepEqual(parseActionYml("a: 'false'\nb: \"true\"\n"), { a: 'false', b: 'true' });
});

test('keeps a colon followed by no space, and a hyphen, inside a plain scalar', () => {
  assert.deepEqual(parseActionYml('main: dist/action.mjs\nname: evals-baseline\nnote: a:b\n'), {
    main: 'dist/action.mjs',
    name: 'evals-baseline',
    note: 'a:b',
  });
});

test('reads keys that contain a hyphen', () => {
  assert.deepEqual(parseActionYml('outputs:\n  exit-code:\n    description: code\n'), { outputs: { 'exit-code': { description: 'code' } } });
});

test('ignores blank lines', () => {
  assert.deepEqual(parseActionYml('a: 1\n\nb: 2\n'), { a: '1', b: '2' });
});

test('returns to an outer level when the indent drops', () => {
  assert.deepEqual(parseActionYml('a:\n  b:\n    c: 1\n  d: 2\ne: 3\n'), { a: { b: { c: '1' }, d: '2' }, e: '3' });
});

for (const [label, text, pattern] of [
  ['a tab in the indent', 'a:\n\tb: 1\n', /line 2.*tab/],
  ['a list item', 'a:\n  - b\n', /line 2/],
  ['a comment', '# note\na: 1\n', /line 1/],
  ['a line with no key', 'just words\n', /line 1/],
  ['an indent that is not two spaces per level', 'a:\n   b: 1\n', /line 2.*indent/],
  ['a key given twice', 'a: 1\na: 2\n', /line 2.*twice/],
  ['a key with a value and children', 'a: 1\n  b: 2\n', /line 2/],
]) {
  test(`refuses ${label}, naming the line`, () => {
    assert.match(refusal(text), pattern);
  });
}

const metadata = readFileSync(new URL('action.yml', `file://${ROOT}`), 'utf8');

test('the Action uses the check-only contract, without harness-supplied defaults', () => {
  const { inputs, outputs, runs } = validateActionYml(metadata);
  assert.deepEqual(Object.keys(inputs).sort(), ['candidate', 'treatment']);
  for (const input of Object.values(inputs)) {
    assert.equal(input.required, 'true');
    assert.equal(Object.hasOwn(input, 'default'), false);
  }
  assert.deepEqual(Object.keys(outputs).sort(), ['exit-code', 'result', 'status']);
  assert.deepEqual(runs, { using: 'node24', main: 'dist/action.mjs' });
});

function refuses(text, reason) {
  assert.notEqual(text, metadata);
  assert.throws(() => validateActionYml(text), (error) => error instanceof ActionMetadataRefusal && reason.test(error.message));
}

for (const name of ['candidate', 'treatment']) {
  test(`a missing, optional, duplicated or defaulted ${name} is refused`, () => {
    const key = `  ${name}:`;
    const reason = new RegExp(name);
    refuses(metadata.replace(key, '  unknown:'), reason);
    refuses(metadata.replace(key, `${key}\n${key}`), /twice/);
    refuses(metadata.replace(key, `${key}\n    default: ''`), /default/);
    const required = new RegExp(`(  ${name}:\\n(?:    [^\\n]*\\n)*?    required:) [^\\n]*`);
    refuses(metadata.replace(required, '$1 false'), reason);
  });
}

for (const name of ['status', 'exit-code', 'result']) {
  test(`the ${name} output is mandatory`, () => {
    refuses(metadata.replace(`  ${name}:`, '  unknown:'), new RegExp(name));
  });
}

test('refuses an undeclared control, an extra output and malformed nesting', () => {
  refuses(metadata.replace('inputs:', 'inputs:\n  trust:\n    required: true'), /trust/);
  refuses(metadata.replace('outputs:', 'outputs:\n  report:\n    description: raw'), /report/);
  refuses(metadata.replace('inputs:', 'inputs:\n      trust:'), /indent/);
  refuses(metadata.replace('outputs:', 'outputs: value'), /indent/);
});

test('the Action runs only the generated script on node24', () => {
  refuses(metadata.replace('node24', 'node22'), /using/);
  refuses(metadata.replace('dist/action.mjs', 'src/cli.mjs'), /main/);
  refuses(metadata.replace('runs:', 'runs:\n  post: other.mjs'), /post/);
});
