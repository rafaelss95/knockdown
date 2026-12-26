import { expect, test } from 'vitest';
import { softDeletedTables } from '#source/checks/sql-audit-rules';
import { migratedColumns } from '#tests/support/sqlite-database';

const auditColumns = ['created_at', 'created_by', 'updated_at', 'updated_by'];
const DELETED_COLUMN = 'is_deleted';

test('gives every table who created and who last changed each row, and when', () => {
  const columns = migratedColumns();
  expect(columns.size).toBeGreaterThan(0);
  for (const [table, names] of columns) {
    expect({ missing: auditColumns.filter((name) => !names.includes(name)), table }).toStrictEqual({
      missing: [],
      table,
    });
  }
});

test('marks deleted rows instead of removing them in the tables people delete from', () => {
  const marked = [...migratedColumns()]
    .filter(([, names]) => names.includes(DELETED_COLUMN))
    .map(([table]) => table);
  expect(marked).toStrictEqual(softDeletedTables);
});
