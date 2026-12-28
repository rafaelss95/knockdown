import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  restoreCheckConfiguration,
  restoreProblems,
  rowCountQuery,
  rowCountsFrom,
  tableNamesFrom,
  TABLE_NAMES_QUERY,
  totalRowCount,
} from '#source/checks/backup-check';
import { repositoryRoot } from '#tests/repository-root';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const DATABASE_ID = '00000000-0000-0000-0000-000000000001';
const PEOPLE_COUNT = 2;
const ACTIVITY_COUNT = 5;
const LATER_ACTIVITY_COUNT = 7;

test('counts the rows of every table of the real schema', async () => {
  const database = sqliteDatabase();
  await groupWithPeople(testPorts(database), ['owner@example.test', 'partner@example.test']);
  const tables = await database.prepare(TABLE_NAMES_QUERY).all();
  const tableNames = tableNamesFrom(JSON.stringify([{ results: tables.results }]));
  expect(tableNames).toContain('people');
  expect(tableNames.some((name) => name.startsWith('sqlite_'))).toBe(false);
  const counts = await database.prepare(rowCountQuery(tableNames)).all();
  const rowCounts = rowCountsFrom(JSON.stringify([{ results: counts.results }]));
  expect(rowCounts.get('people')).toBe(PEOPLE_COUNT);
  expect(totalRowCount(rowCounts)).toBeGreaterThan(PEOPLE_COUNT);
});

test('accepts a restore between the counts before and after the export, and names the rest', () => {
  const before = new Map([
    ['activities', ACTIVITY_COUNT],
    ['people', PEOPLE_COUNT],
  ]);
  const after = new Map([
    ['activities', LATER_ACTIVITY_COUNT],
    ['people', PEOPLE_COUNT],
  ]);
  expect(restoreProblems({ after, before, restored: after })).toStrictEqual([]);
  expect(
    restoreProblems({ after, before, restored: new Map([['activities', ACTIVITY_COUNT]]) }),
  ).toStrictEqual(['people is missing from the restored database']);
  expect(
    restoreProblems({
      after,
      before,
      restored: new Map([
        ['activities', ACTIVITY_COUNT],
        ['people', PEOPLE_COUNT - 1],
      ]),
    }),
  ).toStrictEqual([
    `people has ${String(PEOPLE_COUNT - 1)} rows restored, outside the ${String(PEOPLE_COUNT)} to ${String(PEOPLE_COUNT)} production had`,
  ]);
});

test('writes a configuration that points only at the restore check database', () => {
  const baseText = readFileSync(join(repositoryRoot(), 'wrangler.jsonc'), 'utf8');
  const configuration: unknown = JSON.parse(restoreCheckConfiguration(baseText, DATABASE_ID));
  expect(configuration).toMatchObject({
    d1_databases: [
      {
        binding: 'RESTORE_CHECK',
        database_id: DATABASE_ID,
        database_name: 'knockdown-restore-check',
      },
    ],
    name: 'knockdown-restore-check',
  });
});
