import { createSignal } from 'solid-js';

export enum Theme {
  DARK = 'dark',
  LIGHT = 'light',
  SYSTEM = 'system',
}

const THEME_STORAGE_KEY = 'theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';
const [chosenTheme, setChosenTheme] = createSignal(Theme.SYSTEM);

export function storedTheme(): Theme {
  try {
    return themeFrom(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return Theme.SYSTEM;
  }
}

export function currentTheme(): Theme {
  return chosenTheme();
}

export function shownTheme(): Theme {
  return themeFrom(document.documentElement.getAttribute('data-theme'));
}

function themeFrom(text: string | null): Theme {
  return Object.values(Theme).find((theme) => theme === text) ?? Theme.SYSTEM;
}

export function showTheme(theme: Theme): void {
  setChosenTheme(theme);
  document.documentElement.setAttribute('data-theme', theme);
}

export function saveTheme(theme: Theme): boolean {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

export function chooseTheme(theme: Theme): void {
  showTheme(theme);
  saveTheme(theme);
}

export function isDarkShown(theme: Theme): boolean {
  switch (theme) {
    case Theme.DARK:
      return true;
    case Theme.LIGHT:
      return false;
    case Theme.SYSTEM:
      return prefersDark();
  }
}

export function toggledTheme(theme: Theme): Theme {
  return isDarkShown(theme) ? Theme.LIGHT : Theme.DARK;
}

function prefersDark(): boolean {
  if (typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(DARK_QUERY).matches;
}
