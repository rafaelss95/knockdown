import { expect, test } from 'vitest';
import { openingFocus } from '#source/client/design-system/opening-focus';

test('starts on the first control when the keyboard opens the popup', () => {
  expect(openingFocus(document.createElement('div'), 'keyboard')).toBe(true);
});

test('starts on the popup itself when the pointer opens it', () => {
  const popup = document.createElement('div');
  expect(openingFocus(popup, 'mouse')).toBe(popup);
  expect(openingFocus(popup, 'touch')).toBe(popup);
});

test('starts on the first control while the popup is not drawn', () => {
  expect(openingFocus(null, 'mouse')).toBe(true);
});
