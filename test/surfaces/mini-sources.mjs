export const MINI_VERSION_LINE = '2.0.0';

export const miniSources = () => ({
  decimal: 'export class Decimal {}\n',
  json: "import { Decimal } from './decimal.mjs';\nexport const decode = () => new Decimal();\n",
  digest: "import { createHash } from 'node:crypto';\nexport const digestOf = (text) => createHash('sha256').update(text).digest('hex');\n",
  files: "import { readFileSync } from 'node:fs';\nexport const readBytes = readFileSync;\n",
  controls: 'export const validatePlan = Array.isArray;\n',
  verify: "import { validatePlan } from './controls.mjs';\nexport const verify = validatePlan;\n",
  record: 'export const record = JSON.stringify;\n',
  'promptfoo-totals': 'export const promptfooTotals = (values) => values.length;\n',
  promptfoo: "import { promptfooTotals } from './promptfoo-totals.mjs';\nexport const promptfoo = promptfooTotals;\n",
  deepeval: 'export const deepeval = (values) => values.length;\n',
  match: 'export const matchRun = (left, right) => left === right;\n',
  result: 'export const makeResult = (pass) => ({ pass });\nexport const validateResult = (value) => typeof value.pass === "boolean";\n',
  compare: "import { makeResult } from './result.mjs';\nexport const compare = makeResult;\n",
  render: 'export const render = String;\n',
  command: [
    "import { render } from './render.mjs';",
    'export const check = (file) => Boolean(file);',
    'export function command(argv) {',
    `  const value = argv[0] === '--version' ? '${MINI_VERSION_LINE}' : check(argv[1]);`,
    "  return { stdout: render(value) + '\\n', stderr: '', exit: 0 };",
    '}',
    '',
  ].join('\n'),
  cli: "#!/usr/bin/env node\nimport { command } from './command.mjs';\nprocess.stdout.write(command(process.argv.slice(2)).stdout);\n",
});
