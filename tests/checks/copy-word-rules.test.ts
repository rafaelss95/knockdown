import { join } from 'node:path';
import { expect, test } from 'vitest';
import { copyWordProblems } from '#source/checks/language-rules';

const copyFile = join('/repo', 'source', 'client', 'texts', 'sentences.ts');

test('asks the copy to say dispositivo', () => {
  expect(copyWordProblems(copyFile, "'Vale em qualquer aparelho.'")).toStrictEqual([
    `${copyFile} says aparelho; the interface says dispositivo`,
  ]);
  expect(copyWordProblems(copyFile, "'Sai de todos os Aparelhos.'")).toHaveLength(1);
  expect(copyWordProblems(copyFile, "'Vale em qualquer dispositivo.'")).toStrictEqual([]);
});

test('leaves files outside the copy alone', () => {
  const testFile = join('/repo', 'tests', 'client', 'lots.test.tsx');
  expect(copyWordProblems(testFile, "'Vale em qualquer aparelho.'")).toStrictEqual([]);
});
