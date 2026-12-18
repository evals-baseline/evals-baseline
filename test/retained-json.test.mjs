import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyOf } from '../src/decimal.mjs';
import { decode, RUN_LIMIT } from '../src/json.mjs';

const parse = text => decode(Buffer.from(text), RUN_LIMIT);
const key = text => keyOf(parse(text));

const spellings = [
  ['', ''],
  ['__proto__', String.raw`\u005f_proto__`],
  ['constructor', String.raw`construc\u0074or`],
  ['é', String.raw`\u00e9`],
  ['𝄞', String.raw`\uD834\uDD1E`],
  ['/', String.raw`\/`],
  ['\n', String.raw`\u000A`],
  ['\\', String.raw`\u005c`],
  ['"', String.raw`\u0022`],
  ['\0', String.raw`\u0000`],
  ['}]:,"[{\\', String.raw`}]:,\"[{\\`],
];

test('the same decoded key cannot return after an intervening nested value, even in ignored metadata', () => {
  for (const [name, escaped] of spellings) {
    const left = JSON.stringify(name);
    const right = `"${escaped}"`;
    const siblings = parse(`[ {${left}:"left"}, {${right}:"right"} ]`);
    assert.equal(siblings[0][name], 'left');
    assert.equal(siblings[1][name], 'right');
    assert.equal(Object.hasOwn(siblings[1], name), true);
    const duplicate = `{${left}:[{${right}:"} ]"}],"other":{"child":[]},${right}:false}`;
    assert.throws(() => parse(`{"metadata":[{},[${duplicate}]]}`), { code: 'invalid' }, name);
  }
});

test('quoted syntax, duplicate-looking text and escaped final backslashes do not terminate a value early', () => {
  const value = '{"a":true,"a":false} ] }, " // \\';
  const document = { a: value, nested: [{ a: 'a' }, { a: value }], last: 'done' };
  const decoded = parse(JSON.stringify(document));
  assert.equal(decoded.a, value);
  assert.equal(decoded.nested[0].a, 'a');
  assert.equal(decoded.nested[1].a, value);
  assert.equal(decoded.last, 'done');
  assert.equal(parse(JSON.stringify(value)), value);
});

test('long literals and escape runs fit the byte limit without splitting a key or losing the final member', () => {
  const literal = 'a'.repeat(3_000_000);
  const escaped = '\\'.repeat(1_000_000);
  const decoded = parse(JSON.stringify({ literal, escaped, last: 'kept' }));
  assert.equal(decoded.literal, literal);
  assert.equal(decoded.escaped, escaped);
  assert.equal(decoded.last, 'kept');
});

test('a deeply nested input fails at the container budget instead of exhausting the parser stack', () => {
  const nested = '[{"nested":'.repeat(10_000) + 'null' + '}]'.repeat(10_000);
  assert.throws(() => parse(nested), { code: 'limit' });
});

test('a valid prefix never excuses trailing data, bad escapes, raw controls or incomplete literals', () => {
  for (const text of ['true false', '[]{}', '"a"\0', '{"x":0,}', '[1,]', '"x\n"', '"\\"',
    String.raw`"\u00g1"`, String.raw`"\v"`, '01', '1.', '1e+', 'nul', 'NaN', '-Infinity']) {
    assert.throws(() => parse(text), { code: 'invalid' }, text);
  }
});

test('selector identity normalizes decimal spellings and object order but not user strings or tuple boundaries', () => {
  const first = '{"__proto__":[0.10,-0,{"x":0.0000001}],"a":"é"}';
  const reordered = String.raw`{"a":"\u00e9","__proto__":[1e-1,0.000,{"x":1E-7}]}`;
  assert.equal(key(first), key(reordered));
  for (const [left, right] of [
    ['["agent","accuracy :: x"]', '["agent :: accuracy","x"]'],
    [String.raw`["a\u0001b","c"]`, String.raw`["a","b\u0001c"]`],
    ['["é"]', String.raw`["e\u0301"]`],
    ['[0,1]', '[1,0]'],
    ['0.0000001', '0.00000010000000001'],
    ['10000000000.000001', '10000000000.000002'],
    ['1', '"1"'], ['1', '{"raw":"1"}'], ['null', '"null"'], ['false', '0'],
    ['{"__proto__":{}}', '{}'], ['{"a":1,"b":2}', '{"a,b":12}'],
  ]) {
    assert.notEqual(key(left), key(right), `${left} and ${right}`);
  }
});
