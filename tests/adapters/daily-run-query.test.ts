import { expect, test } from 'vitest';
import { missingDailyRunCountFrom, MISSING_DAILY_RUN_QUERY } from '#source/checks/deployment';
import { ActivityKind } from '#source/domain/activity';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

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
