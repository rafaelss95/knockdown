import { expect, test } from 'vitest';
import { actionColorProblems, colorTokenProblems } from '#source/checks/color-token-rules';
import { writeTree } from '#tests/temporary-files';

test('checks source hex colors outside stylesheets', () => {
  const root = writeTree({
    'public/styles/ignored.css': '.sample { color: #123456; }\n',
    'source/sample.ts': 'const accent = "#123456";\n',
    'source/screen.tsx': 'export const mark = <svg fill="#123456" />;\n',
  });
  expect(colorTokenProblems(root)).toStrictEqual([
    'source/sample.ts:1 must not use a hex color literal; define a CSS token and reference it with var()',
    'source/screen.tsx:1 must not use a hex color literal; define a CSS token and reference it with var()',
  ]);
});

test('reports missing palette contract and missing main stylesheet', () => {
  const root = writeTree({
    'source/client/main.css': '@import "#source/client/styles/tokens.css";\n',
    'source/client/styles/tokens.css': '.sample { color: red; }\n',
  });
  expect(colorTokenProblems(root)).toStrictEqual([
    'The style sheets must expose the semantic --color-* palette and role tokens',
    'The style sheets must define --color-control-border with a semantic --color-* token',
    'The style sheets must style controls with var(--color-control-border)',
  ]);
  expect(colorTokenProblems(writeTree({}))).toStrictEqual([]);
});

test('keeps the tooltip color off actions and paints the current tab with the action color', () => {
  expect(
    actionColorProblems(
      '.tooltip { background: var(--color-tooltip); }\n.media-card-chip { color: var(--color-on-tooltip); }\n@media (width < 40rem) { .tab[aria-current="page"] { background: var(--color-button); } }',
    ),
  ).toStrictEqual([]);
  expect(
    actionColorProblems(
      '.button[data-tone="primary"], .tooltip { background: var(--color-tooltip); }\n@media (width < 40rem) { .tab[aria-current="page"] { background: var(--color-tooltip); } }',
    ),
  ).toStrictEqual([
    'The style sheets give .button[data-tone="primary"], .tooltip the tooltip color: actions and the current tab use --color-button',
    'The style sheets give .tab[aria-current="page"] the tooltip color: actions and the current tab use --color-button',
    'The style sheets must paint .tab[aria-current="page"] with var(--color-button)',
  ]);
});
