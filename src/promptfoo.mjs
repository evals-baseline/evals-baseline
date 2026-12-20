import { compareDecimal, decimal, integerValue, keyOf } from './decimal.mjs';
import { pfCheckPrompt, pfCheckRun, pfContribute, pfFinishCase, pfLedger, pfObject, pfTestCounts, pfUnknownPrompt } from './promptfoo-totals.mjs';

function pfString(value) {
  return typeof value === 'string' && value.length > 0;
}

function pfProfile(value) {
  const results = value?.results;
  return pfObject(value) && pfObject(value.metadata) && value.metadata.promptfooVersion === '0.125.1'
    && !(Array.isArray(value.testCases) && Array.isArray(value.metricsScores))
    && !pfCustomAggregation(value.config) && !pfCustomAggregation(value.config?.defaultTest)
    && pfObject(results) && integerValue(results.version) === 3n && pfObject(results.stats)
    && Array.isArray(results.prompts) && results.prompts.length > 0
    && Array.isArray(results.results) && results.results.length > 0;
}

function pfPrompts(sources) {
  const prompts = new Map();
  for (const [index, source] of sources.entries()) {
    if (!pfObject(source) || !pfObject(source.metrics) || !pfString(source.provider) || prompts.has(source.provider)) return;
    prompts.set(source.provider, { source, index, tests: pfTestCounts(), ...pfLedger() });
  }
  return prompts;
}

function pfProvider(provider) {
  if (!pfObject(provider) || !pfString(provider.id)) return;
  if (Object.hasOwn(provider, 'label') && typeof provider.label !== 'string') return;
  return { id: provider.id, label: provider.label ?? null };
}

function pfPromptReference(row, prompt) {
  const { source, index } = prompt;
  if (Object.hasOwn(row, 'promptIdx') && integerValue(row.promptIdx) !== BigInt(index)) return false;
  if (Object.hasOwn(row, 'promptId') && (!pfString(row.promptId) || row.promptId !== source.id)) return false;
  if (!Object.hasOwn(row, 'prompt')) return true;
  if (!pfObject(row.prompt)) return false;
  for (const key of ['id', 'label', 'provider']) {
    if (Object.hasOwn(row.prompt, key) && (!pfString(row.prompt[key]) || row.prompt[key] !== source[key])) return false;
  }
  return true;
}

function pfCustomAggregation(source) {
  return source?.assertScoringFunction !== undefined || source?.options?.assertScoringFunction !== undefined;
}

function pfWeight(assertion) {
  if (!Object.hasOwn(assertion, 'weight')) return 1;
  const { weight } = assertion;
  return decimal(weight) && compareDecimal(weight, 0) > 0 ? weight : NaN;
}

function pfFlat(assertion) {
  return pfObject(assertion) && pfString(assertion.type) && pfString(assertion.metric)
    && assertion.type !== 'assert-set' && assertion.assert === undefined && assertion.assertions === undefined
    && assertion.componentResults === undefined
    && !pfCustomAggregation(assertion) && decimal(pfWeight(assertion));
}

function pfDeclarations(assertions, issues) {
  const remaining = new Map();
  for (const assertion of assertions) {
    if (!pfFlat(assertion)) {
      issues.add('unsupported');
      continue;
    }
    const key = keyOf(assertion);
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  return remaining;
}

function pfUniformTerms(assertions) {
  if (!assertions?.length || !assertions.every(pfFlat)) return { name: null, weight: NaN };
  const first = assertions[0];
  const sameName = assertions.every(item => item.metric === first.metric);
  const sameWeight = assertions.every(item => compareDecimal(item.weight ?? 1, first.weight ?? 1) === 0);
  return { name: sameName ? first.metric : null, weight: sameWeight ? pfWeight(first) : NaN };
}

function pfConsume(current, remaining, assertion) {
  const key = keyOf(assertion);
  const count = remaining.get(key);
  if (count === undefined) return false;
  if (count) remaining.set(key, count - 1);
  else (current.excess ??= new Set()).add(key);
  return true;
}

function pfRejectExcess({ observations, excess }, start) {
  for (let i = start; i < observations.length; i++) {
    const evidence = observations[i];
    const { selector, codes } = evidence;
    if (!excess.has(keyOf(selector.assertion))) continue;
    if (codes) {
      if (!codes.includes('invalid')) codes.push('invalid');
    } else {
      observations[i] = { selector, state: 'invalid', codes: ['invalid'], evidence };
    }
  }
}

function pfSelector(subject, assertion) {
  return { provider: subject.provider, vars: subject.vars, assertion };
}

function pfObservation(current, assertion, component, state, fault) {
  const { subject, observations, rowFault } = current;
  if (!subject) return;
  const selector = pfSelector(subject, assertion);
  if (state === 'ambiguous') {
    observations.push({ selector, state });
    if (rowFault || fault) current.issues.add(rowFault || fault);
    return;
  }
  const score = component?.score;
  const pass = component?.pass;
  const invalidScore = state !== 'unscored' && !decimal(score);
  const invalidPass = pass !== undefined && typeof pass !== 'boolean';
  if (!rowFault && !fault && !invalidScore && !invalidPass) {
    const observation = { selector, score, pass, state };
    if (component === null) observation.providerError = true;
    observations.push(observation);
    return;
  }
  const codes = [];
  if (rowFault) codes.push(rowFault);
  if (fault && fault !== rowFault) codes.push(fault);
  if (invalidScore) codes.push('invalid-score');
  if (invalidPass) codes.push('invalid-verdict');
  observations.push({ selector, state: 'invalid', codes });
}

function pfScoringError(component) {
  return component.error != null || component.metadata?.scoringError != null;
}

function pfComponent(current, component, remaining) {
  const { ledger, prompt, issues } = current;
  if (!pfObject(component)) {
    issues.add('unsupported');
    current.uncertain = true;
    pfContribute(ledger, prompt, { pass: null }, null, NaN);
    return;
  }
  const { assertion, score, pass } = component;
  const erased = assertion == null || (pfString(assertion.metric) && assertion.type === undefined);
  const error = pfScoringError(component);
  const unscored = error && score === undefined && pass === undefined;
  let fault;
  if (!erased && !pfFlat(assertion)) fault = 'unsupported';
  else if (!erased && remaining && !pfConsume(current, remaining, assertion)) fault = 'invalid';
  if (component.componentResults !== undefined || component.assertions !== undefined || pfCustomAggregation(component)) fault = 'unsupported';
  if (error && !unscored) fault = 'invalid';
  const name = pfString(assertion?.metric) ? assertion.metric : null;
  if (!unscored && erased) {
    const uniform = current.uniform ??= pfUniformTerms(current.assertions);
    pfContribute(ledger, prompt, component, name ?? uniform.name, uniform.weight);
  } else if (!unscored) {
    pfContribute(ledger, prompt, component, name, pfObject(assertion) ? pfWeight(assertion) : NaN);
  }
  if (erased) pfObservation(current, name ? { metric: name } : null, component, 'ambiguous', fault);
  else if (!pfObject(assertion) || !name) {
    issues.add('unsupported');
    current.uncertain = true;
  } else pfObservation(current, assertion, component, unscored ? 'unscored' : pass === undefined ? 'missing-verdict' : 'scored', fault);
}

function pfGrade(current, assertions, components) {
  const remaining = assertions && pfDeclarations(assertions, current.issues);
  if (assertions?.length === components.length) current.assertions = assertions;
  else if (assertions) current.issues.add('invalid');
  const start = current.observations.length;
  for (const component of components) pfComponent(current, component, remaining);
  if (current.excess) pfRejectExcess(current, start);
}

function pfProviderError(current, row, assertions) {
  const error = pfString(row.response?.error) || pfString(row.error);
  for (const assertion of assertions) {
    if (!pfFlat(assertion)) {
      current.issues.add('unsupported');
      if (pfObject(assertion) && pfString(assertion.metric) && pfString(assertion.type)) {
        pfObservation(current, assertion, null, 'unscored', 'unsupported');
      } else current.uncertain = true;
    } else pfObservation(current, assertion, null, 'unscored', error ? undefined : 'invalid');
  }
}

function pfAssign(context, row, provider) {
  const prompt = provider && context.prompts.get(provider.label ?? provider.id);
  if (prompt) return prompt;
  const index = integerValue(row?.promptIdx);
  const source = index !== undefined && context.sources[index];
  const results = row?.gradingResult?.componentResults;
  const components = row?.gradingResult === null ? 0 : Array.isArray(results) && results.length ? results.length : Infinity;
  if (source) pfUnknownPrompt(context.prompts.get(source.provider), components);
  else {
    context.unknownPrompts++;
    context.unknownComponents += components;
  }
}

function pfRowFault(row, prompt) {
  if (!prompt || !decimal(row.testIdx) || pfCustomAggregation(row) || pfCustomAggregation(row.testCase)
      || pfCustomAggregation(row.gradingResult)) return 'unsupported';
  if (!pfPromptReference(row, prompt)) return 'invalid';
  if (Object.hasOwn(row, 'vars') && keyOf(row.vars) !== keyOf(row.testCase.vars)) return 'invalid';
  if (row.gradingResult !== null && (row.response?.error != null || integerValue(row.failureReason) === 2n)) return 'invalid';
}

function pfRow(context, row) {
  const { issues, observations, tests } = context;
  const provider = pfProvider(row?.provider);
  const prompt = pfAssign(context, row, provider);
  const testCase = row?.testCase;
  const grade = row?.gradingResult;
  const subject = provider && pfObject(testCase?.vars) && { provider, vars: testCase.vars };
  if (!subject) {
    issues.add('unsupported');
    context.uncertainCases = undefined;
  }
  if (!pfObject(row) || (grade !== null && (!pfObject(grade) || !Array.isArray(grade.componentResults) || !grade.componentResults.length))) {
    issues.add('unsupported');
    context.uncertainCases?.push(subject);
    if (prompt) pfUnknownPrompt(prompt);
    tests.unknownTests++;
    return;
  }
  const assertions = Array.isArray(testCase?.assert) && testCase.assert.length ? testCase.assert : undefined;
  if (!assertions && grade === null) issues.add('unsupported');
  const current = {
    observations, issues, subject, ledger: pfLedger(),
    rowFault: subject && assertions ? pfRowFault(row, prompt) : 'unsupported',
    prompt: prompt ?? { tests: pfTestCounts(), ...pfLedger() },
  };
  if (grade === null) pfProviderError(current, row, assertions ?? []);
  else pfGrade(current, assertions, grade.componentResults);
  pfFinishCase(row, current.ledger, current.prompt, tests, issues);
  if (current.uncertain || (!assertions && grade === null)) context.uncertainCases?.push(subject);
}

function pfUnsupported() {
  return { observations: [], issues: ['unsupported'] };
}

export function promptfoo(value) {
  if (!pfProfile(value)) return pfUnsupported();
  const { prompts: sources, results, stats } = value.results;
  const prompts = pfPrompts(sources);
  if (!prompts) return pfUnsupported();
  const context = {
    sources, prompts, observations: [], issues: new Set(), tests: pfTestCounts(),
    unknownPrompts: 0, unknownComponents: 0, uncertainCases: [],
  };
  for (const row of results) pfRow(context, row);
  if (!context.observations.length) return pfUnsupported();
  for (const prompt of prompts.values()) {
    if (context.unknownPrompts) pfUnknownPrompt(prompt, context.unknownComponents, context.unknownPrompts);
    pfCheckPrompt(prompt, context.issues);
  }
  pfCheckRun(stats, context.tests, context.issues);
  const result = { observations: context.observations, issues: [...context.issues] };
  if (context.issues.has('unsupported') && context.uncertainCases) result.uncertainCases = context.uncertainCases;
  return result;
}
