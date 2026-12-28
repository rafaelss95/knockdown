import type { Ports } from '#source/application/ports';
import { restrictedPorts } from '#tests/support/ports';

const SCREEN_OWNER_EMAIL = 'owner@example.test';

export function screenPorts(): Ports {
  let latest = 0;
  return {
    ...restrictedPorts([SCREEN_OWNER_EMAIL]),
    clock: (): string => {
      latest = Math.max(Date.now(), latest + 1);
      return new Date(latest).toISOString();
    },
  };
}
