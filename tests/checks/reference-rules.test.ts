import { expect, test } from 'vitest';
import { referenceProblems } from '#source/checks/reference-rules';

const decision = ['D', '95'].join('-');
const requirement = ['FR', '12'].join('-');
const section = ['§', '4'].join('');

test('keeps decision and requirement references in the docs', () => {
  expect(
    referenceProblems('source/client/copy.ts', `const text = 'Rule (${decision})';`),
  ).toStrictEqual([
    'source/client/copy.ts:1 names a decision or requirement; keep those references in the docs',
  ]);
  expect(referenceProblems('source/api.ts', `\n// ${requirement}`)).toStrictEqual([
    'source/api.ts:2 names a decision or requirement; keep those references in the docs',
  ]);
  expect(referenceProblems('migrations/0001.sql', `-- section ${section}`)).toHaveLength(1);
  expect(referenceProblems('docs/decisions.md', `### ${decision} Rules`)).toStrictEqual([]);
  expect(referenceProblems('source/money.ts', 'const ID-95 = 1; const CARD-12 = 2;')).toStrictEqual(
    [],
  );
});
