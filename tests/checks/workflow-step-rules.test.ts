import { expect, test } from 'vitest';
import { stepOrderProblems, workflowStepProblems } from '#source/checks/workflow-step-rules';
import { writeTree } from '#tests/temporary-files';

const workflow = [
  '    steps:',
  '      - run: npm ci',
  '      - run: npm test',
  '      - run: npm run lint',
  '  other:',
].join('\n');

test('keeps the steps of each workflow in order', () => {
  expect(stepOrderProblems('ci.yml', workflow)).toStrictEqual([
    'ci.yml runs npm test, npm run lint out of order',
  ]);
  expect(stepOrderProblems('ci.yml', workflow.replace('npm test', 'npm run check'))).toStrictEqual(
    [],
  );
  expect(
    stepOrderProblems(
      'ci.yml',
      workflow.replace('      - run: npm ci', '      - uses: ./.github/actions/setup'),
    ),
  ).toStrictEqual(['ci.yml runs npm test, npm run lint out of order']);
});

test('reads every workflow of the repository', () => {
  const root = writeTree({ '.github/workflows/ci.yml': workflow });
  expect(workflowStepProblems(root)).toStrictEqual([
    `${root}/.github/workflows/ci.yml runs npm test, npm run lint out of order`,
  ]);
  expect(workflowStepProblems(writeTree({}))).toStrictEqual([]);
});
