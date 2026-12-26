import { expect, test } from 'vitest';
import { booleanPrefixProblems } from '#source/checks/boolean-prefix-rules';

const filePath = 'sample.ts';

test('flags boolean names without an approved prefix', () => {
  const source = ['const enabled = true;', ''].join('\n');
  expect(booleanPrefixProblems(filePath, source)).toStrictEqual([
    `${filePath} names the boolean enabled without one of the prefixes can, has, is, or should`,
  ]);
});

test('allows boolean names with an approved prefix', () => {
  const source = ['const isMenuOpen = true;', ''].join('\n');
  expect(booleanPrefixProblems(filePath, source)).toStrictEqual([]);
});
