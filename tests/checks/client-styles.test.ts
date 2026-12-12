import { join } from 'node:path';
import { expect, test } from 'vitest';
import { clientStyleText, styleEntryProblems } from '#source/checks/client-styles';
import { writeTree } from '#tests/temporary-files';

const ENTRY = join('source', 'client', 'main.css');
const BUTTON_SHEET = join('source', 'client', 'design-system', 'button.css');

test('reads the global sheets of the index and then the component sheets', () => {
  const root = writeTree({
    'source/client/design-system/button.css': '.button {\n}\n',
    'source/client/main.css': '@import "#source/client/styles/tokens.css";\n',
    'source/client/styles/tokens.css': ':root {\n}\n',
  });
  expect(clientStyleText(root)).toBe(':root {\n}\n\n.button {\n}\n');
  expect(clientStyleText(writeTree({}))).toBe('');
});

test('keeps the index to global sheets and has each component import its own', () => {
  const root = writeTree({
    'source/client/design-system/button.css': '.button {\n}\n',
    'source/client/design-system/button.tsx': "import '#source/client/design-system/button.css';\n",
    'source/client/design-system/menu.css': '.menu {\n}\n',
    'source/client/main.css': [
      '@import "#source/client/styles/tokens.css";',
      '@import "#source/client/styles/tokens.css";',
      '@import "#source/client/styles/gone.css";',
      '@import "#source/client/design-system/button.css";',
      '.stray {',
      '',
    ].join('\n'),
    'source/client/styles/print.css': '@media print {\n}\n',
    'source/client/styles/tokens.css': ':root {\n}\n',
  });
  const sheets = [
    BUTTON_SHEET,
    join('source', 'client', 'design-system', 'menu.css'),
    ENTRY,
    join('source', 'client', 'styles', 'print.css'),
    join('source', 'client', 'styles', 'tokens.css'),
  ].map((path) => join(root, path));
  expect(styleEntryProblems(root, sheets)).toEqual([
    `${ENTRY} holds .stray {; it only imports the global style sheets`,
    `${ENTRY} imports ${join('source', 'client', 'styles', 'tokens.css')} twice`,
    `${ENTRY} imports ${join('source', 'client', 'styles', 'gone.css')}, which does not exist`,
    `${ENTRY} imports ${BUTTON_SHEET}; a component imports its own sheet`,
    `${join('source', 'client', 'design-system', 'menu.css')} is never imported by a component, so the app never loads it`,
    `${join('source', 'client', 'styles', 'print.css')} is never imported by ${ENTRY}, so the app never loads it`,
  ]);
  expect(styleEntryProblems(writeTree({}), [])).toEqual([]);
});
