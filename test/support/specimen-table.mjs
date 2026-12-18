import { ids } from './v2.mjs';

const candidate = (code, slot = null) => ({ side: 'candidate', slot, code });
const reference = (code, slot = null) => ({ side: 'reference', slot, code });
const control = (code, slot = null) => ({ side: 'control', slot, code });
const kenya = ids['KE.cap'];
const peru = ids['PE.cap'];
const excess = candidate('excess-loss', kenya);
const breach = candidate('hard-breach', kenya);
const failure = candidate('new-failure', kenya);
const losses = [excess, breach, failure];
const missingKenya = [candidate('missing', kenya), candidate('missing', ids['KE.fmt'])];
const missingFrance = [candidate('missing', ids['FR.cap']), candidate('missing', ids['FR.fmt'])];
const repeatedJapan = [candidate('duplicate', ids['JP.cap']), candidate('duplicate', ids['JP.fmt'])];
const formats = [ids['KE.fmt'], ids['FR.fmt'], ids['JP.fmt'], ids['PE.fmt']];
const missingFormats = formats.map(id => candidate('missing', id));
const unscoredReference = [reference('unscored', peru), reference('unscored', ids['PE.fmt'])];
const unapproved = reference('unapproved', kenya);

function result(status, exit, findings, gains = [], outstanding = []) {
  return { schema: 'result/2.0', status, exit, findings, gains, outstanding };
}

const pass = result('PASS', 0, []);
const invalid = (...findings) => result('INVALID', 2, findings);
const incomplete = (...findings) => result('INCOMPLETE', 3, findings);
const regression = (...findings) => result('REGRESSION', 1, findings);
const malformed = invalid(candidate('invalid'));
const unsupported = invalid(candidate('unsupported'));
const badPlan = invalid(control('invalid'));
const replaced = invalid(candidate('unexpected'), ...missingKenya);

function outcomes(reader) {
  const count = candidate(reader === 'promptfoo' ? 'prompt-count' : 'metric-passed');
  const otherTotal = candidate(reader === 'promptfoo' ? 'prompt-weight' : 'metric-scores');
  return {
    pass,
    reversed: pass,
    loss: regression(...losses),
    'noncritical-loss': regression(excess, failure),
    unscored: incomplete(candidate('unscored', peru), candidate('unscored', ids['PE.fmt'])),
    gap: incomplete(...missingKenya),
    replaced,
    extra: invalid(candidate('unexpected')),
    partial: incomplete(...missingFormats),
    'paired-omission': invalid(...missingFormats, ...formats.map(id => reference('missing', id))),
    'authorized-four': pass,
    'missing-manifest': invalid(control('missing')),
    absent: incomplete(candidate('missing')),
    'both-absent': invalid(candidate('missing'), reference('missing')),
    empty: malformed,
    truncated: malformed,
    'invalid-utf8': malformed,
    'utf8-bom': malformed,
    'malformed-pair': invalid(candidate('invalid'), control('invalid')),
    'decoded-duplicate': malformed,
    'too-deep': invalid(candidate('limit')),
    'extreme-exponent': invalid(candidate('limit')),
    'aggregate-only': unsupported,
    'wrong-version-or-conversation': unsupported,
    'both-shapes': unsupported,
    'bad-count': invalid(count),
    'bad-count-and-loss': invalid(count, ...losses),
    'two-totals-and-loss': invalid(count, otherTotal, ...losses),
    'missing-and-loss': incomplete(...losses, ...missingFrance),
    'duplicate-and-loss': invalid(...losses, ...missingFrance, ...repeatedJapan),
    'duplicate-loss-and-totals': invalid(count, otherTotal, ...losses, ...missingFrance, ...repeatedJapan),
    'invalid-score': invalid(candidate('invalid-score', kenya)),
    'exact-tie': pass,
    'below-tie': regression(excess),
    'duplicate-id': badPlan,
    'duplicate-selector': badPlan,
    'duplicate-tuple': badPlan,
    'delimiter-pair': pass,
    'structural-match': pass,
    'structural-change': replaced,
    'missing-proof': invalid(candidate('provenance', kenya)),
    'duplicate-proof': invalid(candidate('provenance', kenya)),
    'profile-drift': invalid(candidate('provenance')),
    'two-proof-defects': invalid(candidate('definition-mismatch', kenya), candidate('scorer-mismatch', kenya)),
    'changed-scorer': invalid(candidate('scorer-mismatch', kenya)),
    'changed-predicate': invalid(candidate('definition-mismatch', kenya)),
    'changed-revision': invalid(candidate('revision-mismatch', kenya), candidate('revision-mismatch', ids['KE.fmt'])),
    'proof-and-loss': invalid(...losses, candidate('scorer-mismatch', peru)),
    'unknown-treatment': invalid(candidate('binding')),
    'duplicate-treatment': badPlan,
    'candidate-whitespace': invalid(candidate('binding')),
    'policy-whitespace': invalid(control('binding')),
    'invalid-policy': badPlan,
    'invalid-and-absent': invalid(candidate('missing'), control('invalid')),
    'hard-reference': invalid(reference('hard-breach', kenya)),
    'incomplete-reference': invalid(...unscoredReference),
    'reference-and-duplicates': invalid(...missingFrance, ...repeatedJapan, ...unscoredReference),
    unapproved: invalid(unapproved),
    outstanding: result('PASS', 0, [], [], [kenya]),
    gain: result('PASS', 0, [], [kenya]),
    unverified: invalid(control('unverified-approval', kenya), unapproved),
    stale: invalid(control('stale-approval', kenya), unapproved),
  };
}

export const specimens = ['promptfoo', 'deepeval'].flatMap(reader =>
  Object.entries(outcomes(reader)).map(([name, expected]) => ({
    id: `${reader}/${name}`, reader, name,
    argv: ['check', 'candidate.json', '--treatment', name],
    expected,
  })));
