import { expect, test } from 'vitest';
import { repositoryRoot } from '#tests/repository-root';

const { readdirSync, readFileSync } = process.getBuiltinModule('node:fs');
const nodePath = process.getBuiltinModule('node:path');
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const ACCESS_MIGRATION = '0033_access_emails.sql';

test('keeps the access of everyone who already entered or has a pending invitation', () => {
  const folder = nodePath.join(repositoryRoot(), 'migrations');
  const textOf = (name: string): string => readFileSync(nodePath.join(folder, name), 'utf8');
  const database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON');
  const names = readdirSync(folder).toSorted();
  for (const name of names.slice(0, names.indexOf(ACCESS_MIGRATION))) {
    database.exec(textOf(name));
  }
  database.exec(`
    INSERT INTO people (id, email, display_name, created_at, account_deleted_at) VALUES
      ('one', 'owner@example.test', 'owner', '2026-12-01', NULL),
      ('two', 'deleted:two', 'gone', '2026-12-01', '2026-12-02');
    INSERT INTO purchase_groups (id, name, saved_search, created_at, created_by) VALUES
      ('group', 'group', '{}', '2026-12-01', 'one'),
      ('other', 'other', '{}', '2026-12-01', 'one');
    INSERT INTO invitations (id, group_id, email, created_by, response_status, created_at) VALUES
      ('1', 'group', 'guest@example.test', 'one', 'pending', '2026-12-03'),
      ('2', 'other', 'guest@example.test', 'one', 'pending', '2026-12-04'),
      ('3', 'group', 'refused@example.test', 'one', 'declined', '2026-12-03'),
      ('4', 'group', 'owner@example.test', 'one', 'pending', '2026-12-03');
  `);
  database.exec(textOf(ACCESS_MIGRATION));
  const rows = database
    .prepare('SELECT email, created_by FROM access_emails ORDER BY email')
    .all()
    .map((row) => `${String(row.email)} ${String(row.created_by)}`);
  expect(rows).toStrictEqual(['guest@example.test one', 'owner@example.test one']);
});
