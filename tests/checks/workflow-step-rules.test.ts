import { expect, test } from 'vitest';
import { stepOrderProblems, workflowStepProblems } from '#source/checks/workflow-step-rules';
import { writeTree } from '#tests/temporary-files';

const WORKFLOW = [
  '    steps:',
  '      - run: pnpm install --frozen-lockfile',
  '      - run: pnpm test',
  '      - run: pnpm run lint',
  '  other:',
].join('\n');

test('keeps the steps of each workflow in order', () => {
  expect(stepOrderProblems('ci.yml', WORKFLOW)).toStrictEqual([
    'ci.yml runs pnpm test, pnpm run lint out of order',
  ]);
  expect(
    stepOrderProblems('ci.yml', WORKFLOW.replace('pnpm test', 'pnpm run check')),
  ).toStrictEqual([]);
  expect(
    stepOrderProblems(
      'ci.yml',
      WORKFLOW.replace(
        '      - run: pnpm install --frozen-lockfile',
        '      - uses: ./.github/actions/setup',
      ),
    ),
  ).toStrictEqual(['ci.yml runs pnpm test, pnpm run lint out of order']);
});

test('reads every workflow of the repository', () => {
  const root = writeTree({ '.github/workflows/ci.yml': WORKFLOW });
  expect(workflowStepProblems(root)).toStrictEqual([
    `${root}/.github/workflows/ci.yml runs pnpm test, pnpm run lint out of order`,
  ]);
  expect(workflowStepProblems(writeTree({}))).toStrictEqual([]);
});
