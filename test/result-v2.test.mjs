import assert from 'node:assert/strict';
import { test } from 'node:test';
import { render } from '../src/render.mjs';
import { makeResult, validateResult } from '../src/result.mjs';
import { ids } from './support/v2.mjs';

const a = ids['KE.cap'];
const b = ids['FR.cap'];
const c = 'a'.repeat(32);
const d = 'b'.repeat(32);
const privateText = 'private\n::error::forged';

function report(status, exit, findings = [], gains = [], outstanding = []) {
  return { schema: 'result/2.0', status, exit, findings, gains, outstanding };
}

function candidate(slot, code) {
  return { side: 'candidate', slot, code };
}

const invalid = report('INVALID', 2, [{ side: 'control', slot: null, code: 'invalid' }]);
const limit = report('INVALID', 2, [{ side: 'control', slot: null, code: 'limit' }]);

test('compact payload and human report share a verdict without a transport newline', () => {
  const clean = makeResult([]);
  assert.equal(JSON.stringify(clean), '{"schema":"result/2.0","status":"PASS","exit":0,"findings":[],"gains":[],"outstanding":[]}');
  assert.equal(render(clean), 'PASS (0)');
  const absent = makeResult([{ code: 'missing', slot: null, side: 'candidate' }]);
  assert.equal(JSON.stringify(absent), '{"schema":"result/2.0","status":"INCOMPLETE","exit":3,"findings":[{"side":"candidate","slot":null,"code":"missing"}],"gains":[],"outstanding":[]}');
  assert.equal(render(absent), 'INCOMPLETE (3)\ncandidate - missing');
});

test('duplicate discoveries collapse without losing different findings, gains or approvals', () => {
  const loss = candidate(a, 'excess-loss');
  const breach = candidate(a, 'hard-breach');
  const failure = candidate(a, 'new-failure');
  const gap = candidate(b, 'missing-verdict');
  const findings = Object.freeze([gap, loss, failure, breach, loss]);
  const gains = Object.freeze([d, c, c]);
  const outstanding = Object.freeze([d, d, c]);
  const result = makeResult(findings, gains, outstanding);
  assert.deepEqual(result, report('INCOMPLETE', 3, [loss, breach, failure, gap], [c, d], [c, d]));
  assert.equal(validateResult(result, 3), true);
  assert.equal(render(result), [
    'INCOMPLETE (3)', `candidate ${a} excess-loss`, `candidate ${a} hard-breach`, `candidate ${a} new-failure`,
    `candidate ${b} missing-verdict`, `gain ${c}`, `gain ${d}`, `outstanding ${c}`, `outstanding ${d}`,
  ].join('\n'));
  const errors = [candidate(null, 'prompt-count'), candidate(null, 'prompt-weight')];
  const mixed = makeResult([...findings, ...errors, ...errors].reverse(), gains, outstanding);
  assert.deepEqual(mixed, report('INVALID', 2, [...errors, loss, breach, failure, gap], [c, d], [c, d]));
  assert.equal(validateResult(mixed, 2), true);
});

test('side, null-first slot and code order never follow severity or discovery order', () => {
  const sorted = [
    candidate(null, 'unexpected'), candidate(a, 'missing'), candidate(c, 'duplicate'),
    { side: 'control', slot: null, code: 'exception' }, { side: 'control', slot: d, code: 'stale-approval' },
    { side: 'reference', slot: null, code: 'case-count' }, { side: 'reference', slot: b, code: 'unapproved' },
  ];
  assert.deepEqual(makeResult([...sorted, sorted[0]].reverse()), report('INVALID', 2, sorted));
  assert.equal(validateResult(report('INVALID', 2, sorted), 2), true);
  for (let i = 1; i < sorted.length; i++) {
    const swapped = sorted.slice();
    [swapped[i - 1], swapped[i]] = [swapped[i], swapped[i - 1]];
    assert.equal(validateResult(report('INVALID', 2, swapped), 2), false);
  }
});

const file = ['limit', 'invalid', 'missing', 'binding'];
const exportsOnly = ['provenance', 'unsupported', 'ambiguous'];
const summaries = [
  'case-sum', 'case-count', 'case-weight', 'case-grade', 'case-verdict',
  'prompt-sum', 'prompt-count', 'prompt-weight', 'prompt-grade', 'prompt-assertions-passed', 'prompt-assertions-failed',
  'prompt-tests-passed', 'prompt-tests-failed', 'prompt-tests-errors', 'run-passed', 'run-failed', 'run-errors',
  'metric-scores', 'metric-passed', 'metric-failed', 'metric-errors',
];
const exportFile = [...file, ...exportsOnly, 'unexpected', ...summaries];
const exportId = [
  'invalid', 'missing', ...exportsOnly, 'scorer-mismatch', 'revision-mismatch', 'definition-mismatch',
  'duplicate', 'unscored', 'missing-verdict', 'invalid-score', 'invalid-verdict', 'hard-breach',
];
const scopes = [
  ['candidate', null, exportFile], ['candidate', a, [...exportId, 'new-failure', 'excess-loss']],
  ['reference', null, exportFile], ['reference', a, [...exportId, 'unapproved']],
  ['control', null, [...file, 'exception']], ['control', a, ['exception', 'unverified-approval', 'stale-approval']],
];
const vocabulary = new Set(scopes.flatMap(([, , codes]) => codes));

for (const [side, slot, legal] of scopes) {
  test(`${side} ${slot ? 'id' : 'file'}: accept only listed codes with the correct verdict`, () => {
    for (const code of [...vocabulary, 'toString', '__proto__', 'metric-count', privateText, undefined, ['invalid']]) {
      const findings = [{ side, slot, code }];
      let expected = report('INVALID', 2, findings);
      if (side === 'candidate' && ['missing', 'missing-verdict', 'unscored'].includes(code)) {
        expected = report('INCOMPLETE', 3, findings);
      }
      if (side === 'candidate' && ['hard-breach', 'new-failure', 'excess-loss'].includes(code)) {
        expected = report('REGRESSION', 1, findings);
      }
      assert.equal(validateResult(expected, expected.exit), legal.includes(code), String(code));
      assert.deepEqual(makeResult(findings), legal.includes(code) ? expected : invalid, String(code));
    }
  });
}

test('an incomplete, open-ended or forged report cannot authorize success or reach the renderer', () => {
  const clean = report('PASS', 0);
  const finding = candidate(a, 'duplicate');
  const bad = report('INVALID', 2, [finding]);
  const altered = Object.create(clean);
  const accessor = Object.defineProperty({ ...clean }, 'status', { get() { throw new Error(privateText); } });
  const injected = Object.defineProperty([], 'toJSON', { value: () => [privateText] });
  const hostile = new Proxy(clean, { get() { throw new Error(privateText); } });
  for (const value of [
    undefined, null, false, 'PASS', JSON.stringify(clean), [], {}, altered, accessor, hostile,
    { ...clean, schema: 'result/2.1' }, { ...clean, exit: '0' }, { ...clean, exit: -0 }, { ...clean, exit: false },
    { ...clean, status: 'pass' }, { ...clean, status: 'INVALID', exit: 2 }, { ...clean, exit: 1 },
    { ...clean, message: privateText }, { ...clean, [Symbol('hidden')]: true }, { exit: 0, ...clean },
    ...Object.keys(clean).map(key => { const data = { ...clean }; delete data[key]; return data; }),
    { ...clean, findings: {} }, { ...clean, gains: null }, { ...clean, outstanding: '0' },
    { ...clean, gains: new Array(2) }, { ...clean, gains: injected }, { ...clean, findings: [finding] },
    { ...clean, gains: [b, a] }, { ...clean, gains: [c, c] }, { ...clean, outstanding: [b, a] },
    { ...clean, outstanding: [c, c] }, { ...bad, findings: [finding, finding] },
    { ...bad, findings: [candidate(c, 'invalid-verdict'), candidate(c, 'invalid-score')] },
    ...[null, undefined, [], {}, { ...finding, reason: privateText }, { ...finding, side: 'other' },
      { side: 'candidate', code: 'invalid' }, { code: 'duplicate', side: 'candidate', slot: a },
    ].map(value => ({ ...bad, findings: [value] })),
  ]) {
    assert.equal(validateResult(value, 0), false);
    assert.equal(validateResult(value, 2), false);
    assert.equal(render(value), 'INVALID (2)\ncontrol - invalid');
  }
});

test('an invalid id in any field rejects the entire report without printing it', () => {
  for (const id of [null, c.toUpperCase(), c.slice(1), `0${c}`, `${a}\n`, ` ${a}`, 'z'.repeat(32), [c], privateText]) {
    const findings = [candidate(id, 'duplicate')];
    assert.equal(validateResult(report('INVALID', 2, findings), 2), false);
    assert.deepEqual(makeResult(findings), invalid);
    for (const lists of [[[id], []], [[], [id]]]) {
      assert.equal(validateResult(report('PASS', 0, [], ...lists), 0), false);
      assert.deepEqual(makeResult([], ...lists), invalid);
    }
  }
});

test('observed exit, declared exit, and all evidence must agree', () => {
  const findings = [candidate(a, 'hard-breach'), candidate(b, 'unscored'), candidate(c, 'duplicate')];
  const statuses = ['PASS', 'REGRESSION', 'INCOMPLETE', 'INVALID'];
  const exits = [0, 1, 3, 2];
  for (const [n, exit] of exits.entries()) {
    const evidence = findings.slice(0, n);
    const result = report(statuses[n], exit, evidence);
    assert.deepEqual(makeResult(evidence), result);
    for (const observed of [...exits, String(exit), undefined, null]) {
      assert.equal(validateResult(result, observed), observed === exit);
    }
    for (const status of statuses) {
      for (const claimed of exits) {
        assert.equal(validateResult(report(status, claimed, evidence), claimed), status === statuses[n] && claimed === exit);
      }
    }
  }
});

test('a defective reference, control or affected candidate slot cannot support performance claims', () => {
  for (const blocker of [
    { side: 'reference', slot: b, code: 'unapproved' }, { side: 'control', slot: b, code: 'exception' },
    candidate(a, 'duplicate'), candidate(a, 'missing-verdict'), candidate(null, 'missing'),
  ]) {
    const [status, exit] = blocker.code.startsWith('missing') ? ['INCOMPLETE', 3] : ['INVALID', 2];
    assert.equal(validateResult(report(status, exit, [blocker], [a]), exit), false);
    assert.equal(validateResult(report(status, exit, [blocker], [], [a]), exit), false);
    const loss = candidate(a, 'new-failure');
    const findings = blocker.side === 'candidate' ? [blocker, loss] : [loss, blocker];
    assert.equal(validateResult(report(status, exit, findings), exit), false);
  }
  for (const code of ['new-failure', 'hard-breach', 'excess-loss']) {
    const findings = [candidate(a, code)];
    assert.equal(validateResult(report('REGRESSION', 1, findings, [a]), 1), false);
    assert.equal(validateResult(report('REGRESSION', 1, findings, [b]), 1), true);
  }
  assert.equal(validateResult(report('REGRESSION', 1, [candidate(a, 'new-failure')], [], [a]), 1), false);
  assert.equal(validateResult(report('REGRESSION', 1, [candidate(a, 'excess-loss')], [], [a]), 1), true);
  assert.equal(validateResult(report('PASS', 0, [], [a], [a]), 0), true);
});

function hexId(index) {
  return index.toString(16).padStart(32, '0');
}

test('512 distinct reviewed ids are shared across lists, findings and sides', () => {
  const slots = Array.from({ length: 512 }, (_, i) => hexId(i));
  const evidence = [candidate(slots[0], 'excess-loss')];
  const complete = report('REGRESSION', 1, evidence, slots.slice(1), slots);
  assert.equal(validateResult(complete, 1), true);
  const extra = [candidate(hexId(512), 'excess-loss')];
  assert.equal(validateResult({ ...complete, findings: extra }, 1), false);
  assert.deepEqual(makeResult(extra, [], slots), limit);
});

function boundaryReport(lastCode) {
  const findings = [];
  for (const side of ['candidate', 'reference']) {
    for (let i = 1; i <= 484; i++) {
      for (const code of ['definition-mismatch', 'revision-mismatch', 'scorer-mismatch']) {
        findings.push({ side, slot: hexId(i), code });
      }
    }
    if (side === 'candidate') {
      for (let i = 485; i <= 491; i++) findings.push(candidate(hexId(i), i <= 487 ? 'invalid-score' : 'invalid-verdict'));
      findings.push(candidate(hexId(492), lastCode));
    }
  }
  return report('INVALID', 2, findings);
}

test('the full compact JSON budget excludes LF and applies after deduplication, before rendering', () => {
  const exact = boundaryReport('duplicate');
  const over = boundaryReport('provenance');
  assert.equal(Buffer.byteLength(JSON.stringify(exact)), 262144);
  assert.equal(Buffer.byteLength(JSON.stringify(over)), 262145);
  assert.deepEqual(makeResult([...exact.findings, ...exact.findings].reverse()), exact);
  assert.equal(validateResult(exact, 2), true);
  assert.equal(render(exact).split('\n').at(-1), `reference ${hexId(484)} scorer-mismatch`);
  assert.deepEqual(makeResult(over.findings), limit);
  assert.equal(validateResult(over, 2), false);
  assert.equal(render(over), 'INVALID (2)\ncontrol - limit');
});
