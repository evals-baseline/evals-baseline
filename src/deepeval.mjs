import { decimal, integerValue, keyOf } from './decimal.mjs';

function deepObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !decimal(value);
}

function deepField(row, key) {
  return Object.hasOwn(row, key) ? row[key] : undefined;
}

function deepName(value) {
  return typeof value === 'string' && value.length > 0;
}

function deepRunShape(run) {
  if (!deepObject(run)) return false;
  const conversations = deepField(run, 'conversationalTestCases');
  const results = deepField(run, 'results');
  return Array.isArray(deepField(run, 'testCases')) && Array.isArray(deepField(run, 'metricsScores')) &&
    (conversations === undefined || (Array.isArray(conversations) && conversations.length === 0)) &&
    !(deepObject(results) && decimal(deepField(results, 'version')));
}

function deepGrade(row) {
  const score = deepField(row, 'score');
  const pass = deepField(row, 'success');
  if (Object.hasOwn(row, 'error')) {
    if (deepName(row.error) && !Object.hasOwn(row, 'score') && pass === false) {
      return { state: 'unscored', pass };
    }
    return { state: 'invalid', codes: ['invalid'] };
  }
  const measured = decimal(score);
  const judged = typeof pass === 'boolean';
  if (measured && !Object.hasOwn(row, 'success')) return { state: 'missing-verdict', score };
  if (measured && judged) return { state: 'scored', score, pass };
  const codes = [];
  if (!measured) codes.push('invalid-score');
  if (!judged) codes.push('invalid-verdict');
  return { state: 'invalid', codes, pass: judged ? pass : undefined };
}

function deepObservation(identity, row, grade) {
  const { name } = row;
  const threshold = deepField(row, 'threshold');
  const strictMode = deepField(row, 'strictMode');
  const selector = { ...identity, metric: { name } };
  const omitted = grade.state === 'missing-verdict' && !Object.hasOwn(row, 'threshold');
  if (!Object.hasOwn(row, 'strictMode') || (!omitted && !Object.hasOwn(row, 'threshold'))) {
    return { selector, state: 'ambiguous' };
  }
  if (typeof strictMode !== 'boolean' || (!omitted && !decimal(threshold))) {
    return { selector, state: 'invalid', codes: [...(grade.codes ?? []), 'unsupported'] };
  }
  selector.metric.threshold = omitted ? null : threshold;
  selector.metric.strictMode = strictMode;
  return { selector, ...grade };
}

function deepTotals() {
  return { scores: new Map(), passes: 0, fails: 0, errors: 0, unknown: 0, unreadableScores: 0 };
}

function deepAccount(groups, name, grade) {
  let group = groups.get(name);
  if (!group) {
    group = deepTotals();
    groups.set(name, group);
  }
  if (grade.state === 'unscored' || grade.state === 'missing-verdict') {
    group.errors++;
    return grade.state === 'missing-verdict';
  }
  if (typeof grade.pass !== 'boolean') {
    group.unknown++;
    return undefined;
  }
  if (grade.pass) group.passes++;
  else group.fails++;
  if (grade.state === 'scored') {
    const key = keyOf(grade.score);
    group.scores.set(key, (group.scores.get(key) ?? 0) + 1);
  } else {
    group.unreadableScores++;
  }
  return grade.pass;
}

function deepIdentity(row) {
  if (!deepObject(row)) return undefined;
  const input = deepField(row, 'input');
  const expectedOutput = deepField(row, 'expectedOutput') ?? null;
  if (typeof input === 'string' && (expectedOutput === null || typeof expectedOutput === 'string')) {
    return { input, expectedOutput };
  }
}

function deepUnsupportedCase(context, identity) {
  context.issues.add('unsupported');
  if (identity) context.uncertainCases?.push(identity);
  else context.uncertainCases = undefined;
}

function deepCase(context, row) {
  const { issues, observations, groups } = context;
  const identity = deepIdentity(row);
  if (!deepObject(row) || !Array.isArray(deepField(row, 'metricsData'))) {
    deepUnsupportedCase(context, identity);
    context.unknownGroups = true;
    return undefined;
  }
  let unreadable = false;
  let verdict = true;
  for (const metric of row.metricsData) {
    if (!deepObject(metric) || !deepName(deepField(metric, 'name'))) {
      unreadable = true;
      if (verdict !== false) verdict = undefined;
      continue;
    }
    const grade = deepGrade(metric);
    if (identity) observations.push(deepObservation(identity, metric, grade));
    const pass = deepAccount(groups, metric.name, grade);
    if (pass !== true && verdict !== false) verdict = pass;
  }
  if (unreadable) context.unknownGroups = true;
  if (unreadable || !identity) deepUnsupportedCase(context, identity);
  const success = deepField(row, 'success');
  if (typeof success !== 'boolean') issues.add('invalid');
  else if (verdict !== undefined && verdict !== success) issues.add('case-verdict');
  return verdict;
}

function deepCount(issues, value, expected, unknown, code) {
  const count = integerValue(value);
  if (count === undefined || count < 0n) issues.add('invalid');
  else if (count < BigInt(expected) || (unknown !== null && count > BigInt(expected + unknown))) issues.add(code);
}

function deepScores(issues, scores, group, unknown) {
  if (!Array.isArray(scores)) {
    issues.add('invalid');
    return;
  }
  let unmatched = 0;
  for (const score of scores) {
    if (!decimal(score)) {
      issues.add('invalid');
      return;
    }
    const key = keyOf(score);
    const count = group.scores.get(key);
    if (!count) unmatched++;
    else if (count === 1) group.scores.delete(key);
    else group.scores.set(key, count - 1);
  }
  if (group.scores.size || unmatched < group.unreadableScores ||
    (unknown !== null && unmatched > group.unreadableScores + unknown)) issues.add('metric-scores');
}

function deepSummaries(context, rows) {
  const { issues, groups, unknownGroups } = context;
  const summaries = new Map();
  for (const row of rows) {
    const name = deepObject(row) && deepField(row, 'metric');
    if (!deepName(name)) {
      issues.add('invalid');
      continue;
    }
    if (summaries.has(name)) {
      issues.add('invalid');
      summaries.set(name, null);
      continue;
    }
    if (!groups.has(name)) {
      if (!unknownGroups) issues.add('invalid');
      else groups.set(name, deepTotals());
    }
    summaries.set(name, row);
  }
  for (const [name, group] of groups) {
    const row = summaries.get(name);
    if (!row) {
      issues.add('invalid');
      continue;
    }
    const unknown = unknownGroups ? null : group.unknown;
    deepScores(issues, deepField(row, 'scores'), group, unknown);
    deepCount(issues, deepField(row, 'passes'), group.passes, unknown, 'metric-passed');
    deepCount(issues, deepField(row, 'fails'), group.fails, unknown, 'metric-failed');
    deepCount(issues, deepField(row, 'errors'), group.errors, unknown, 'metric-errors');
  }
}

export function deepeval(value) {
  const observations = [];
  if (!deepRunShape(value)) return { observations, issues: ['unsupported'] };
  const issues = new Set();
  const context = { issues, observations, groups: new Map(), unknownGroups: false, uncertainCases: [] };
  let passed = 0;
  let failed = 0;
  for (const row of value.testCases) {
    const verdict = deepCase(context, row);
    if (verdict === true) passed++;
    else if (verdict === false) failed++;
  }
  if (!observations.length) return { observations, issues: ['unsupported'] };
  deepSummaries(context, value.metricsScores);
  const unknown = value.testCases.length - passed - failed;
  deepCount(issues, deepField(value, 'testPassed'), passed, unknown, 'run-passed');
  deepCount(issues, deepField(value, 'testFailed'), failed, unknown, 'run-failed');
  const result = { observations, issues: [...issues] };
  if (issues.has('unsupported') && context.uncertainCases) result.uncertainCases = context.uncertainCases;
  return result;
}
