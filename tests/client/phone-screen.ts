import { vi } from 'vitest';

export function phoneScreen(): void {
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: () => null,
    matches: true,
    removeEventListener: () => null,
  }));
}
