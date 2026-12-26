import { afterEach } from 'vitest';
import { auditGaps } from '#tests/support/sqlite-database';

afterEach(() => {
  const gaps = auditGaps();
  if (gaps.length > 0) {
    throw new Error(`Rows were written without their audit columns: ${gaps.join(', ')}.`);
  }
});
