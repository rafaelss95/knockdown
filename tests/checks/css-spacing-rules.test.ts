import { describe, expect, test } from 'vitest';
import { cssSpacingProblems } from '#source/checks/css-spacing-rules.ts';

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
});
