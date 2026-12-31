import { vi } from 'vitest';
import type { WindowRouter } from '#source/client/design-system/window-route';

export function addressRouter(openRoute: string): WindowRouter {
  return {
    close: vi.fn<(route: string) => void>(),
    hold: vi.fn<() => () => void>(() => vi.fn<() => void>()),
    open: vi.fn<(route: string) => void>(),
    openRoutes: [openRoute],
    register: vi.fn<(route: string) => () => void>(() => vi.fn<() => void>()),
  };
}
