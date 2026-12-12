import { join } from 'node:path';
import { expect, test } from 'vitest';
import { clientStyleText, styleEntryProblems } from '#source/checks/client-styles';
import { writeTree } from '#tests/temporary-files';

const ENTRY = join('source', 'client', 'main.css');

test('reads every imported sheet in the order of the index', () => {
  const root = writeTree({
    'source/client/design-system/button.css': '.button {\n}\n',
    'source/client/main.css': [
      '@import "#source/client/styles/tokens.css";',
      '@import "#source/client/design-system/button.css";',
      '',
    ].join('\n'),
    'source/client/styles/tokens.css': ':root {\n}\n',
  });
  expect(clientStyleText(root)).toBe(':root {\n}\n\n.button {\n}\n');
  expect(clientStyleText(writeTree({}))).toBe('');
});

test('keeps the index to imports of existing sheets, each once, covering every sheet', () => {
  const root = writeTree({
    'source/client/design-system/button.css': '.button {\n}\n',
    'source/client/main.css': [
      '@import "#source/client/styles/tokens.css";',
      '@import "#source/client/styles/tokens.css";',
      '@import "#source/client/styles/gone.css";',
      '.stray {',
      '}',
      '',
    ].join('\n'),
    'source/client/styles/tokens.css': ':root {\n}\n',
  });
  const sheets = [
    join(root, ENTRY),
    join(root, 'source', 'client', 'design-system', 'button.css'),
    join(root, 'source', 'client', 'styles', 'tokens.css'),
  ];
  expect(styleEntryProblems(root, sheets)).toEqual([
    `${ENTRY} holds .stray {; it only imports the style sheets, one per line`,
    `${ENTRY} holds }; it only imports the style sheets, one per line`,
    `${ENTRY} imports ${join('source', 'client', 'styles', 'tokens.css')} twice`,
    `${ENTRY} imports ${join('source', 'client', 'styles', 'gone.css')}, which does not exist`,
    `${join('source', 'client', 'design-system', 'button.css')} is never imported by ${ENTRY}, so the app never loads it`,
  ]);
  expect(styleEntryProblems(writeTree({}), [])).toEqual([]);
});
