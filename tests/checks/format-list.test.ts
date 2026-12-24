import { describe, expect, test } from 'vitest';
import { formatList } from '#source/checks/format-list';

describe('format list helper', () => {
  test('joins lists for guardrail messages', () => {
    expect(formatList([])).toBe('');
    expect(formatList(['only'])).toBe('only');
    expect(formatList(['left', 'right'])).toBe('left or right');
    expect(formatList(['can', 'has', 'is', 'should'])).toBe('can, has, is, or should');
    expect(formatList(['-1', '0', '1'])).toBe('-1, 0, or 1');
  });
});
