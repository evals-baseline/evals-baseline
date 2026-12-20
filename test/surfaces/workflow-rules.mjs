import { isDeepStrictEqual } from 'node:util';

export const REQUIRED_STEPS = [
  'npm ci',
  'npm test',
  'node build/build.mjs --check',
  'node build/parity.mjs',
  'node build/guards.mjs',
];

const NODES = [22, 24, 26];
const STAGE_GATE = [
  'if: success()',
  "needs.verify.result == 'success'",
  ...NODES.map((node) => `needs.verify.outputs.node${node} == github.sha`),
].join(' && ');

const SHA = /^[0-9a-f]{40}$/;
const KEY_LIKE_NAME = /(?:KEY|TOKEN|SECRET|PASSWORD)/i;

const indentOf = (line) => line.length - line.trimStart().length;

function blockUnder(lines, headerIndex) {
  const header = indentOf(lines[headerIndex]);
  const block = [];
  for (let index = headerIndex + 1; index < lines.length; index += 1) {
    if (lines[index].trim() === '') continue;
    if (indentOf(lines[index]) <= header) break;
    block.push(lines[index]);
  }
  return block;
}

const blocksNamed = (lines, name) =>
  lines.flatMap((line, index) => (line.trim() === `${name}:` ? [blockUnder(lines, index).map((member) => member.trim())] : []));

function triggerProblems(lines) {
  const header = lines.findIndex((line) => line === 'on:');
  const triggers = header === -1 ? [] : blockUnder(lines, header).map((line) => line.trim().replace(/:.*$/, ''));
  return [
    triggers.includes('push') ? null : 'the workflow does not run on push',
    triggers.includes('pull_request') ? null : 'the workflow does not run on pull_request',
    triggers.includes('workflow_call') ? null : 'the workflow does not accept workflow_call',
    triggers.includes('pull_request_target') ? 'the workflow runs on pull_request_target' : null,
  ];
}

function additionalPermissions(lines) {
  const inline = lines.map((line) => line.trim()).filter((line) => /^permissions:\s*\S/.test(line));
  const blocks = blocksNamed(lines, 'permissions').flat().filter((member) => member !== 'contents: read');
  return [...inline, ...blocks];
}

function secretProblems(lines) {
  const reads = lines.filter((line) => /secrets[.[]/.test(line)).map((line) => `the workflow reads a secret: ${line.trim()}`);
  const named = blocksNamed(lines, 'env')
    .flat()
    .filter((member) => KEY_LIKE_NAME.test(member.replace(/:.*$/, '')))
    .map((member) => `the workflow sets a variable named like a key: ${member}`);
  const tokens = lines
    .map((line) => line.trim())
    .filter((line) => /^(?:github-)?token:/.test(line))
    .map((line) => `the workflow passes a token to an action: ${line}`);
  return [...reads, ...named, ...tokens];
}

function pinProblems(lines) {
  return lines
    .map((line) => /^\s*(?:- )?uses:\s*(\S+)\s*$/.exec(line))
    .filter((match) => match !== null)
    .filter(([, reference]) => !SHA.test(reference.split('@')[1] ?? ''))
    .map(([, reference]) => `uses is not pinned to a full commit SHA: ${reference}`);
}

function stepProblems(lines, steps) {
  const commands = lines.map((line) => /^\s*(?:- )?run:\s*(.+?)\s*$/.exec(line)).filter((match) => match !== null).map(([, command]) => command);
  const missing = REQUIRED_STEPS.filter((step) => !commands.includes(step)).map((step) => `no step runs ${step}`);
  if (missing.length > 0) return missing;
  const inOrder = commands.length === REQUIRED_STEPS.length && commands.every((command, index) => command === REQUIRED_STEPS[index]);
  if (!inOrder) return [`the steps run in the order ${commands.join(', ')}, not the order of the specification`];
  const guards = steps.find((step) => step.includes('run: node build/guards.mjs'));
  return guards?.includes('id: checked') ? [] : ['CI must finish static guards before reporting completion'];
}

function completionProblems(lines) {
  const problems = [];
  const verify = lines.indexOf('  verify:');
  const outputs = verify === -1 ? [] : blocksNamed(blockUnder(lines, verify), 'outputs');
  const cells = NODES.map((node) =>
    `node${node}: \${{ matrix.node == ${node} && steps.checked.outcome == 'success' && steps.checkout.outputs.commit || '' }}`);
  if (!isDeepStrictEqual(outputs, [cells])) problems.push('each CI cell must report its own checked commit');

  const call = lines.indexOf('  workflow_call:');
  const published = [
    '    outputs:',
    ...NODES.flatMap((node) => [`      node${node}:`, `        value: \${{ jobs.verify.outputs.node${node} }}`]),
  ];
  if (call !== -1 && !isDeepStrictEqual(blockUnder(lines, call), published)) {
    problems.push('CI must expose exactly the three verified commits');
  }
  return problems;
}

function matrixProblems(lines) {
  const problems = [];
  const [matrix = []] = blocksNamed(lines, 'matrix');
  if (matrix.length !== 1 || !/^node:\s*\[22,\s*24,\s*26\]$/.test(matrix[0])) {
    problems.push('CI must run all three Node versions: 22, 24 and 26');
  }
  if (!blocksNamed(lines, 'strategy').some((strategy) => strategy.includes('fail-fast: false'))) {
    problems.push('a failed CI cell can cancel its peers');
  }
  if (!lines.some((line) => line.trim() === 'node-version: ${{ matrix.node }}')) {
    problems.push('CI must use the Node version of each matrix cell');
  }
  if (lines.some((line) => /^\s*(?:- )?(?:if|continue-on-error):/.test(line))) {
    problems.push('CI checks must be unconditional and required');
  }
  return problems;
}

function stepBlocks(lines) {
  return lines.flatMap((line, index) => {
    if (!/^\s*-\s+(?:name|uses|run|id):/.test(line)) return [];
    return [[line.trim().slice(2), ...blockUnder(lines, index).map((member) => member.trim())]];
  });
}

function checkoutProblems(steps, job) {
  const checkouts = steps.filter((step) => step.some((line) => /^uses:\s*actions\/checkout(?:@|$)/.test(line)));
  const override = /^(?:['"]?(?:ref|repository)['"]?:|with:\s*\S)/i;
  if (checkouts.length === 1 && !checkouts[0].some((line) => override.test(line)) &&
      (job !== 'CI' || checkouts[0].includes('id: checkout'))) return [];
  return [`${job} must check out the triggering commit`];
}

function stageProblems(steps) {
  const commands = steps.flatMap((step) => step
    .filter((line) => /^(?:if ! )?npm stage publish\b/.test(line))
    .map((line) => ({ dryRun: line.split(/\s+/).includes('--dry-run'), condition: step.find((field) => field.startsWith('if:')) })));
  const real = commands.some(({ dryRun, condition }) => !dryRun && condition === "if: github.ref_type == 'tag'");
  const rehearsal = commands.some(({ dryRun, condition }) => dryRun && condition === "if: github.ref_type != 'tag'");
  return commands.length === 2 && real && rehearsal ? [] : ['stage must stage only tags and rehearse only non-tags'];
}

export function releaseProblems(text) {
  const lines = text.split(/\r?\n/);
  const header = lines.indexOf('jobs:');
  const jobs = header === -1 ? [] : blockUnder(lines, header);
  const problems = [];
  for (const [name, dependency] of [['candidate'], ['verify', 'candidate'], ['stage', 'verify']]) {
    const index = jobs.findIndex((line) => line.trim() === `${name}:`);
    if (index === -1) {
      problems.push(`release is missing ${name}`);
      continue;
    }
    const job = blockUnder(jobs, index);
    const fields = job.filter((line) => indentOf(line) === indentOf(job[0])).map((line) => line.trim());
    if (dependency && !fields.includes(`needs: ${dependency}`)) problems.push(`${name} must need ${dependency}`);
    const conditions = fields.filter((line) => line.startsWith('if:'));
    if (!isDeepStrictEqual(conditions, name === 'stage' ? [STAGE_GATE] : [])) {
      problems.push(`${name} must require successful dependencies`);
    }
    if (job.some((line) => line.trim().startsWith('continue-on-error:'))) problems.push(`${name} must not ignore failures`);
    if (name === 'verify') {
      if (!fields.includes('uses: ./.github/workflows/ci.yml')) problems.push('verify must call CI at the release commit');
      if (fields.some((line) => line.startsWith('secrets:'))) problems.push('verify must not pass secrets');
      continue;
    }
    const steps = stepBlocks(job);
    problems.push(...checkoutProblems(steps, name));
    if (name === 'stage') {
      if (additionalPermissions(lines).length !== 1 || !additionalPermissions(job).includes('id-token: write')) {
        problems.push('only stage must have id-token: write');
      }
      problems.push(...stageProblems(steps));
    }
  }
  return problems;
}

export function workflowProblems(text) {
  const lines = text.split(/\r?\n/);
  const steps = stepBlocks(lines);
  return [
    ...triggerProblems(lines).filter((problem) => problem !== null),
    ...matrixProblems(lines),
    ...completionProblems(lines),
    ...checkoutProblems(steps, 'CI'),
    ...additionalPermissions(lines).map((grant) => `permissions grant more than contents: read: ${grant}`),
    ...secretProblems(lines),
    ...pinProblems(lines),
    ...stepProblems(lines, steps),
  ];
}
