import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { compare } from '../src/compare.mjs';
import { CONTROL_LIMIT, RUN_LIMIT, decode } from '../src/json.mjs';
import { verify } from '../src/verify.mjs';
import { sharedMetricSwap } from './support/decision-mixed.mjs';
import { approve, definitionHash, expectDecision } from './support/decision-samples.mjs';
import { readFixtureText } from './support/fixtures.mjs';
import { ids } from './support/v2.mjs';

const capital = ids['KE.cap'];
const format = ids['KE.fmt'];

function snapshot(text, limit) {
  const bytes = Buffer.from(text);
  return { value: decode(bytes, limit), sha256: createHash('sha256').update(bytes).digest('hex') };
}

function goodPair(reader) {
  const run = readFixtureText(reader, 'run-good.json');
  return {
    manifest: readFixtureText(reader, 'manifest.json'),
    policy: readFixtureText(reader, 'policy.json'),
    trust: JSON.parse(readFixtureText(reader, 'evals-trust.json')),
    reference: run,
    candidate: run,
  };
}

function expectRefusal(pair, side, code, slot = null) {
  const snapshots = {
    manifest: snapshot(pair.manifest, CONTROL_LIMIT),
    policy: snapshot(pair.policy, CONTROL_LIMIT),
    trust: snapshot(JSON.stringify(pair.trust), CONTROL_LIMIT),
    reference: pair.reference === undefined ? { error: 'missing' } : snapshot(pair.reference, RUN_LIMIT),
    candidate: snapshot(pair.candidate, RUN_LIMIT),
  };
  assert.deepEqual(compare(verify(snapshots, 'good')), {
    schema: 'result/2.0', status: 'INVALID', exit: 2,
    findings: [{ side, slot, code }], gains: [], outstanding: [],
  });
}

for (const reader of ['promptfoo', 'deepeval']) {
  test(`${reader}: R01 a missing reference alone is not an incomplete candidate`, () => {
    const pair = goodPair(reader);
    delete pair.reference;
    expectRefusal(pair, 'reference', 'missing');
  });

  test(`${reader}: R02 an appended reference space breaks the protected byte binding`, () => {
    const pair = goodPair(reader);
    pair.reference += ' ';
    expectRefusal(pair, 'reference', 'binding');
  });

  test(`${reader}: R03 exact reference bytes cannot authorize another treatment`, () => {
    const pair = goodPair(reader);
    pair.trust.reference.treatment = 'unreviewed';
    expectRefusal(pair, 'reference', 'provenance');
  });

  test(`${reader}: R09 an undeclared exception target is not a publishable slot`, () => {
    const pair = goodPair(reader);
    const policy = JSON.parse(pair.policy);
    policy.exceptions.push({ id: 'f'.repeat(32), reviewId: 'other-suite' });
    pair.policy = JSON.stringify(policy);
    pair.trust.policySha256 = definitionHash(policy);
    expectRefusal(pair, 'control', 'exception');
  });

  test(`${reader}: R10 a smaller inventory cannot be used under the old manifest digest`, () => {
    const pair = goodPair(reader);
    const manifest = JSON.parse(pair.manifest);
    manifest.required = manifest.required.filter(slot => slot.id !== capital);
    pair.manifest = JSON.stringify(manifest);
    expectRefusal(pair, 'control', 'binding');
  });

  test(`${reader}: T12 the unchanged passing export cannot hide a different Kenya scorer`, () => {
    const pair = goodPair(reader);
    const receipt = pair.trust.candidates.find(item => item.treatment === 'good');
    receipt.scorers.find(item => item.id === capital).scorer = 'alternate-capital';
    expectRefusal(pair, 'candidate', 'scorer-mismatch', capital);
  });

  test(`${reader}: T06 unbound shared-name checks retain both ambiguity and missing-proof findings`, () => {
    const data = sharedMetricSwap(reader);
    data.candidate = structuredClone(data.reference);
    if (reader === 'promptfoo') {
      const components = data.candidate.results.results[0].gradingResult.componentResults;
      for (const component of components) delete component.assertion;
    } else {
      for (const metric of data.candidate.testCases[0].metricsData) {
        delete metric.threshold;
        delete metric.strictMode;
      }
    }
    approve(data, capital);
    data.trust.candidates[0].scorers = [];
    expectDecision(data, 'INVALID', { findings: [
      { side: 'candidate', slot: capital, code: 'ambiguous' },
      { side: 'candidate', slot: capital, code: 'provenance' },
      { side: 'candidate', slot: format, code: 'ambiguous' },
      { side: 'candidate', slot: format, code: 'provenance' },
    ] });
  });
}
