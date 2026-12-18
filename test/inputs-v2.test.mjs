import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Decimal, compareDecimal, decimal, integerValue, keyOf, millionths } from '../src/decimal.mjs';
import { CONTROL_LIMIT, RUN_LIMIT, decode } from '../src/json.mjs';

function parse(text) {
  return decode(Buffer.from(text), RUN_LIMIT);
}

for (const [kind, max] of [['control', CONTROL_LIMIT], ['native', RUN_LIMIT]]) {
  test(`${kind} byte ceiling counts UTF-8 bytes, not code units`, () => {
    const bytes = Buffer.alloc(max + 1, 0x20);
    bytes.write('"é"');
    assert.equal(decode(bytes.subarray(0, max), max), 'é');
    assert.throws(() => decode(bytes, max), { code: 'limit' });
  });
}

test('reject invalid UTF-8 instead of inserting replacement characters', () => {
  for (const invalid of [[0xc0, 0xaf], [0xed, 0xa0, 0x80], [0xe2, 0x82], [0xff]]) {
    const bytes = Buffer.from([34, ...invalid, 34]);
    assert.throws(() => decode(bytes, CONTROL_LIMIT), { code: 'invalid' });
  }
  assert.equal(parse('"\ufffd"'), '\ufffd');
});

test('exactly one legal JSON root, including scalar roots', () => {
  assert.equal(parse('\n\r\t true '), true);
  assert.equal(parse('null'), null);
  assert.equal(parse('false'), false);
  assert.equal(parse(String.raw`"\\\"\n\/"`), '\\"\n/');
  for (const text of [
    '', ' ', '\u00a0true', 'false\u000b', '\ufeff{}', '{} []', 'truefalse', '{"a" 0}', '{}x', '{a:0}',
    '[1,]', '[,1]', '[[] []]', '{"k":1,}', '"abc', '"a\nb"', String.raw`"\x20"`, String.raw`"\u00xz"`,
    'undefined', 'NaN', '-Infinity', '0x20', '01', '-01', '+2', '.1', '2.', '1.e0', '1e', '1e++2', '--1', '0_0',
  ]) {
    assert.throws(() => parse(text), { code: 'invalid' }, JSON.stringify(text));
  }
});

test('duplicate keys collide after decoding, including ignored fields and prototype names', () => {
  const prefix = 'v'.repeat(65_536);
  for (const members of [
    '"":false,"":false', String.raw`"id":0,"\u0069d":0`, String.raw`"__proto__":1,"__pr\u006fto__":2`,
    String.raw`"\ud834\udd1e":{},"𝄞":[]`, String.raw`"a/b":1,"a\/b":2`, `"${prefix}x":1,"${prefix}\\u0078":2`,
  ]) {
    assert.throws(() => parse(`{"ignored":[{"other":null,${members}}]}`), { code: 'invalid' });
  }
});

test('member names remain local to each object and keep every decoded distinction', () => {
  const [a, b] = parse('[{"__proto__":{"id":true},"constructor":1,"toString":false},{"constructor":2,"é":1,"é":2,"É":3,"é ":4}]');
  assert.equal(a.id, undefined);
  assert.equal(a.__proto__.id, true);
  assert.equal(a.toString, false);
  assert.equal(a.constructor.raw, '1');
  assert.deepEqual(Object.values(b).map(item => item.raw), ['2', '1', '2', '3', '4']);
});

test('depth counts containers starting at the root, not the final scalar', () => {
  const nested = n => '{"a":['.repeat(n) + 'null' + ']}'.repeat(n);
  let value = parse(nested(16));
  for (let i = 0; i < 16; i++) value = value.a[0];
  assert.equal(value, null);
  assert.throws(() => parse(`[${nested(16)}]`), { code: 'limit' });
  assert.throws(() => parse('['.repeat(200_000) + ']'.repeat(200_000)), { code: 'limit' });
});

test('value budget counts the root, nested container and each value, never object keys', () => {
  const prefix = '{"key":[' + 'null,'.repeat(99_997);
  assert.equal(parse(prefix + 'true]}').key.at(-1), true);
  assert.throws(() => parse(prefix + 'true,{}]}'), { code: 'limit' });
});

test('decimal spelling is retained through JSON serialization, not coerced for identity', () => {
  const text = '[-0,1.0e-00,1.00000000000000001,9E+00064,1.80e-64]';
  const values = parse(text);
  assert.equal(JSON.stringify(values), text);
  assert.ok(values.every(value => value instanceof Decimal && decimal(value)));
  assert.ok(Object.is(Number(values[0]), -0));
  assert.equal(Number(values[1]), Number(values[2]));
  assert.equal(compareDecimal(values[1], values[2]), -1);
  assert.equal(compareDecimal(values[2], values[1]), 1);
  assert.equal(compareDecimal(values[4], 0), 1);
  assert.equal(compareDecimal(values[0], 0), 0);
  assert.equal(compareDecimal(parse('-12.3'), parse('-12301e-3')), 1);
  assert.equal(decimal(Number.MAX_VALUE), true);
  for (const value of [true, null, '', '1', {}, { raw: '1' }, [], NaN, Infinity, -Infinity, 1n]) {
    assert.equal(decimal(value), false);
    assert.equal(integerValue(value), undefined);
  }
});

test('independent numeric token and exponent limits apply before any expansion', () => {
  for (const raw of ['9'.repeat(64), '1e64', '-1E-64', `9e+${'0'.repeat(59)}64`, `0.${'0'.repeat(57)}1e-64`]) {
    assert.equal(parse(raw).raw, raw);
  }
  for (const raw of ['9'.repeat(65), '1e65', '0e+00065', '1e-65', '-1e-9999', `1e${'9'.repeat(500_000)}`]) {
    assert.throws(() => parse(`{"ignored":${raw}}`), { code: 'limit' });
  }
});

test('integer allowances use exact decimal divisibility even outside safe JS integer range', () => {
  assert.equal(integerValue(parse('2.000e4')), 20_000n);
  assert.equal(integerValue(parse('-120e-1')), -12n);
  assert.equal(integerValue(parse('-0.000e-64')), 0n);
  assert.equal(integerValue(parse('20000.000000000000001')), undefined);
  assert.equal(integerValue(parse('1e-64')), undefined);
  assert.equal(integerValue(parse('9007199254740993')), 9_007_199_254_740_993n);
  assert.equal(integerValue(parse('1e64')), 10n ** 64n);
});

test('round each decimal once in millionths with half ties toward positive infinity', () => {
  for (const [raw, quantized] of [
    ['5e-7', 1n], ['-5e-7', 0n], ['0.000000499999999999999999', 0n], ['-0.000000500000000000000001', -1n],
    ['-1.0000015', -1_000_001n], ['-1.0000015000000000001', -1_000_002n], ['65.0000015', 65_000_002n],
    ['9007199254740993.0000005', 9_007_199_254_740_993_000_001n], ['-1e64', -(10n ** 70n)],
  ]) {
    assert.equal(millionths(parse(raw)), quantized, raw);
  }
});

test('selector keys sort nested objects, preserve arrays, and never conflate types or delimiters', () => {
  const a = parse('{"z":[1.000,1000,{"id":0,"b":true}],"a":"x"}');
  const b = { a: 'x', z: [1, parse('10e2'), { b: true, id: parse('-0') }] };
  assert.equal(keyOf(a), keyOf(b));
  const distinct = [
    '1', '1.00000000000000001', '"1"', 'true', '"true"', 'null', '"null"', '{}', '[]', '{"raw":"1"}',
    '["a","b"]', '["b","a"]', '["a,b"]', '["a\\u0001b"]', '{"__proto__":1}', '"é"', '"é"',
  ];
  assert.equal(new Set(distinct.map(text => keyOf(parse(text)))).size, distinct.length);
});
