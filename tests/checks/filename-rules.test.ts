import { expect, test } from 'vitest';
import { filenameProblems } from '#source/checks/filename-rules';
import { writeTree } from '#tests/temporary-files';

test('names every design-system test after the design-system file it tests', () => {
  const root = writeTree({
    'source/client/design-system/button.tsx': '',
    'source/client/design-system/masks.ts': '',
    'tests/client/design-system/button.test.tsx': '',
    'tests/client/design-system/buttons.test.tsx': '',
    'tests/client/design-system/masks.test.ts': '',
    'tests/client/design-system/notes.md': '',
    'tests/client/design-system/surface-parts.test.tsx': '',
  });
  expect(filenameProblems(root)).toStrictEqual([
    'tests/client/design-system/buttons.test.tsx must be named after the source/client/design-system/ file it tests, as in button.test.tsx for button.tsx',
    'tests/client/design-system/notes.md must be named after the source/client/design-system/ file it tests, as in button.test.tsx for button.tsx',
    'tests/client/design-system/surface-parts.test.tsx must be named after the source/client/design-system/ file it tests, as in button.test.tsx for button.tsx',
  ]);
});

test('keeps Portuguese prepositions out of file names', () => {
  const root = writeTree({ 'source/client/lista-de-lotes.ts': '' });
  expect(filenameProblems(root)).toStrictEqual([
    'source/client/lista-de-lotes.ts must not include Portuguese prepositions in the file name',
  ]);
});
