import { vi } from 'vitest';

export function smallScreen(): void {
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: () => null,
    matches: true,
    removeEventListener: () => null,
  }));
}
