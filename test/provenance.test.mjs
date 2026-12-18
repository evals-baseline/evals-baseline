import assert from 'node:assert/strict';
import { test } from 'node:test';
import { command } from '../src/command.mjs';
import { filesFor } from './support/fixtures.mjs';
import { payloads } from './support/payloads.mjs';
import { expectCheck, inWorkspace } from './support/specimen-run.mjs';
import { ids, sample, seal } from './support/v2.mjs';

const argv = ['check', 'candidate.json', '--treatment'];
const kenya = ids['KE.cap'];
const problem = (code, slot = null, side = 'candidate') => ({ side, slot, code });
const decision = (status, exit, ...findings) => ({ schema: 'result/2.0', status, exit, findings, gains: [], outstanding: [] });
const invalid = (...findings) => decision('INVALID', 2, ...findings);
const control = invalid(problem('invalid', null, 'control'));

function check(data, expected) {
  inWorkspace(filesFor(seal(data)), () => expectCheck(command, [...argv, data.trust.candidates[0].treatment], expected));
}

for (const reader of ['promptfoo', 'deepeval']) {
  for (const { name, text } of payloads) {
    test(`${reader}: ${name} cannot leak through outputs, explanations, trusted descriptions or treatments`, () => {
      const data = sample(reader);
      data.trust.candidates[0].treatment = text;
      data.manifest.suite = text;
      if (reader === 'promptfoo') {
        const row = data.candidate.results.results.find(row => row.testCase.vars.country === 'Kenya');
        row.error = text;
        row.response.output = text;
        row.gradingResult.componentResults[0].reason = text;
      } else {
        const row = data.candidate.testCases.find(row => row.input === 'Kenya');
        row.actualOutput = text;
        row.metricsData.find(item => item.name === 'Accuracy').reason = text;
      }
      check(data, decision('REGRESSION', 1,
        problem('excess-loss', kenya), problem('hard-breach', kenya), problem('new-failure', kenya)));
    });

    test(`${reader}: ${name} in an unregistered metric never becomes a reported id`, () => {
      const data = sample(reader, 'extra');
      const metric = reader === 'promptfoo' ? 'extra' : 'Exact Match';
      const source = JSON.stringify(data.candidate);
      const changed = source.replaceAll(JSON.stringify(metric), () => JSON.stringify(text));
      assert.notEqual(changed, source);
      data.candidate = JSON.parse(changed);
      check(data, invalid(problem('unexpected')));
    });

    test(`${reader}: ${name} in a score, provider or case key cannot supply a grade`, () => {
      const data = sample(reader, 'good-again');
      const row = reader === 'promptfoo'
        ? data.candidate.results.results.find(row => row.testCase.vars.country === 'Kenya')
        : data.candidate.testCases.find(row => row.input === 'Kenya');
      const grade = reader === 'promptfoo'
        ? row.gradingResult.componentResults.find(part => part.assertion.metric === 'accuracy')
        : row.metricsData.find(metric => metric.name === 'Accuracy');
      grade.score = text;
      check(data, invalid(problem('invalid-score', kenya)));
      grade.score = 1;
      if (reader === 'promptfoo') row.provider.label = text;
      else row.input = text;
      check(data, invalid(problem('unexpected'), problem('missing', kenya), problem('missing', ids['KE.fmt'])));
    });

    test(`${reader}: ${name} in a malformed control or duplicate decoded key is not a diagnostic`, () => {
      const data = sample(reader, 'good-again');
      data.policy.rules[0][text] = 1;
      check(data, control);
      const files = filesFor(sample(reader, 'good-again'));
      const key = JSON.stringify(text);
      files['candidate.json'] = `{${key}:1,${key}:2}`;
      inWorkspace(files, () => expectCheck(command, [...argv, 'good-again'], invalid(problem('invalid'))));
    });
  }
}

for (const { name, text } of payloads) {
  test(`${name} cannot supply command syntax or escape through filesystem errors`, () => {
    const files = filesFor(sample('promptfoo', 'good-again'));
    inWorkspace(files, () => {
      expectCheck(command, ['check', text, '--treatment', 'good-again'], decision('INCOMPLETE', 3, problem('missing')));
      assert.deepEqual(command([...argv, 'good-again', `--${text}`, '--json']), {
        stdout: `${JSON.stringify(control)}\n`, stderr: '', exit: 2,
      });
      assert.deepEqual(command(['record', text, '--treatment', 'reference']), {
        stdout: '', stderr: 'evals-baseline: cannot create proposal\n', exit: 2,
      });
    });
  });
}
