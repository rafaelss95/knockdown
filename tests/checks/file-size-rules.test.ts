import { join } from 'node:path';
import { expect, test } from 'vitest';
import { fileSizeProblems } from '#source/checks/file-size-rules';

const root = join('/', 'repository');
const MAXIMUM_LINE_COUNT = 1000;
const OVER_LINE_COUNT = MAXIMUM_LINE_COUNT + 1;
const LARGE_LINE_COUNT = 3000;

function linesOf(count: number): string {
  return `${Array.from({ length: count }, (_item, index) => `line ${String(index)}`).join('\n')}\n`;
}

test('refuses any file past 1000 lines', () => {
  const sheet = join(root, 'source', 'client', 'design-system', 'button.css');
  expect(fileSizeProblems(sheet, linesOf(MAXIMUM_LINE_COUNT))).toStrictEqual([]);
  expect(fileSizeProblems(sheet, linesOf(OVER_LINE_COUNT))).toStrictEqual([
    `${sheet} has 1001 lines; split it by responsibility so no file passes 1000`,
  ]);
  const notes = join(root, 'docs', 'notes.md');
  expect(fileSizeProblems(notes, linesOf(OVER_LINE_COUNT).trimEnd())).toHaveLength(1);
});

test('leaves only the generated lock file whole and holds the copy to the same size', () => {
  expect(
    fileSizeProblems(join(root, 'source', 'client', 'copy.ts'), linesOf(LARGE_LINE_COUNT)),
  ).toHaveLength(1);
  expect(
    fileSizeProblems(join(root, 'package-lock.json'), linesOf(LARGE_LINE_COUNT)),
  ).toStrictEqual([]);
});
