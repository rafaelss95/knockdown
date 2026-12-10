export enum Theme {
  DARK = "dark",
  LIGHT = "light",
  SYSTEM = "system",
}

const THEME_STORAGE_KEY = "theme";

export function storedTheme(): Theme {
  try {
    return themeFrom(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return Theme.SYSTEM;
  }
}

export function shownTheme(): Theme {
  return themeFrom(document.documentElement.getAttribute("data-theme"));
}

function themeFrom(text: string | null): Theme {
  return Object.values(Theme).find((theme) => theme === text) ?? Theme.SYSTEM;
}

export function showTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
}

export function saveTheme(theme: Theme): boolean {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

export function nextTheme(current: Theme): Theme {
  switch (current) {
    case Theme.DARK: {
      return Theme.LIGHT;
    }
    case Theme.LIGHT: {
      return Theme.SYSTEM;
    }
    case Theme.SYSTEM: {
      return Theme.DARK;
    }
  }
}
