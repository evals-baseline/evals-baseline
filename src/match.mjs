import { compareDecimal, decimal, keyOf } from './decimal.mjs';
import { promptfoo } from './promptfoo.mjs';
import { deepeval } from './deepeval.mjs';

export function meetsRawThreshold(score, threshold) {
  return Object.hasOwn(threshold, 'min')
    ? compareDecimal(score, threshold.min) >= 0
    : compareDecimal(score, threshold.max) <= 0;
}

function matchCaseKey(selector, prompt) {
  return prompt ? keyOf([selector.provider, selector.vars]) : keyOf([selector.input, selector.expectedOutput]);
}

function matchCaseLookup(cases, prompt) {
  let previous;
  let group;
  return selector => {
    const same = previous && (prompt
      ? previous.provider === selector.provider && previous.vars === selector.vars
      : previous.input === selector.input && previous.expectedOutput === selector.expectedOutput);
    if (!same) {
      group = cases.get(matchCaseKey(selector, prompt));
      previous = selector;
    }
    return group;
  };
}

function matchInventory(manifest, policy, prompt) {
  const rules = new Map(policy.rules.map(rule => [rule.id, rule]));
  const slots = [];
  const cases = new Map();
  for (const { id, selector, metric } of [...manifest.required, ...manifest.diagnostic]) {
    const slot = { id, rule: rules.get(id), defects: new Set(), count: 0 };
    slots.push(slot);
    const key = matchCaseKey(selector, prompt);
    if (!cases.has(key)) cases.set(key, { slots: [], properties: new Map() });
    const group = cases.get(key);
    group.slots.push(slot);
    if (!group.properties.has(metric)) {
      group.properties.set(metric, { slots: [], definitions: new Map(), strict: [], ordinary: [] });
    }
    const property = group.properties.get(metric);
    property.slots.push(slot);
    property.definitions.set(keyOf(prompt ? selector.assertion : selector.metric), slot);
    if (!prompt) (selector.metric.strictMode ? property.strict : property.ordinary).push(slot);
  }
  return { slots, lookup: matchCaseLookup(cases, prompt) };
}

function matchAmbiguous(context, slots) {
  if (slots?.length) context.ambiguous.add(slots);
  else context.issues.add('ambiguous');
}

function matchUnexpected(context) {
  context.issues.add('unexpected');
}

function matchChangedDefinitions(context) {
  for (const { slots } of context.changed) {
    let surplus = true;
    for (const slot of slots) {
      if (slot.matchedDefinition) continue;
      surplus = false;
      slot.defects.add(slots.length === 1 ? 'definition-mismatch' : 'ambiguous');
    }
    if (surplus) matchUnexpected(context);
  }
}

function matchIdentity(context, observation) {
  const { selector, state } = observation;
  const group = context.lookup(selector);
  const definition = context.prompt ? selector.assertion : selector.metric;
  const name = context.prompt ? definition?.metric : definition.name;
  const property = group?.properties.get(name);
  if (state === 'ambiguous') {
    matchAmbiguous(context, name === undefined ? group?.slots : property?.slots);
    return;
  }
  if (!property) return matchUnexpected(context);
  if (!context.prompt && state === 'missing-verdict' && definition.threshold === null) {
    const possible = definition.strictMode ? property.strict : property.ordinary;
    if (possible.length === 1) return possible[0];
    if (possible.length > 1) {
      matchAmbiguous(context, possible);
      return;
    }
  } else {
    const slot = property.definitions.get(keyOf(definition));
    if (slot) {
      slot.matchedDefinition = true;
      return slot;
    }
  }
  if (state === 'invalid' && observation.codes?.includes('unsupported')) {
    if (property.slots.length === 1) return property.slots[0];
    return matchAmbiguous(context, property.slots);
  }
  context.changed.add(property);
}

function matchValidScore(score, rule) {
  if (!decimal(score)) return false;
  if (!rule) return true;
  if (rule.predicate === 'boolean') return compareDecimal(score, 0) === 0 || compareDecimal(score, 1) === 0;
  const [low, high] = rule.range;
  return compareDecimal(score, low) >= 0 && compareDecimal(score, high) <= 0;
}

function matchObservation(context, slot, observation) {
  const { id, rule, defects } = slot;
  if (++slot.count > 1) defects.add('duplicate');
  if (observation.state === 'invalid') {
    for (const code of observation.codes ?? ['invalid']) defects.add(code);
    if (!observation.evidence) return;
  }
  const { score, pass, state, providerError } = observation.evidence ?? observation;
  if (context.throws.has(id)) {
    slot.placeholder = (state === 'unscored' && !providerError)
      || (context.prompt && pass === false && decimal(score) && compareDecimal(score, 0) === 0);
    return;
  }
  if (context.blocked.has(id)) return;
  if (state === 'unscored') {
    if (rule) defects.add('unscored');
    return;
  }
  const valid = matchValidScore(score, rule);
  if (!valid) defects.add('invalid-score');
  if (state === 'missing-verdict') {
    if (rule) defects.add('missing-verdict');
    return;
  }
  if (typeof pass !== 'boolean') defects.add('invalid-verdict');
  if (!rule || !valid) return;
  const expected = rule.predicate === 'boolean' ? compareDecimal(score, 1) === 0 : meetsRawThreshold(score, rule.predicate);
  if (pass !== expected) defects.add('invalid-verdict');
  else if (!defects.size) slot.grade = { score, pass };
}

function matchUncertainty(context, uncertainCases) {
  const groups = new Set();
  for (const selector of uncertainCases) {
    const group = context.lookup(selector);
    if (group) groups.add(group);
  }
  for (const group of groups) {
    for (const slot of group.slots) slot.uncertain = true;
  }
}

function matchCoverage(context, slot, unknown) {
  const { id, rule, defects, count } = slot;
  if (!count && (unknown || slot.uncertain)) return;
  if (rule && !count && !defects.size) defects.add('missing');
  if (!context.throws.has(id)) return;
  if (count !== 1 || !slot.placeholder || defects.has('ambiguous')) defects.add('invalid');
  else if (rule && !context.blocked.has(id)) defects.add('unscored');
}

export function matchRun(side, manifest, policy, verifiedSide) {
  const prompt = manifest.profile === 'promptfoo@0.125.1';
  const { value, receipt, blocked } = verifiedSide;
  const { observations, issues, uncertainCases } = prompt ? promptfoo(value) : deepeval(value);
  const { slots, lookup } = matchInventory(manifest, policy, prompt);
  const context = {
    prompt, lookup, blocked, throws: new Set(receipt.errors), issues: new Set(issues),
    ambiguous: new Set(), changed: new Set(),
  };
  for (const observation of observations) {
    const slot = matchIdentity(context, observation);
    if (slot) matchObservation(context, slot, observation);
  }
  matchChangedDefinitions(context);
  for (const group of context.ambiguous) {
    for (const slot of group) slot.defects.add('ambiguous');
  }
  if (uncertainCases?.length) matchUncertainty(context, uncertainCases);
  const unknown = context.issues.has('unsupported') && !uncertainCases;
  const findings = [];
  const rows = new Map();
  for (const code of context.issues) findings.push({ side, slot: null, code });
  for (const slot of slots) {
    matchCoverage(context, slot, unknown);
    const { id, defects, grade } = slot;
    for (const code of defects) findings.push({ side, slot: id, code });
    if (grade && !defects.size) rows.set(id, grade);
  }
  return { findings, rows };
}
