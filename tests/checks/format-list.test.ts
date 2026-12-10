import { describe, expect, test } from 'vitest';
import {
  BOOLEAN_PREFIXES,
  booleanPrefixViolationMessage,
} from '#source/checks/boolean-prefix-rules.ts';
import { formatList } from '#source/checks/format-list.ts';
import { oxlintIgnoredMagicNumberListMessage } from '#source/checks/oxlint-rules.ts';

describe('format list helper', () => {
  test('joins lists for guardrail messages', () => {
    expect(formatList([])).toBe('');
    expect(formatList(['only'])).toBe('only');
    expect(formatList(['left', 'right'])).toBe('left or right');
    expect(formatList(['can', 'has', 'is', 'should'])).toBe('can, has, is, or should');
    expect(formatList(['-1', '0', '1'])).toBe('-1, 0, or 1');
  });
});

describe('guardrail messages', () => {
  test('builds boolean prefix violations from BOOLEAN_PREFIXES', () => {
    expect(BOOLEAN_PREFIXES).toEqual(['can', 'has', 'is', 'should']);
    const filePath = 'sample.ts';
    expect(booleanPrefixViolationMessage(filePath, 'enabled')).toBe(
      `${filePath} names the boolean enabled without one of the prefixes can, has, is, or should`,
    );
  });
  test('builds the oxlint ignored magic number message from its constant', () => {
    expect(oxlintIgnoredMagicNumberListMessage()).toBe(
      'no-magic-numbers ignore list must be -1, 0, or 1',
    );
  });
});
