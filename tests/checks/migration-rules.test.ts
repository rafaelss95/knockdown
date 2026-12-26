import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { appliedMigrationFingerprints } from '#source/checks/applied-migrations';
import { migrationProblems } from '#source/checks/migration-rules';
import { repositoryRoot } from '#tests/repository-root';

const APPLIED_MIGRATION = 'migrations/0030_funnel_column.sql';
const NEW_MIGRATION = 'migrations/0099_lot_notes.sql';

test('refuses a new migration that renames or drops a column or a table', () => {
  for (const statement of [
    'ALTER TABLE lots RENAME COLUMN note TO notes;',
    'ALTER TABLE lots RENAME TO properties;',
    'ALTER TABLE lots DROP COLUMN note;',
    'DROP TABLE lots;',
  ]) {
    expect(migrationProblems(NEW_MIGRATION, statement)).toStrictEqual([
      expect.stringContaining('has no recorded fingerprint'),
      expect.stringContaining('renames or drops'),
    ]);
  }
});

test('asks to record a new migration and lets additions and index changes through', () => {
  for (const statement of [
    'ALTER TABLE lots ADD COLUMN notes TEXT;',
    'DROP INDEX lots_by_group;',
  ]) {
    expect(migrationProblems(NEW_MIGRATION, statement)).toStrictEqual([
      expect.stringContaining('has no recorded fingerprint'),
    ]);
  }
  expect(migrationProblems('source/notes.ts', 'DROP TABLE lots;')).toStrictEqual([]);
});

test('refuses a change to a migration production already applied', () => {
  const text = readFileSync(join(repositoryRoot(), APPLIED_MIGRATION), 'utf8');
  expect(migrationProblems(APPLIED_MIGRATION, text)).toStrictEqual([]);
  expect(migrationProblems(APPLIED_MIGRATION, `${text}\nDROP INDEX lots_by_group;`)).toStrictEqual([
    expect.stringContaining('changed after production applied it'),
  ]);
});

test('records every migration in the folder and no migration that is gone', () => {
  const fileNames = readdirSync(join(repositoryRoot(), 'migrations')).filter((fileName) =>
    fileName.endsWith('.sql'),
  );
  expect(Object.keys(appliedMigrationFingerprints)).toStrictEqual(fileNames.toSorted());
});
