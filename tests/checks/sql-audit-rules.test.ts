import { expect, test } from 'vitest';
import { softDeletedTables, sqlAuditProblems } from '#source/checks/sql-audit-rules';
import { migratedColumns } from '#tests/support/sqlite-database';

const FILE_PATH = '/repository/source/adapters/database/sample-repository.ts';
const FULL_INSERT =
  "'INSERT INTO debts (id, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)'";

function problemsOf(...queries: ReadonlyArray<string>): ReadonlyArray<string> {
  return sqlAuditProblems(FILE_PATH, queries.map((query) => `run(${query});`).join('\n'));
}

test('accepts stamped writes and reads that skip deleted rows', () => {
  expect(
    problemsOf(
      FULL_INSERT,
      `\`INSERT INTO \${table} (\${names}) SELECT 1\``,
      "'UPDATE debts SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE id = ?'",
      "'DELETE FROM notification_states WHERE person_id = ?'",
      "'SELECT * FROM debts WHERE opportunity_id = ? AND is_deleted = 0'",
      "'SELECT people.* FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.is_deleted = 0'",
      `\`SELECT * FROM bids WHERE opportunity_id IN (\${GROUP}) AND is_deleted = 0\``,
      "'SELECT * FROM people WHERE id = ?'",
    ),
  ).toStrictEqual([]);
});

test('refuses deletes, unstamped writes, and reads that show deleted rows', () => {
  expect(
    problemsOf(
      "'DELETE FROM debts WHERE id = ?'",
      "'INSERT INTO votes (id, created_at) VALUES (?, ?)'",
      "'UPDATE purchase_groups SET name = ?, updated_at = ? WHERE id = ?'",
      "'SELECT * FROM comparables WHERE opportunity_id = ?'",
      "'SELECT people.* FROM people JOIN memberships ON memberships.person_id = people.id'",
    ),
  ).toStrictEqual([
    `${FILE_PATH} deletes rows of debts, so mark them with is_deleted instead`,
    `${FILE_PATH} inserts into votes without created_at, created_by, updated_at, updated_by`,
    `${FILE_PATH} updates purchase_groups without setting updated_at and updated_by`,
    `${FILE_PATH} reads comparables without skipping deleted rows`,
    `${FILE_PATH} reads memberships without skipping deleted rows`,
  ]);
});

test('reads only the database adapters', () => {
  expect(
    sqlAuditProblems('/repository/source/application/sample.ts', "run('DELETE FROM debts');"),
  ).toStrictEqual([]);
});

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
  expect(markedTables()).toStrictEqual(softDeletedTables);
});

function markedTables(): ReadonlyArray<string> {
  return [...migratedColumns()].flatMap(([table, names]) =>
    names.includes(DELETED_COLUMN) ? [table] : [],
  );
}
