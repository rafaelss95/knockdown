import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  backupKeys,
  databaseIdFrom,
  databaseName,
  deployConfiguration,
  deploySettings,
  restorePointFrom,
} from '#source/checks/deployment';
import { stripJsonComments } from '#source/checks/oxlint-rules';
import {
  auctionInstant,
  DAILY_RUN_CLOCK_TIME,
  DAILY_RUN_HOUR_IN_UTC,
} from '#source/domain/calendar';
import { repositoryRoot } from '#tests/repository-root';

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
  ).toEqual({ accessAudience: 'audience', accessTeamDomain: '' });
});

test('finds the knockdown database in the wrangler list', () => {
  expect(databaseName()).toBe('knockdown');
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
      '{ "build": { "command": "npm run build" }, "name": "knockdown", "vars": { "APPLICATION_URL": "https://knockdown.example.test", "AUTHENTICATION_MODE": "development", "DIGEST_SENDER": "knockdown@example.test" } }',
      'database-uuid',
      { accessAudience: 'audience', accessTeamDomain: 'https://team.cloudflareaccess.com' },
    ),
  );
  expect(configuration).toEqual({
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
      ACCESS_AUDIENCE: 'audience',
      ACCESS_TEAM_DOMAIN: 'https://team.cloudflareaccess.com',
      APPLICATION_URL: 'https://knockdown.example.test',
      AUTHENTICATION_MODE: 'access',
      DIGEST_SENDER: 'knockdown@example.test',
    },
  });
  expect(() =>
    deployConfiguration('[]', 'id', { accessAudience: '', accessTeamDomain: '' }),
  ).not.toThrow();
  expect(() =>
    deployConfiguration('null', 'id', { accessAudience: '', accessTeamDomain: '' }),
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
  const configuration: unknown = JSON.parse(
    stripJsonComments(readFileSync(join(repositoryRoot(), 'wrangler.json'), 'utf8')),
  );
  expect(configuration).toMatchObject({
    triggers: { crons: [`0 ${String(DAILY_RUN_HOUR_IN_UTC)} * * *`] },
  });
  const runTime = new Date(auctionInstant(SAMPLE_DATE, DAILY_RUN_CLOCK_TIME));
  expect(runTime.getUTCHours()).toBe(DAILY_RUN_HOUR_IN_UTC);
});

test('keeps eight weekly backups and one for each month', () => {
  expect(backupKeys(new Date('2026-12-13T06:00:00Z'))).toEqual([
    'weekly/week-3.sql.gz',
    'monthly/month-12.sql.gz',
  ]);
  expect(backupKeys(new Date('2026-12-20T06:00:00Z'))).toEqual([
    'weekly/week-4.sql.gz',
    'monthly/month-12.sql.gz',
  ]);
});
