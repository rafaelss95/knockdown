import { describe, expect, test } from 'vitest';
import { cssSpacingProblems } from '#source/checks/css-spacing-rules';

describe('cSS spacing rules', () => {
  test('requires a blank line between Astro style rules', () => {
    const source = [
      '.header .wrap {',
      '  max-width: none;',
      '}',
      '[data-region="navigation"] {',
      '  display: flex;',
      '}',
      '',
    ].join('\n');
    expect(cssSpacingProblems('Header.astro', source)).toHaveLength(1);
  });
  test('accepts a blank line between Astro style rules', () => {
    const source = [
      '.header .wrap {',
      '  max-width: none;',
      '}',
      '',
      '[data-region="navigation"] {',
      '  display: flex;',
      '}',
      '',
    ].join('\n');
    expect(cssSpacingProblems('Header.astro', source)).toEqual([]);
  });
  test('lists statements line by line and keeps a blank line before the next rule', () => {
    const listed = ['@import "#source/a.css";', '@import "#source/b.css";', ''].join('\n');
    expect(cssSpacingProblems('main.css', listed)).toEqual([]);
    const spread = ['@import "#source/a.css";', '', '@import "#source/b.css";', ''].join('\n');
    expect(cssSpacingProblems('main.css', spread)).toHaveLength(1);
    const glued = ['@custom-media --small (max-width: 1rem);', '.a {', '  color: red;', '}', ''];
    expect(cssSpacingProblems('main.css', glued.join('\n'))).toHaveLength(1);
  });
});
