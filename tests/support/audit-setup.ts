import { afterEach } from 'vitest';
import { auditGaps } from '#tests/support/sqlite-database';

afterEach(() => {
  const gaps = auditGaps();
  if (gaps.length > 0) {
    throw new AuditGapError(`Rows were written without their audit columns: ${gaps.join(', ')}.`);
  }
});

class AuditGapError extends Error {
  override name = 'AuditGapError';
}
