import { expect } from 'vitest';

export function anyText(): unknown {
  return expect.any(String);
}
