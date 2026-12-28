import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  backupKeys,
  DATABASE_NAME,
  databaseIdFrom,
  fieldOf,
  isMissingCloudflareCredentials,
  MISSING_DAILY_RUN_QUERY,
  missingDailyRunCountFrom,
  restorePointFrom,
  wranglerConfigurationFrom,
} from '#source/checks/deployment';
import { ActivityKind } from '#source/domain/activity';
import { auctionInstant, DAILY_RUN_CLOCK_TIME } from '#source/domain/calendar';
import { repositoryRoot } from '#tests/repository-root';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const SAMPLE_DATE = '2026-12-13';

test('asks for both Cloudflare credentials', () => {
  expect(isMissingCloudflareCredentials({})).toBe(true);
  expect(isMissingCloudflareCredentials({ CLOUDFLARE_API_TOKEN: 'token' })).toBe(true);
  expect(
    isMissingCloudflareCredentials({
      CLOUDFLARE_ACCOUNT_ID: 'account',
      CLOUDFLARE_API_TOKEN: 'token',
    }),
  ).toBe(false);
});

test('finds the knockdown database in the wrangler list', () => {
  expect(DATABASE_NAME).toBe('knockdown');
  expect(
    databaseIdFrom(
      JSON.stringify([
        null,
        { name: 'other', uuid: '1' },
        { name: 'knockdown', uuid: 'database-uuid' },
      ]),
    ),
  ).toBe('database-uuid');
  expect(databaseIdFrom(JSON.stringify([{ name: 'other', uuid: '1' }]))).toBeNull();
  expect(databaseIdFrom(JSON.stringify({ name: 'knockdown' }))).toBeNull();
});

test('keeps the dashboard variables on a deploy and the production database out of the Previews', () => {
  const configuration = wranglerConfiguration();
  expect(configuration).toMatchObject({
    d1_databases: [{ binding: 'DATABASE', database_name: DATABASE_NAME }],
    keep_vars: true,
    previews: { vars: { AUTHENTICATION_MODE: 'access' } },
    vars: { AUTHENTICATION_MODE: 'access' },
  });
  expect(fieldOf(configuration, 'previews')).not.toHaveProperty('d1_databases');
});

test('applies the migrations before the deploy', () => {
  const manifestPath = join(repositoryRoot(), 'package.json');
  const manifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
  expect(fieldOf(manifest, 'scripts')).toMatchObject({
    deploy: `wrangler d1 migrations apply ${DATABASE_NAME} --remote && wrangler deploy`,
  });
});

test('reads the restore point the restore script takes', () => {
  expect(restorePointFrom(['--bookmark=00000085-0000024c'])).toBe('--bookmark=00000085-0000024c');
  expect(restorePointFrom(['--timestamp=2026-12-13T10:00:00Z'])).toBe(
    '--timestamp=2026-12-13T10:00:00Z',
  );
  expect(restorePointFrom(['--bookmark='])).toBeNull();
  expect(restorePointFrom([])).toBeNull();
});

test('runs the daily job at the time the interface names', () => {
  const runTime = new Date(auctionInstant(SAMPLE_DATE, DAILY_RUN_CLOCK_TIME));
  expect(wranglerConfiguration()).toMatchObject({
    triggers: { crons: [`0 ${String(runTime.getUTCHours())} * * *`] },
  });
});

test('keeps eight weekly backups and one for each month', () => {
  expect(backupKeys(new Date('2026-12-13T06:00:00Z'))).toStrictEqual([
    'weekly/week-3.sql.gz',
    'monthly/month-12.sql.gz',
  ]);
  expect(backupKeys(new Date('2026-12-20T06:00:00Z'))).toStrictEqual([
    'weekly/week-4.sql.gz',
    'monthly/month-12.sql.gz',
  ]);
});

const OWNER_EMAIL = 'owner@example.test';
const MISSING_COUNT = 2;

test('counts the groups without a daily run today on the real schema', async () => {
  const database = sqliteDatabase();
  const ports = testPorts(database);
  const { group } = await groupWithPeople(ports, [OWNER_EMAIL]);
  const missingCount = async (): Promise<unknown> => {
    const row = await database.prepare(MISSING_DAILY_RUN_QUERY).first();
    return row?.missing_count;
  };
  await expect(missingCount()).resolves.toBe(1);
  await ports.activities.add({
    createdAt: new Date().toISOString(),
    createdBy: null,
    detail: {},
    groupId: group.id,
    isAutomatic: true,
    kind: ActivityKind.DAILY_RUN,
    opportunityId: null,
  });
  await expect(missingCount()).resolves.toBe(0);
});

test('reads the count wrangler answers and refuses any other answer', () => {
  expect(
    missingDailyRunCountFrom(
      `[{"results":[{"missing_count":${String(MISSING_COUNT)}}],"success":true}]`,
    ),
  ).toBe(MISSING_COUNT);
  expect(() => missingDailyRunCountFrom('[{"results":[],"success":true}]')).toThrow(TypeError);
});

function wranglerConfiguration(): unknown {
  const configurationPath = join(repositoryRoot(), 'wrangler.jsonc');
  return wranglerConfigurationFrom(readFileSync(configurationPath, 'utf8'));
}
