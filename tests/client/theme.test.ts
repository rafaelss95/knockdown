import { expect, test, vi } from 'vitest';
import { isDarkShown, saveTheme, storedTheme, Theme, toggledTheme } from '#source/client/theme.ts';

test('reads the stored theme and falls back to the device theme', () => {
  expect(storedTheme()).toBe(Theme.SYSTEM);
  expect(saveTheme(Theme.DARK)).toBe(true);
  expect(storedTheme()).toBe(Theme.DARK);
  window.localStorage.setItem('theme', 'sepia');
  expect(storedTheme()).toBe(Theme.SYSTEM);
});

test('follows the device when the browser refuses its storage', () => {
  const refuse = (): never => {
    throw new DOMException('refused', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
  expect(storedTheme()).toBe(Theme.SYSTEM);
  expect(saveTheme(Theme.LIGHT)).toBe(false);
});

test('reads the device theme when the person follows the device', () => {
  expect(isDarkShown(Theme.SYSTEM)).toBe(false);
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('dark') }));
  expect(isDarkShown(Theme.SYSTEM)).toBe(true);
  expect(toggledTheme(Theme.SYSTEM)).toBe(Theme.LIGHT);
  expect(toggledTheme(Theme.LIGHT)).toBe(Theme.DARK);
  expect(isDarkShown(Theme.DARK)).toBe(true);
});
