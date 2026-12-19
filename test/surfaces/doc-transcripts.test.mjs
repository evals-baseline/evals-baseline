import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { ids } from '../support/v2.mjs';
import { BASELINE_PAGE, README, SITUATIONS_PAGE } from './doc-constants.mjs';
import { planted, real, withoutDocument } from './doc-fixtures.mjs';
import { registered, replay } from './transcript-specimens.mjs';
import { fencesOf, PROMPT, shellLines, stepsOf } from './transcript-steps.mjs';

const { documents } = real;
const missing = 'registered but not shown';
const extra = 'shown but not registered';
const duplicate = 'shown more than once';
const both = [missing, extra].sort();
const keyOf = ({ document, folder, command, output, follows }) => [document, follows ? '' : folder, command, ...output].join('\n');
const count = (rows, key) => rows.filter(row => keyOf(row) === key).length;

function problemsOf(pages, specimens = registered) {
  const problems = [];
  const shown = [];
  for (const [document, text] of Object.entries(pages)) {
    for (const step of stepsOf(text)) {
      const at = `${document} line ${step.at}`;
      if (!step.command) problems.push(`output without command: ${at}`);
      else if (!step.tool) problems.push(`output of another command: ${at}`);
      else {
        const key = keyOf({ ...step, document });
        if (!count(specimens, key)) problems.push(`${extra}: ${at}\n${key}`);
        shown.push({ ...step, document });
      }
    }
  }
  for (const specimen of specimens) {
    const key = keyOf(specimen);
    if (count(specimens, key) > 1) problems.push(`registered more than once: ${key}`);
    const times = count(shown, key);
    if (times !== 1) problems.push(`${times === 0 ? missing : duplicate}: ${key}`);
  }
  return problems;
}

const kindsOf = (pages, specimens) => problemsOf(pages, specimens).map(problem => problem.split(': ')[0]).sort();
const fenced = lines => `\`\`\`text\n${lines.join('\n')}\n\`\`\``;
const block = ({ folder, command, output }) => [`${PROMPT}cd ${folder}`, `${PROMPT}${command}`, ...output];
const append = (lines, page = README) => ({ ...documents, [page]: `${documents[page] ?? ''}\n${fenced(lines)}\n` });
const change = (document, from, to) => planted(document, from, to).documents;
const [exchange, known] = registered.filter(row => row.document === README);
const missingFormat = registered.find(row => row.command.includes('run-nometric'));
const proposal = registered.find(row => row.document === BASELINE_PAGE);
const runBlock = [...fencesOf(documents[README])].find(block => block.language === 'sh');
const firstCommand = runBlock.lines.join('\n');
const firstReport = fenced(exchange.output);

test('the README starts with a copyable shell command pair, followed by its report', () => {
  assert.deepEqual(shellLines(runBlock.lines), [`cd ${exchange.folder}`, exchange.command]);
  const [step] = stepsOf(documents[README]);
  assert.deepEqual(step.output, exchange.output);
});

function continuesQuiz(text) {
  const blocks = [...fencesOf(text)];
  const [start, report, followup, result] = blocks;
  return blocks.filter(block => block.language === 'text').length === 2 &&
    start.language === 'sh' && start.closed && report.language === 'text' && report.closed &&
    isDeepStrictEqual(shellLines(start.lines), [`cd ${exchange.folder}`, exchange.command]) &&
    followup?.language === 'sh' && followup.closed && result?.language === 'text' && result.closed &&
    isDeepStrictEqual(followup.lines, [known.command]);
}

test('the README checks the known failure next in the same terminal', () => {
  assert.equal(known.follows, exchange);
  assert.equal(known.folder, exchange.folder);
  assert.ok(continuesQuiz(documents[README]));
});

test('the second check cannot inherit a different fixture directory', () => {
  const changed = change(README, firstCommand, firstCommand.replace('promptfoo', 'deepeval'));
  assert.equal(continuesQuiz(changed[README]), false);
});

test('an intervening shell block breaks the same-directory walkthrough', () => {
  const interrupted = change(README, firstReport, `${firstReport}\n\n\`\`\`sh\ncd ..\n\`\`\``);
  assert.equal(continuesQuiz(interrupted[README]), false);
});

for (const [fault, replacement] of [
  ['repeated directory change', `cd ${exchange.folder}\n${known.command}`],
  ['wrong report', known.command.replace('reference.json', 'candidate.json')],
  ['wrong treatment', known.command.replace('--treatment reference', '--treatment swap')],
]) {
  test(`the known failure replay rejects a ${fault}`, () => {
    assert.deepEqual(kindsOf(change(README, known.command, replacement)), both);
  });
}

test('the known failure cannot appear as a clean pass', () => {
  assert.deepEqual(kindsOf(change(README, fenced(known.output), fenced(['PASS (0)']))), both);
});

test('the known failure cannot identify Peru as outstanding', () => {
  const report = fenced(known.output);
  assert.deepEqual(kindsOf(change(README, report, report.replace(ids['KE.cap'], ids['PE.cap']))), both);
});

test('a separately fenced report cannot be attached to the wrong program', () => {
  const altered = change(README, firstCommand, `cd ${exchange.folder}\nnpm run build`);
  assert.deepEqual(kindsOf(altered), [missing, 'output of another command'].sort());
});

test('a different transcript between the command and report breaks the pair', () => {
  const altered = change(README, firstReport, `${fenced(['$ node --version'])}\n${firstReport}`);
  assert.ok(kindsOf(altered).includes(missing));
  assert.ok(kindsOf(altered).includes('output without command'));
});

test('every published transcript matches exactly one registered directory, command and report, and vice versa', () => {
  assert.deepEqual(problemsOf(documents), []);
});

const replayName = row => `${row.document} in ${row.folder}: ${row.command} produces the documented bytes, exit and files`;

for (const specimen of registered) {
  if (specimen === known) continue;
  test(replayName(specimen), t => {
    const cwd = replay(t, specimen);
    if (specimen === exchange) return t.test(replayName(known), child => replay(child, known, cwd));
  });
}

test('two registrations cannot claim the same example', () => {
  assert.deepEqual(kindsOf(documents, [...registered, proposal]), ['registered more than once', 'registered more than once']);
});

for (const specimen of [exchange, missingFormat]) {
  const { document } = specimen;
  const original = specimen === exchange ? firstReport : fenced(block(specimen));

  test(`${document}: splicing even one line from another result fails`, () => {
    const other = specimen === exchange ? missingFormat : exchange;
    assert.deepEqual(kindsOf(append([...block(specimen), other.output[1]], document)), [extra]);
  });

  test(`${document}: one wrong digit in a slot id fails both ways`, () => {
    const changed = original.replace(specimen === exchange ? ids['PE.cap'] : ids['KE.fmt'], ids['KE.cap']);
    assert.notEqual(changed, original);
    assert.deepEqual(kindsOf(change(document, original, changed)), both);
  });

  test(`${document}: a repeated report is not another specimen`, () => {
    assert.deepEqual(kindsOf(append(block(specimen), document)), [duplicate]);
  });
}

for (const [fault, changed] of [
  ['wrong reader', firstCommand.replace('promptfoo', 'deepeval')],
  ['missing working directory', `node ../../../src/cli.mjs check candidate.json --treatment swap`],
  ['script at the wrong depth', firstCommand.replace('../../../', '../../')],
  ['wrong treatment', firstCommand.replace('swap', 'other')],
  ['broken continuation', `cd ${exchange.folder}\nnode ../../../src/cli.mjs \\ \n  check candidate.json --treatment swap`],
  ['extra command', `${firstCommand}\ntrue`],
]) {
  test(`a ${fault} makes the checkout walkthrough unreproducible`, () => {
    assert.deepEqual(kindsOf(change(README, firstCommand, changed)), both);
  });
}

test('a blank line at the end of the separately printed output changes the report', () => {
  assert.deepEqual(kindsOf(change(README, firstReport, fenced([...exchange.output, '']))), both);
});

test('the published checkout command without its report cannot count as a walkthrough', () => {
  assert.deepEqual(kindsOf(change(README, firstReport, '')), both);
});

test('a removed example, including the record write, must be unregistered', () => {
  for (const specimen of [missingFormat, proposal]) {
    assert.deepEqual(kindsOf(change(specimen.document, fenced(block(specimen)), '')), [missing]);
  }
});

test('a page deletion cannot make the transcript checks pass', () => {
  const count = registered.filter(row => row.document === SITUATIONS_PAGE).length;
  assert.ok(count > 0);
  assert.deepEqual(kindsOf(withoutDocument(SITUATIONS_PAGE).documents), Array(count).fill(missing));
});

test('the same example in two documents needs two registrations', () => {
  assert.deepEqual(kindsOf(append(block(missingFormat))), [extra]);
});

test('moving a report between documents breaks both sides of its registration', () => {
  const text = fenced(block(missingFormat));
  const moved = change(SITUATIONS_PAGE, text, '');
  moved[README] += `\n${text}\n`;
  assert.deepEqual(kindsOf(moved), both);
});

for (const page of ['CONTRIBUTING.md', 'SECURITY.md', 'docs/new.md']) {
  test(`a new transcript in ${page} needs registration even with a valid command and status`, () => {
    assert.deepEqual(kindsOf(append(['$ npx evals-baseline check x.json --treatment good', 'PASS (0)'], page)), [extra]);
  });
}

test('an undocumented check without output cannot silently bypass registration', () => {
  assert.deepEqual(kindsOf(append(['$ node dist/evals-baseline.mjs check x.json --treatment good'])), [extra]);
});

test('an install command cannot take credit for check output', () => {
  assert.deepEqual(kindsOf(append(['$ npm install --save-dev evals-baseline', 'PASS (0)'])), ['output of another command']);
});

for (const line of [missingFormat.output[1], exchange.output.at(-1), 'outstanding ' + ids['KE.cap'], 'PROPOSED', 'PASS (0)', '{"schema":"result/2.0"}']) {
  test(`orphaned output needs a command: ${line}`, () => {
    assert.deepEqual(kindsOf(append([line])), ['output without command']);
  });
}

test('workflow steps and acquisition commands with no output are not tool transcripts', () => {
  assert.deepEqual(problemsOf(append(['- run: node build/parity.mjs', '  if: always()'])), []);
  assert.deepEqual(problemsOf(append(['$ npm install --save-dev evals-baseline'])), []);
});
