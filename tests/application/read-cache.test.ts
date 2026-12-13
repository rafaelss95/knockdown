import { expect, test } from 'vitest';
import { readCachedPorts } from '#source/application/read-cache';
import { countedDatabase, queriesOf } from '#tests/support/counted-database';
import { ownerGroup } from '#tests/support/lot-setup';
import { testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const NEW_NAME = 'Renamed group';

test('reads a record once until the request writes, and then reads it again', async () => {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const { group, owner } = await ownerGroup(testPorts(database));
  const ports = readCachedPorts(testPorts(database));
  const twice = await queriesOf(counter, async () => {
    await ports.groups.find(group.id);
    await ports.groups.find(group.id);
  });
  expect(twice).toBe(1);
  await ports.groups.rename(group.id, NEW_NAME, { at: ports.clock(), by: owner.id });
  await expect(ports.groups.find(group.id)).resolves.toMatchObject({ name: NEW_NAME });
});
