import { DECIMAL_PLACES, decimal, decimalUnits, integerValue } from './decimal.mjs';

export function pfObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !decimal(value);
}

function pfMatchesCount(value, known, unknown = 0) {
  const count = integerValue(value);
  return count !== undefined && count >= BigInt(known) && (unknown === Infinity || count <= BigInt(known + unknown));
}

function pfAdd(total, term) {
  return total === null || term === null ? null : total + term;
}

function pfMean({ score, weight }) {
  return score === null || !weight ? null : score / weight;
}

function pfAmount(units, places = DECIMAL_PLACES) {
  return units === null ? NaN : Number(`${units}e-${places}`);
}

function pfMatchesAmount(value, expected) {
  if (!decimal(value)) return false;
  const actual = Number(value);
  if (!Number.isFinite(actual)) return false;
  if (Number.isNaN(expected)) return true;
  const slack = 16 * Number.EPSILON * Math.max(1, Math.abs(actual), Math.abs(expected));
  return Number.isFinite(expected) && Math.abs(actual - expected) <= slack;
}

export function pfTestCounts() {
  return { passed: 0, failed: 0, errors: 0, unknownVerdicts: 0, unknownTests: 0 };
}

export function pfLedger() {
  return { names: new Map(), unknownNames: 0, score: 0n, weight: 0n, passed: 0, failed: 0, unknownVerdicts: 0 };
}

export function pfUnknownPrompt(prompt, components = Infinity, tests = 1) {
  prompt.unknownNames += components;
  prompt.unknownVerdicts += components;
  if (components) prompt.score = null;
  prompt.tests.unknownTests += tests;
}

function pfAccumulate(ledger, name, score, weight) {
  if (!name) {
    ledger.unknownNames++;
    return;
  }
  let group = ledger.names.get(name);
  if (!group) {
    group = { score: 0n, weight: 0n, count: 0 };
    ledger.names.set(name, group);
  }
  group.count++;
  group.score = pfAdd(group.score, score);
  group.weight = pfAdd(group.weight, weight);
}

export function pfContribute(ledger, prompt, component, name, rawWeight) {
  const { score, pass } = component;
  if (pass === true) ledger.passed++;
  else if (pass === false) ledger.failed++;
  else if (pass !== undefined) ledger.unknownVerdicts++;
  const units = decimalUnits(score);
  const weight = decimalUnits(rawWeight);
  const weighted = units === null || weight === null ? null : units * weight;
  ledger.score = pfAdd(ledger.score, weighted);
  ledger.weight = pfAdd(ledger.weight, weight);
  pfAccumulate(ledger, name, weighted, weight);
  pfAccumulate(prompt, name, weighted, weight);
}

function pfMatchesMap(map, ledger, property, mean) {
  if (!pfObject(map)) return false;
  const { names, unknownNames } = ledger;
  const keys = Object.keys(map);
  if (keys.length < names.size || keys.length > names.size + unknownNames) return false;
  if (unknownNames) {
    for (const name of names.keys()) if (!Object.hasOwn(map, name)) return false;
  }
  for (const key of keys) {
    const group = names.get(key);
    if (!unknownNames && !group) return false;
    if (property === 'count') {
      if (!pfMatchesCount(map[key], group?.count ?? 0, unknownNames)) return false;
    } else {
      const units = unknownNames ? null : mean ? pfMean(group) : group[property];
      const places = property === 'score' && !mean ? 2 * DECIMAL_PLACES : DECIMAL_PLACES;
      if (!pfMatchesAmount(map[key], pfAmount(units, places))) return false;
    }
  }
  return true;
}

function pfCheckNamed(source, ledger, scope, requireWeights, issues) {
  if (!pfMatchesMap(source.namedScores, ledger, 'score', scope === 'case')) issues.add(`${scope}-sum`);
  if (requireWeights || Object.hasOwn(source, 'namedScoreWeights')) {
    if (!pfMatchesMap(source.namedScoreWeights, ledger, 'weight', false)) issues.add(`${scope}-weight`);
  }
  if (scope === 'prompt' || Object.hasOwn(source, 'namedScoresCount')) {
    if (!pfMatchesMap(source.namedScoresCount, ledger, 'count', false)) issues.add(`${scope}-count`);
  }
}

function pfAddVerdict(tests, pass) {
  if (pass === true) tests.passed++;
  else if (pass === false) tests.failed++;
  else tests.unknownVerdicts++;
}

function pfGradedVerdict(row, ledger, issues) {
  const { success, gradingResult, failureReason } = row;
  const expected = ledger.failed ? false : ledger.unknownVerdicts ? undefined : true;
  if (typeof success !== 'boolean' || success !== gradingResult.pass || (expected !== undefined && expected !== success)
      || !pfMatchesCount(failureReason, success ? 0 : 1)) issues.add('case-verdict');
  return expected;
}

export function pfFinishCase(row, ledger, prompt, run, issues) {
  pfCheckNamed(row, ledger, 'case', false, issues);
  if (row.gradingResult === null) {
    if (!pfMatchesCount(row.score, 0)) issues.add('case-grade');
    if (row.success !== false || !pfMatchesCount(row.failureReason, 2)) issues.add('case-verdict');
    prompt.tests.errors++;
    run.errors++;
    return;
  }
  const grade = row.gradingResult;
  pfCheckNamed(grade, ledger, 'case', true, issues);
  if (ledger.weight === 0n) issues.add('unsupported');
  const mean = pfMean(ledger);
  const expected = pfAmount(mean);
  if (!pfMatchesAmount(row.score, expected) || !pfMatchesAmount(grade.score, expected)) issues.add('case-grade');
  prompt.score = pfAdd(prompt.score, mean);
  prompt.passed += ledger.passed;
  prompt.failed += ledger.failed;
  prompt.unknownVerdicts += ledger.unknownVerdicts;
  const pass = pfGradedVerdict(row, ledger, issues);
  pfAddVerdict(prompt.tests, pass);
  pfAddVerdict(run, pass);
}

export function pfCheckPrompt(prompt, issues) {
  const { metrics } = prompt.source;
  pfCheckNamed(metrics, prompt, 'prompt', true, issues);
  if (!pfMatchesAmount(metrics.score, pfAmount(prompt.score))) issues.add('prompt-grade');
  if (!pfMatchesCount(metrics.assertPassCount, prompt.passed, prompt.unknownVerdicts)) issues.add('prompt-assertions-passed');
  if (!pfMatchesCount(metrics.assertFailCount, prompt.failed, prompt.unknownVerdicts)) issues.add('prompt-assertions-failed');
  const { tests } = prompt;
  const unknown = tests.unknownVerdicts + tests.unknownTests;
  if (!pfMatchesCount(metrics.testPassCount, tests.passed, unknown)) issues.add('prompt-tests-passed');
  if (!pfMatchesCount(metrics.testFailCount, tests.failed, unknown)) issues.add('prompt-tests-failed');
  if (!pfMatchesCount(metrics.testErrorCount, tests.errors, tests.unknownTests)) issues.add('prompt-tests-errors');
}

export function pfCheckRun(stats, tests, issues) {
  const unknown = tests.unknownVerdicts + tests.unknownTests;
  if (!pfMatchesCount(stats.successes, tests.passed, unknown)) issues.add('run-passed');
  if (!pfMatchesCount(stats.failures, tests.failed, unknown)) issues.add('run-failed');
  if (!pfMatchesCount(stats.errors, tests.errors, tests.unknownTests)) issues.add('run-errors');
}
