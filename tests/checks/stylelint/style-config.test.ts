import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { styleProblems } from '#source/checks/stylelint/style-lint';
import { repositoryRoot } from '#tests/repository-root';
import { styleRulesBroken } from '#tests/support/style-lint';
import { writeTree } from '#tests/temporary-files';

const BASE_SHEET = join('source', 'client', 'styles', 'base.css');
const BREAKPOINTS_SHEET = join('source', 'client', 'styles', 'breakpoints.css');
const TOKENS_SHEET = join('source', 'client', 'styles', 'tokens.css');
const REPOSITORY_CHECK_TIMEOUT_IN_MILLISECONDS = 60_000;
const definitions = [
  '@custom-media --small-screen (max-width: 45rem);',
  '@custom-media --medium-screen (max-width: 79.9375rem);',
  '@custom-media --large-screen (min-width: 80rem);',
];

describe('style lint configuration', () => {
  test(
    'accepts the style sheets of this repository',
    async () => {
      await expect(styleProblems(repositoryRoot(), false)).resolves.toEqual([]);
    },
    REPOSITORY_CHECK_TIMEOUT_IN_MILLISECONDS,
  );
  test('reports problems by file, line, and column', async () => {
    const root = writeTree({ 'theme.css': '.card {\n  padding: 1px;\n}\n' });
    await expect(styleProblems(root, false)).resolves.toEqual([
      'theme.css:2:13 Disallowed unit "px" (unit-disallowed-list)',
    ]);
    await expect(styleProblems(writeTree({ 'notes.txt': 'plain\n' }), false)).resolves.toEqual([]);
  });
  test('accepts rem, color variables, and the type scale', async () => {
    const sheet = [
      '.card {',
      '  background: linear-gradient(var(--color-surface), transparent);',
      '  color: var(--color-text);',
      '  font-family: var(--font-text);',
      '  font-size: var(--font-size-body);',
      '  padding: 1rem;',
      '}',
      '',
    ].join('\n');
    await expect(styleRulesBroken(sheet)).resolves.toEqual([]);
  });
  test('rejects px, em, raw colors, raw fonts, and sizes outside the type scale', async () => {
    const sheet = [
      '.card {',
      '  background: rgb(0 0 0);',
      '  border-color: #ffffff;',
      '  color: red;',
      '  font-family: Georgia;',
      '  font-size: 1em;',
      '  padding: 1px;',
      '}',
      '',
    ].join('\n');
    await expect(styleRulesBroken(sheet)).resolves.toEqual([
      'color-named',
      'color-no-hex',
      'declaration-property-value-allowed-list',
      'function-disallowed-list',
      'knockdown/border-value',
      'unit-disallowed-list',
    ]);
    const tokens = ':root {\n  --color-ink: #112233;\n  --color-wash: rgb(0 0 0);\n}\n';
    await expect(styleRulesBroken(tokens, TOKENS_SHEET)).resolves.toEqual([]);
  });
  test('keeps element selectors in the base sheet and ids nowhere', async () => {
    const sheet = 'p {\n  margin: 0;\n}\n';
    await expect(styleRulesBroken(sheet)).resolves.toEqual(['selector-max-type']);
    await expect(styleRulesBroken(sheet, BASE_SHEET)).resolves.toEqual([]);
    await expect(styleRulesBroken('#menu {\n  margin: 0;\n}\n')).resolves.toContain(
      'selector-max-id',
    );
  });
  test('keeps breakpoints in one sheet and every media query on their names', async () => {
    await expect(styleRulesBroken(definitions.join('\n'), BREAKPOINTS_SHEET)).resolves.toEqual([]);
    await expect(
      styleRulesBroken(definitions.slice(1).join('\n'), BREAKPOINTS_SHEET),
    ).resolves.toEqual(['knockdown/breakpoint-definitions']);
    const raw = '@media (max-width: 45rem) {\n  .card {\n    margin: 0;\n  }\n}\n';
    await expect(styleRulesBroken(raw)).resolves.toEqual(['media-feature-name-disallowed-list']);
    await expect(styleRulesBroken(definitions.join('\n'))).resolves.toEqual([
      'at-rule-disallowed-list',
    ]);
  });
  test('rejects a colon inside a value, since the browser drops the declaration', async () => {
    const sheet = '.card {\n  transition: background 1s, transform: 2s;\n}\n';
    await expect(styleRulesBroken(sheet)).resolves.toEqual(['CssSyntaxError']);
  });
  test('rejects overrides that leave declarations crossed out in the devtools', async () => {
    const sheet = [
      '.card .icon {\n  margin: 0;\n}\n',
      '.icon {\n  margin: 0;\n}\n',
      '.card {\n  margin: 0;\n  padding: 0;\n  padding-top: 1rem;\n}\n',
      '.card {\n  margin: 0;\n  margin: 1rem;\n}\n',
    ].join('\n');
    await expect(styleRulesBroken(sheet)).resolves.toEqual([
      'declaration-block-no-duplicate-properties',
      'no-descending-specificity',
      'no-duplicate-selectors',
    ]);
  });
  test('names classes, custom properties, and keyframes in kebab case', async () => {
    const sheet = [
      '.cardTitle {\n  --accentColor: 1;\n}\n',
      '@keyframes slideIn {\n  from {\n    opacity: 0;\n  }\n}\n',
    ].join('\n');
    await expect(styleRulesBroken(sheet)).resolves.toEqual([
      'custom-property-pattern',
      'keyframes-name-pattern',
      'selector-class-pattern',
    ]);
  });
  test('ignores comments that try to turn rules off', async () => {
    const sheet = '/* stylelint-disable */\n.card {\n  padding: 1px;\n}\n';
    await expect(styleRulesBroken(sheet)).resolves.toEqual([
      'knockdown/comment-free',
      'rule-empty-line-before',
      'unit-disallowed-list',
    ]);
  });
});
