import { afterEach, expect, test, vi } from "vitest";
import { saveTheme, storedTheme, Theme } from "#source/client/theme.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

test("reads the stored theme and falls back to the device theme", () => {
  expect(storedTheme()).toBe(Theme.SYSTEM);
  expect(saveTheme(Theme.DARK)).toBe(true);
  expect(storedTheme()).toBe(Theme.DARK);
  window.localStorage.setItem("theme", "sepia");
  expect(storedTheme()).toBe(Theme.SYSTEM);
});

test("follows the device when the browser refuses its storage", () => {
  const refuse = (): never => {
    throw new DOMException("refused", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
  expect(storedTheme()).toBe(Theme.SYSTEM);
  expect(saveTheme(Theme.LIGHT)).toBe(false);
});
