import { expect, test } from 'vitest';
import { parsedScript } from '#source/checks/file-kinds';

const FILE_PATH = 'source/domain/sample.ts';

test('parses a file once while its text stays the same', () => {
  const first = parsedScript(FILE_PATH, 'export const first = 1;\n');
  expect(parsedScript(FILE_PATH, 'export const first = 1;\n')).toBe(first);
  const second = parsedScript(FILE_PATH, 'export const second = 2;\n');
  expect(second).not.toBe(first);
  expect(second.text).toContain('second');
});
