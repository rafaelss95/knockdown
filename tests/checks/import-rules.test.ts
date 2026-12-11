import { expect, test } from 'vitest';
import { importExtensionProblems, relativeImportProblems } from '#source/checks/import-rules';

const filePath = 'sample.ts';

test('flags relative import specifiers', () => {
  const relativeSpecifier = ['.', '/', 'relative.ts'].join('');
  const source = [`import { value } from "${relativeSpecifier}";`, ''].join('\n');
  expect(relativeImportProblems(filePath, source)).toEqual([
    `${filePath} uses a relative import ${relativeSpecifier}`,
  ]);
});

test('allows package and alias imports', () => {
  const source = ['import { value } from "#source/products";', ''].join('\n');
  expect(relativeImportProblems(filePath, source)).toEqual([]);
});

test('asks for imports without the file extension', () => {
  const extended = ['#source/products', '.ts'].join('');
  const source = [
    `import { value } from '${extended}';`,
    "import { other } from '#source/catalog';",
    `vi.mock('${extended}x');`,
  ].join('\n');
  expect(importExtensionProblems(filePath, source)).toEqual([
    `${filePath} imports ${extended} with its extension; drop the .ts or .tsx`,
    `${filePath} imports ${extended}x with its extension; drop the .ts or .tsx`,
  ]);
});
