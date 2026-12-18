import { isDeepStrictEqual } from 'node:util';
import { countsOf } from '../../build/lib/vectors.mjs';
import { CONTROL_LIMIT, decode } from '../../src/json.mjs';
import { ids } from '../support/v2.mjs';
import { BASELINE_PAGE, README, WHY_PAGE } from './doc-constants.mjs';
import { tableRows } from './doc-tables.mjs';
import { fencesOf } from './transcript-steps.mjs';

const profiles = { promptfoo: 'Promptfoo 0.125.1', deepeval: 'DeepEval 4.3.3' };
const kenya = ids['KE.cap'];
const cases = [
  ['good', 'PASS', 0, null, []],
  ['worse', 'REGRESSION', 1, kenya, ['excess-loss', 'hard-breach', 'new-failure']],
  ['absent', 'INCOMPLETE', 3, null, ['missing']],
  ['extra', 'INVALID', 2, null, ['unexpected']],
];

export function corpusProblems(guide, vectors) {
  const { runs, readerCases, byReader } = countsOf(vectors);
  const executions = runs.package + runs.copy + runs.action;
  const problems = [];
  const numericClaim = (pattern, ...values) => {
    const claims = [...guide.matchAll(pattern)].map(match => match.slice(1).map(Number));
    return isDeepStrictEqual(claims, [values]);
  };
  if (!numericClaim(/matched all (\d+) vectors across (\d+) executions:\s+(\d+) package,\s+(\d+) standalone and (\d+) Action/g,
    vectors.length, executions, runs.package, runs.copy, runs.action)) problems.push('executions');
  if (!numericClaim(/(\d+) distinct reader cases:\s+(\d+) Promptfoo and (\d+) DeepEval/g,
    readerCases, byReader.promptfoo, byReader.deepeval)) problems.push('reader cases');
  const total = cases.length;
  if (!numericClaim(/Both readers matched\s+\**(\d+)\/(\d+) statuses and (\d+)\/(\d+) exact results/g, total, total, total, total)) {
    problems.push('subset matches');
  }
  return problems;
}

function expectedCase([name, status, exit, slot, codes]) {
  const location = slot === kenya ? 'Kenya capital' : 'No slot';
  const findings = codes.length ? `${location}: ${codes.map(code => `\`${code}\``).join(', ')}` : 'None';
  return [`\`${name}\``, `${status} (${exit})`, findings];
}

export function replayProblems(documents, vectors) {
  const problems = [];
  const counts = tableRows(documents[README], /^\| Reader \| Status \| Exact \|$/);
  const diagnoses = tableRows(documents[WHY_PAGE], /^\| Case \| Expected result \| Expected candidate findings \|$/);
  const total = String(cases.length);
  const all = `${total}/${total}`;
  if (!isDeepStrictEqual(counts, Object.values(profiles).map(profile => [profile, all, all]))) problems.push('reader comparison');
  if (!isDeepStrictEqual(diagnoses, cases.map(expectedCase))) problems.push('case diagnoses');
  for (const reader of Object.keys(profiles)) {
    for (const [scenario, status, exit, slot, codes] of cases) {
      const findings = codes.map(code => ({ side: 'candidate', slot, code }));
      const expected = { schema: 'result/2.0', status, exit, findings, gains: [], outstanding: [] };
      for (const format of ['human', 'json']) {
        const id = `${reader}-${scenario}-${format}`;
        const matches = vectors.filter(row => row.id === id);
        const [row] = matches;
        const argv = ['check', `run-${scenario}.json`, '--treatment', scenario === 'absent' ? 'worse' : scenario];
        if (format === 'json') argv.push('--json');
        const stdout = format === 'json' ? `${JSON.stringify(expected)}\n`
          : [`${status} (${exit})`, ...codes.map(code => `candidate ${slot ?? '-'} ${code}`), ''].join('\n');
        if (matches.length !== 1 || row.reader !== reader || row.scenario !== scenario || row.code !== exit ||
            row.dir !== `fixtures/${reader}` || !isDeepStrictEqual(row.argv, argv) || row.stdout !== stdout || row.stderr !== '' ||
            !isDeepStrictEqual(row.result, expected)) problems.push(id);
      }
    }
  }
  return problems;
}

function extract(report, reader) {
  if (reader === 'promptfoo') {
    return report.results.results.map(row => ({
      country: row.testCase.vars.country,
      answer: row.response.output,
      grades: row.gradingResult.componentResults.map(({ assertion, score, pass }) => ({
        accuracy: assertion.metric === 'accuracy', capital: assertion.type === 'contains', weight: assertion.weight ?? 1, score, pass,
      })),
    }));
  }
  return report.testCases.map(row => ({
    country: row.input,
    answer: row.actualOutput,
    grades: row.metricsData.map(({ name, score, success }) => ({
      accuracy: name === 'Accuracy', capital: name === 'Accuracy', weight: 1, score, pass: success,
    })),
  }));
}

function capitalMatches(readme, rows, side) {
  const table = tableRows(readme, /^\| Capital check \| Saved reference \| New candidate \|$/);
  const reference = side === 'reference';
  const labels = reference ? ['failed', 'passed'] : ['**fixed**', '**new failure**'];
  return table?.length === 2 && ['Kenya', 'Peru'].every((country, index) => {
    const row = rows.find(item => item.country === country);
    const grade = row?.grades.find(item => item.capital);
    return grade?.pass === (reference ? index === 1 : index === 0) && table[index][0] === country &&
      table[index][reference ? 1 : 2] === `${row.answer} · ${labels[index]}`;
  });
}

export function averageProblems(documents, reader, side, report) {
  const rows = extract(report, reader);
  const weighted = reader === 'promptfoo';
  const grades = rows.flatMap(row => row.grades);
  const accuracy = grades.filter(grade => grade.accuracy);
  const scored = accuracy.reduce((sum, { score, weight }) => sum + score * weight, 0);
  const weight = accuracy.reduce((sum, grade) => sum + grade.weight, 0);
  const capital = accuracy.filter(grade => grade.capital);
  const initials = accuracy.filter(grade => !grade.capital);
  const issues = [];
  if (capital.length !== 4 || capital.some(grade => grade.weight !== 1) || initials.length !== (weighted ? 4 : 0) ||
      initials.some(grade => grade.weight !== 3 || !grade.pass) || grades.length !== (weighted ? 12 : 8) ||
      scored !== (weighted ? 15 : 3) || weight !== (weighted ? 16 : 4)) issues.push('accuracy calculation');
  const readme = documents[README];
  const explanation = documents[WHY_PAGE];
  if (!capitalMatches(readme, rows, side)) issues.push('capital exchange');
  const part = `${scored}/${weight}`;
  const percent = `${100 * scored / weight}%`;
  const arithmetic = weighted ? [`3 + 4 × 3 = ${scored}`, `4 + 4 × 3 = ${weight}`, `**${percent}**`] : [`**${part} = ${percent}**`];
  const threshold = scored / weight >= 0.75 ? 'Yes' : 'No';
  const title = weighted ? "Promptfoo's weighted accuracy" : "DeepEval's accuracy";
  if (!readme.includes(`${title} stays **${part}**`) || !explanation.includes(`**${grades.length} checks**`) ||
      !explanation.includes(`| Is the accuracy average at least 75%? | ${threshold} | ${threshold} |`) ||
      !arithmetic.every(text => explanation.includes(text))) issues.push('published arithmetic');
  return issues;
}

export function numericRule(documents) {
  const examples = [...fencesOf(documents[BASELINE_PAGE])].filter(block => block.language === 'json');
  if (examples.length !== 1) throw new Error('expected one worked JSON rule');
  const text = examples[0].lines.join('\n');
  decode(Buffer.from(text), CONTROL_LIMIT);
  return JSON.parse(text);
}

export function workedScores(documents) {
  const rows = tableRows(documents[WHY_PAGE], /^\| Reference → candidate \| Check \| Why \|$/);
  return rows.map(([scores, status]) => [...scores.split(' → '), status]);
}
