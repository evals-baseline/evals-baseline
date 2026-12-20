import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { REQUIRED_STEPS, releaseProblems, workflowProblems } from './workflow-rules.mjs';
import { ROOT } from './support.mjs';

const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
const release = readFileSync(join(ROOT, '.github', 'workflows', 'release.yml'), 'utf8');

function planted(from, to, source = workflow) {
  const count = source.split(from).length - 1;
  assert.equal(count, 1, `${JSON.stringify(from)} occurs ${count} times, so the specimen would plant nothing or too much`);
  assert.notEqual(from, to);
  return source.replace(from, to);
}

const withoutLine = (line) => planted(`${line}\n`, '');

test('the CI workflow of this repository has no problem', () => {
  assert.deepEqual(workflowProblems(workflow), []);
});

test('the CI workflow runs the install, the tests, the rebuild check, the parity run and the static guards, in that order', () => {
  assert.deepEqual(REQUIRED_STEPS, ['npm ci', 'npm test', 'node build/build.mjs --check', 'node build/parity.mjs', 'node build/guards.mjs']);
});

for (const step of REQUIRED_STEPS) {
  test(`goes red on a workflow with the step "${step}" removed, and names it`, () => {
    const lines = workflow.split('\n');
    const at = lines.findIndex((line) => line.trim() === `run: ${step}`);
    assert.notEqual(at, -1, `${step} is not a run step of ci.yml`);
    const start = lines.findLastIndex((line, index) => index < at && line.startsWith('      - name:'));
    assert.notEqual(start, -1);
    const without = [...lines.slice(0, start), ...lines.slice(at + 1)].join('\n');
    assert.deepEqual(workflowProblems(without), [`no step runs ${step}`]);
  });
}

test('goes red on a workflow whose parity step comes after the static guards', () => {
  const parity = '        run: node build/parity.mjs';
  const guards = '        run: node build/guards.mjs';
  const swapped = workflow.replace(parity, '@@').replace(guards, parity).replace('@@', guards);
  assert.notEqual(swapped, workflow);
  assert.deepEqual(workflowProblems(swapped), [
    'the steps run in the order npm ci, npm test, node build/build.mjs --check, node build/guards.mjs, node build/parity.mjs, not the order of the specification',
  ]);
});

test('goes red on a step that runs something else as well', () => {
  const extra = planted('      - name: Static guards\n', '      - name: Publish\n        run: npm publish\n      - name: Static guards\n');
  assert.deepEqual(workflowProblems(extra), ['the steps run in the order npm ci, npm test, node build/build.mjs --check, node build/parity.mjs, npm publish, node build/guards.mjs, not the order of the specification']);
});

test('goes red on a workflow that does not run on push', () => {
  assert.deepEqual(workflowProblems(withoutLine('  push:')), ['the workflow does not run on push']);
});

test('goes red on a workflow that does not run on pull_request', () => {
  assert.deepEqual(workflowProblems(withoutLine('  pull_request:')), ['the workflow does not run on pull_request']);
});

test('release can call the same CI workflow', () => {
  assert.deepEqual(workflowProblems(withoutLine('  workflow_call:')), ['the workflow does not accept workflow_call']);
});

for (const node of [22, 24, 26]) {
  test(`CI cannot omit Node ${node} from the release checks`, () => {
    const remaining = [22, 24, 26].filter((version) => version !== node);
    const reduced = planted('node: [22, 24, 26]', `node: [${remaining.join(', ')}]`);
    assert.deepEqual(workflowProblems(reduced), ['CI must run all three Node versions: 22, 24 and 26']);
  });

  test(`Node ${node} cannot claim the checkout before its checks finish`, () => {
    const check = `matrix.node == ${node} && steps.checked.outcome == 'success' && `;
    assert.deepEqual(workflowProblems(planted(check, `matrix.node == ${node} && `)), ['each CI cell must report its own checked commit']);
  });

  test(`another cell cannot supply the Node ${node} result`, () => {
    const output = `jobs.verify.outputs.node${node}`;
    const duplicate = `jobs.verify.outputs.node${node === 22 ? 24 : 22}`;
    assert.deepEqual(workflowProblems(planted(output, duplicate)), ['CI must expose exactly the three verified commits']);
  });

  test(`missing or stale Node ${node} evidence must prevent staging even when CI reports success`, () => {
    const comparison = ` && needs.verify.outputs.node${node} == github.sha`;
    for (const replacement of ['', ` && needs.verify.outputs.node${node} != ''`]) {
      const changed = planted(comparison, replacement, release);
      assert.deepEqual(releaseProblems(changed), ['stage must require successful dependencies']);
    }
  });
}

for (const [from, to, problem] of [
  ['fail-fast: false', 'fail-fast: true', 'a failed CI cell can cancel its peers'],
  ['id: checkout', 'id: unrelated', 'CI must check out the triggering commit'],
  ['id: checked', 'id: unchecked', 'CI must finish static guards before reporting completion'],
  ['  workflow_call:', '  workflow_call:\n    inputs:\n      skip:\n        type: boolean', 'CI must expose exactly the three verified commits'],
  ['node-version: ${{ matrix.node }}', 'node-version: 24', 'CI must use the Node version of each matrix cell'],
  ['run: npm test', 'run: npm test\n        continue-on-error: true', 'CI checks must be unconditional and required'],
  ['run: npm test', 'run: npm test\n        if: false', 'CI checks must be unconditional and required'],
]) {
  test(`rejects a CI bypass: ${to.trim().split('\n').at(-1).trim()}`, () => {
    assert.deepEqual(workflowProblems(planted(from, to)), [problem]);
  });
}

test('release checks identity before calling CI on the same commit and stages only after verification', () => {
  assert.deepEqual(releaseProblems(release), []);
});

test('an aggregate success without per-cell evidence cannot authorize staging', () => {
  const guard = release.match(/^    if: success\(\).*$/m)?.[0];
  assert.ok(guard);
  assert.deepEqual(releaseProblems(planted(`${guard}\n`, '', release)), ['stage must require successful dependencies']);
});

test('even three matching commits cannot override a failed, skipped or cancelled dependency', () => {
  const success = "success() && needs.verify.result == 'success' && ";
  for (const replacement of ['always() && ', 'success() && ', "always() && needs.verify.result != 'failure' && "]) {
    assert.deepEqual(releaseProblems(planted(success, replacement, release)), ['stage must require successful dependencies']);
  }
});

for (const [from, to, problem] of [
  ['  candidate:\n', '  identity:\n', 'release is missing candidate'],
  ['  candidate:\n', '  candidate:\n    continue-on-error: true\n', 'candidate must not ignore failures'],
  ['    needs: candidate\n', '', 'verify must need candidate'],
  ['    needs: verify\n', '', 'stage must need verify'],
  ['needs: verify', 'needs: candidate', 'stage must need verify'],
  ['uses: ./.github/workflows/ci.yml', 'uses: owner/repo/.github/workflows/ci.yml@main', 'verify must call CI at the release commit'],
  ['needs: candidate', 'needs: candidate\n    secrets: inherit', 'verify must not pass secrets'],
  ['needs: candidate', 'needs: candidate\n    if: always()', 'verify must require successful dependencies'],
  ['needs: verify', 'needs: verify\n    if: always()', 'stage must require successful dependencies'],
  ['needs: verify', 'needs: verify\n    if: ${{ !cancelled() }}', 'stage must require successful dependencies'],
]) {
  test(`rejects ${from.trim()} changed to ${to.trim().replace(/\s+/g, ' ') || 'nothing'} in release`, () => {
    assert.deepEqual(releaseProblems(planted(from, to, release)), [problem]);
  });
}

for (const [job, source, check] of [
  ['CI', workflow, workflowProblems],
  ['candidate', release, releaseProblems],
  ['stage', release, releaseProblems],
]) {
  for (const override of ['ref: main', 'repository: owner/repo', '']) {
    test(`${job} cannot ${override ? `override checkout with ${override}` : 'omit checkout'}`, () => {
      const start = job === 'CI' ? 0 : source.indexOf(`  ${job}:\n`);
      assert.notEqual(start, -1);
      const [checkout] = source.slice(start).match(/      - uses: actions\/checkout@\S+\n(?:        id: checkout\n)?        with:\n(?:          .+\n)+/);
      const changed = override ? `${checkout}          ${override}\n` : '';
      assert.deepEqual(check(planted(checkout, changed, source)), [`${job} must check out the triggering commit`]);
    });
  }
}

for (const [step, operator, inverse] of [
  ['Stage with provenance', '==', '!='],
  ['Rehearse the stage', '!=', '=='],
]) {
  for (const reversed of [true, false]) {
    test(`${step} cannot ${reversed ? 'reverse' : 'drop'} its ref condition`, () => {
      const name = `- name: ${step}\n`;
      const condition = `        if: github.ref_type ${operator} 'tag'\n`;
      const changed = reversed ? condition.replace(operator, inverse) : '';
      const text = planted(name + condition, name + changed, release);
      assert.deepEqual(releaseProblems(text), ['stage must stage only tags and rehearse only non-tags']);
    });
  }
}

test('the non-tag command must remain a dry run', () => {
  const text = planted('--dry-run --provenance', '--provenance', release);
  assert.deepEqual(releaseProblems(text), ['stage must stage only tags and rehearse only non-tags']);
});

for (const [scope, from, to] of [
  ['candidate', '  candidate:\n', '  candidate:\n    permissions:\n      contents: read\n      id-token: write\n'],
  ['verify', '  verify:\n', '  verify:\n    permissions:\n      contents: read\n      id-token: write\n'],
  ['release defaults', '\npermissions:\n', '\npermissions:\n  id-token: write\n'],
  ['another job', 'jobs:\n', 'jobs:\n  other:\n    runs-on: ubuntu-latest\n    permissions:\n      id-token: write\n    steps:\n      - run: echo extra\n'],
  ['stage', '      id-token: write\n', ''],
]) {
  test(`rejects a change to OIDC access for ${scope}`, () => {
    assert.deepEqual(releaseProblems(planted(from, to, release)), ['only stage must have id-token: write']);
  });
}

test('goes red on a workflow that runs on pull_request_target, which hands a pull request the repository secrets', () => {
  assert.deepEqual(workflowProblems(planted('  pull_request:\n', '  pull_request:\n  pull_request_target:\n')), ['the workflow runs on pull_request_target']);
});

for (const permission of ['write-all', 'contents: write', 'pull-requests: read']) {
  test(`goes red on a workflow that grants more than contents: read (${permission})`, () => {
    const text =
      permission === 'write-all'
        ? planted('permissions:\n  contents: read\n', 'permissions: write-all\n')
        : planted('permissions:\n  contents: read\n', `permissions:\n  contents: read\n  ${permission}\n`).replace('  contents: read\n  contents: write', '  contents: write');
    const problems = workflowProblems(text);
    assert.equal(problems.length, 1, problems.join('\n'));
    assert.match(problems[0], /^permissions grant more than contents: read: /);
  });
}

test('goes red on a workflow that reads a secret', () => {
  const text = planted('        run: npm ci\n', '        run: npm ci\n        env:\n          NPM_CONFIG: ${{ secrets.NPM_CONFIG }}\n');
  const problems = workflowProblems(text);
  assert.ok(problems.some((problem) => problem.startsWith('the workflow reads a secret: ')), problems.join('\n'));
});

for (const name of ['OPENAI_API_KEY', 'NPM_TOKEN', 'DB_PASSWORD', 'CLIENT_SECRET']) {
  test(`goes red on a workflow that sets a variable named ${name}`, () => {
    const text = planted('        run: npm test\n', `        run: npm test\n        env:\n          ${name}: value\n`);
    assert.deepEqual(workflowProblems(text), [`the workflow sets a variable named like a key: ${name}: value`]);
  });
}

test('goes red on a step that passes a token to an action', () => {
  const text = planted('          persist-credentials: false\n', '          persist-credentials: false\n          token: value\n');
  assert.deepEqual(workflowProblems(text), ['the workflow passes a token to an action: token: value']);
});

for (const reference of ['actions/checkout@v7', 'actions/checkout@main', 'actions/checkout@3d3c42e', 'actions/checkout']) {
  test(`goes red on an action referenced as ${reference}, because only a full commit SHA is immutable`, () => {
    const text = planted('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', reference);
    assert.deepEqual(workflowProblems(text), [`uses is not pinned to a full commit SHA: ${reference}`]);
  });
}
