import { expect, test } from 'vitest';
import { migrationProblems } from '#source/checks/migration-rules';

const NEW_MIGRATION = 'migrations/0032_lot_notes.sql';

test('refuses a new migration that renames or drops a column or a table', () => {
  for (const statement of [
    'ALTER TABLE lots RENAME COLUMN note TO notes;',
    'ALTER TABLE lots RENAME TO properties;',
    'ALTER TABLE lots DROP COLUMN note;',
    'DROP TABLE lots;',
  ]) {
    expect(migrationProblems(NEW_MIGRATION, statement)).toHaveLength(1);
  }
});

test('lets additions, index changes, and the migrations already applied through', () => {
  expect(migrationProblems(NEW_MIGRATION, 'ALTER TABLE lots ADD COLUMN notes TEXT;')).toEqual([]);
  expect(migrationProblems(NEW_MIGRATION, 'DROP INDEX lots_by_group;')).toEqual([]);
  expect(
    migrationProblems(
      'migrations/0030_funnel_column.sql',
      'ALTER TABLE opportunities RENAME COLUMN pipeline_column TO funnel_column;',
    ),
  ).toEqual([]);
  expect(migrationProblems('source/notes.ts', 'DROP TABLE lots;')).toEqual([]);
});
