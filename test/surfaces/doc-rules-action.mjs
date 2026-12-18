import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { ActionMetadataRefusal, validateActionYml } from '../../build/lib/action-yml.mjs';
import { COMMITTED_DIRECTORY, COPY_FILE, MANIFEST_FILE } from '../../build/lib/layout.mjs';
import { ACTION_PAGE } from './doc-constants.mjs';
import { validPin } from './doc-pins.mjs';
import { tableRows } from './doc-tables.mjs';
import { fencesOf, shellLines } from './transcript-steps.mjs';

const ci = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');
const checkout = /^ +[-] uses: actions\/checkout@([0-9a-f]{40})$/m.exec(ci)?.[1];
const copy = `${COMMITTED_DIRECTORY}/${COPY_FILE}`;
const inventory = `${COMMITTED_DIRECTORY}/${MANIFEST_FILE}`;
const repo = 'evals-baseline/evals-baseline';

function trustedWorkflow(blocks) {
  const workflows = blocks.filter(block => /^(yaml|yml)$/i.test(block.language));
  if (!checkout || workflows.length !== 1 || !workflows[0].closed) return false;
  const { lines } = workflows[0];
  const pin = lines.find(line => line.includes(`${repo}@`))?.split('@')[1];
  if (!validPin(pin)) return false;
  const start = lines.indexOf("          node <<'NODE'");
  const end = lines.indexOf('          NODE');
  if (start < 0 || end <= start + 1) return false;
  const body = lines.slice(start + 1, end);
  if (body.some(line => !line.startsWith('          ') || line.includes('${{'))) return false;
  return isDeepStrictEqual([...lines.slice(0, start + 1), ...lines.slice(end)], [
    'name: Check collected assertions',
    'on: workflow_dispatch',
    'permissions:',
    '  contents: read',
    'jobs:',
    '  compare:',
    '    runs-on: ubuntu-latest',
    '    outputs:',
    '      verified: ${{ steps.verify.outputs.verified }}',
    '    steps:',
    '      - name: Require the protected snapshot',
    '        run: test "$GITHUB_REF" = refs/heads/main',
    `      - uses: actions/checkout@${checkout}`,
    '        with:',
    '          ref: ${{ github.sha }}',
    '          persist-credentials: false',
    '      - id: compare',
    `        uses: ${repo}@${pin}`,
    '        with:',
    '          candidate: candidate.json',
    '          treatment: prompt-b',
    '      - id: verify',
    '        if: ${{ !cancelled() }}',
    '        env:',
    '          OUTCOME: ${{ steps.compare.outcome }}',
    '          CONCLUSION: ${{ steps.compare.conclusion }}',
    '          STATUS: ${{ steps.compare.outputs.status }}',
    '          CODE: ${{ steps.compare.outputs.exit-code }}',
    '          RESULT: >-',
    "            ${{ steps.compare.outcome == 'success' && steps.compare.conclusion == 'success' &&",
    "            steps.compare.outputs.status == 'PASS' && steps.compare.outputs.exit-code == '0' &&",
    "            steps.compare.outputs.result || '' }}",
    '        run: |',
    "          node <<'NODE'",
    '          NODE',
    '  after-check:',
    '    needs: compare',
    "    if: needs.compare.result == 'success' && needs.compare.outputs.verified == '1'",
    '    runs-on: ubuntu-latest',
    '    permissions: {}',
    '    steps:',
    "      - run: echo 'Comparison verified.'",
  ]);
}

function documentsInputs(text, inputs) {
  const rows = tableRows(text, /^\| Input \| Default \| Meaning \|$/);
  return isDeepStrictEqual(rows?.map(([name]) => name), Object.keys(inputs).map(name => `\`${name}\``)) &&
    rows.every(row => row.length === 3 && row[1] === 'none, required' && row[2]);
}

function documentsOutputs(text, outputs) {
  const rows = tableRows(text, /^\| Output \| Meaning \|$/);
  return isDeepStrictEqual(rows?.map(([name]) => name), Object.keys(outputs).map(name => `\`${name}\``)) &&
    rows.every(row => row.length === 2 && row[1]) &&
    rows[0][1].includes('`PASS`, `REGRESSION`, `INVALID` or `INCOMPLETE`') &&
    rows[1][1].includes('`0`, `1`, `2` or `3`') && rows[2][1].includes('`result/2.0`');
}

function downloads(text) {
  const matches = [...text.matchAll(/`https:\/\/raw\.githubusercontent\.com\/evals-baseline\/evals-baseline\/([^/\n]+)\/([^`\n]+)`/g)];
  return matches.every(([, pin]) => validPin(pin)) && isDeepStrictEqual(matches.map(match => match[2]), [copy, inventory]);
}

export function actionProblems(text, actionYml) {
  let action;
  try {
    action = validateActionYml(actionYml);
  } catch (error) {
    if (!(error instanceof ActionMetadataRefusal)) throw error;
    return [error.message];
  }
  const blocks = [...fencesOf(text)];
  const prose = text.replace(/\s+/g, ' ');
  const has = (...clauses) => clauses.every(clause => prose.includes(clause));
  const errors = [];
  const check = (rule, satisfied) => {
    if (!satisfied) errors.push(`${ACTION_PAGE}: ${rule}`);
  };
  check('input table', documentsInputs(text, action.inputs));
  check('output table', documentsOutputs(text, action.outputs));
  check('trusted workflow', trustedWorkflow(blocks));
  check('runner runtime', has(`uses \`${action.runs.using}\`; a self-hosted runner needs version 2.327.1 or later`));
  check('evaluation failures', has('Promptfoo normally exits 100 on failed tests.',
    '`PROMPTFOO_FAILED_TEST_EXIT_CODE` to `0` **only for the Promptfoo evaluation**', 'do not hide process errors.'));
  check('Action output limits', has('**Only `PASS` succeeds.**', 'at most ten error annotations',
    'a notice when it omits more', 'writes outputs through the runner\'s `GITHUB_OUTPUT` channel.'));
  check('download URLs', downloads(text));
  check('download verification', has(`\`shasum -a 256 ${copy}\``, `generated["${copy}"]`,
    `**independently reviewed** \`${inventory}\``, `\`shasum -a 256 ${COPY_FILE}\``, 'Stop on a mismatch.'));
  check('standalone invocation', blocks.some(block => block.language === 'sh' && block.closed &&
    shellLines(block.lines).join('\n') === `node ${COPY_FILE} check candidate.json --treatment prompt-b --json`));
  return errors;
}
