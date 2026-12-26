import { vi } from 'vitest';

export function smallScreen(): void {
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: (): null => null,
    matches: true,
    removeEventListener: (): null => null,
  }));
}
