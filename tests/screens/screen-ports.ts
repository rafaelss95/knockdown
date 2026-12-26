import type { Ports } from '#source/application/ports';
import { testPorts } from '#tests/support/ports';

export function screenPorts(): Ports {
  let latest = 0;
  return {
    ...testPorts(),
    clock: (): string => {
      latest = Math.max(Date.now(), latest + 1);
      return new Date(latest).toISOString();
    },
  };
}
