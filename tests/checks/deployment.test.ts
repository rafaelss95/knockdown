import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  backupKeys,
  DATABASE_NAME,
  databaseIdFrom,
  deployConfiguration,
  deploySettings,
  MISSING_DAILY_RUN_QUERY,
  missingDailyRunCountFrom,
  restorePointFrom,
} from '#source/checks/deployment';
import { ActivityKind } from '#source/domain/activity';
import { auctionInstant, DAILY_RUN_CLOCK_TIME } from '#source/domain/calendar';
import { repositoryRoot } from '#tests/repository-root';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const SAMPLE_DATE = '2026-12-13';

test('skips the deploy until both Cloudflare secrets exist', () => {
  expect(deploySettings({})).toBeNull();
  expect(deploySettings({ CLOUDFLARE_API_TOKEN: 'token' })).toBeNull();
  expect(
    deploySettings({
      ACCESS_AUDIENCE: 'audience',
      CLOUDFLARE_ACCOUNT_ID: 'account',
      CLOUDFLARE_API_TOKEN: 'token',
    }),
  ).toStrictEqual({ accessAdministrators: '', accessAudience: 'audience', accessTeamDomain: '' });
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

test('writes the deploy configuration with the database and the Access variables, and without a second build', () => {
  const configuration: unknown = JSON.parse(
    deployConfiguration(
      '{ "build": { "command": "pnpm run build" }, "name": "knockdown", "vars": { "APPLICATION_URL": "https://knockdown.example.test", "AUTHENTICATION_MODE": "development", "DIGEST_SENDER": "knockdown@example.test" } }',
      'database-uuid',
      {
        accessAdministrators: 'owner@example.test',
        accessAudience: 'audience',
        accessTeamDomain: 'https://team.cloudflareaccess.com',
      },
    ),
  );
  expect(configuration).toStrictEqual({
    d1_databases: [
      {
        binding: 'DATABASE',
        database_id: 'database-uuid',
        database_name: 'knockdown',
        migrations_dir: 'migrations',
      },
    ],
    name: 'knockdown',
    vars: {
      ACCESS_ADMINISTRATORS: 'owner@example.test',
      ACCESS_AUDIENCE: 'audience',
      ACCESS_TEAM_DOMAIN: 'https://team.cloudflareaccess.com',
      APPLICATION_URL: 'https://knockdown.example.test',
      AUTHENTICATION_MODE: 'access',
      DIGEST_SENDER: 'knockdown@example.test',
    },
  });
  expect(() =>
    deployConfiguration('[]', 'id', {
      accessAdministrators: '',
      accessAudience: '',
      accessTeamDomain: '',
    }),
  ).not.toThrow();
  expect(() =>
    deployConfiguration('null', 'id', {
      accessAdministrators: '',
      accessAudience: '',
      accessTeamDomain: '',
    }),
  ).toThrow(TypeError);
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
  const configurationPath = join(repositoryRoot(), 'wrangler.json');
  const configuration: unknown = JSON.parse(readFileSync(configurationPath, 'utf8'));
  const runTime = new Date(auctionInstant(SAMPLE_DATE, DAILY_RUN_CLOCK_TIME));
  expect(configuration).toMatchObject({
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
