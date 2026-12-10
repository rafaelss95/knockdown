import { expect, test } from 'vitest';
import { relativeImportProblems } from '#source/checks/import-rules.ts';

const filePath = 'sample.ts';

test('flags relative import specifiers', () => {
  const relativeSpecifier = ['.', '/', 'relative.ts'].join('');
  const source = [`import { value } from "${relativeSpecifier}";`, ''].join('\n');
  expect(relativeImportProblems(filePath, source)).toEqual([
    `${filePath} uses a relative import ${relativeSpecifier}`,
  ]);
});

test('allows package and alias imports', () => {
  const source = ['import { value } from "#source/products.ts";', ''].join('\n');
  expect(relativeImportProblems(filePath, source)).toEqual([]);
});
