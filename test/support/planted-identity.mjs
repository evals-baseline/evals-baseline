import { ids } from './v2.mjs';

function slot(data, key) {
  return data.manifest.required.find(item => item.id === ids[key]);
}

export function duplicateId(data) {
  slot(data, 'JP.fmt').id = ids['FR.fmt'];
}

export function duplicateSelector(data) {
  const { selector } = slot(data, 'FR.fmt');
  slot(data, 'JP.fmt').selector = Object.fromEntries(Object.entries(selector).reverse());
}

export function duplicateTuple(data) {
  slot(data, 'JP.fmt').caseId = 'FR';
}

export function delimitedTuple(data) {
  Object.assign(slot(data, 'FR.fmt'), { caseId: 'left::middle', caseRevision: 'right' });
  Object.assign(slot(data, 'JP.fmt'), { caseId: 'left', caseRevision: 'middle::right' });
}

export function structuralIdentity(data, change) {
  const deep = Boolean(data.candidate.testCases);
  for (const key of ['KE.cap', 'KE.fmt']) {
    const { selector } = slot(data, key);
    if (deep) selector.expectedOutput = null;
    else selector.vars = { country: 'Kenya', nested: { measurement: 1, tag: ['a', 'b'] } };
  }
  for (const run of [data.reference, data.candidate]) {
    const candidate = run === data.candidate;
    if (deep) {
      const row = run.testCases.find(row => row.input === 'Kenya');
      if (candidate) row.expectedOutput = change ? '' : null;
      else delete row.expectedOutput;
    } else {
      const row = run.results.results.find(row => row.testCase.vars.country === 'Kenya');
      const measurement = candidate ? JSON.rawJSON(change ? '1.00000000000000001' : '1.00e0') : 1;
      const nested = { tag: ['a', 'b'], measurement };
      row.vars = row.testCase.vars = run.config.tests[row.testIdx].vars = { nested, country: 'Kenya' };
    }
  }
}

export function driftRevision({ trust }) {
  for (const proof of trust.candidates[0].scorers) {
    if (proof.id === ids['KE.cap'] || proof.id === ids['KE.fmt']) proof.caseRevision = '2';
  }
}

export function proofFor(data, key = 'KE.cap') {
  return data.trust.candidates[0].scorers.find(proof => proof.id === ids[key]);
}
