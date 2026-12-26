import type { Ports } from '#source/application/ports';
import type { Person, PurchaseGroup } from '#source/application/stored-records';
import type { QueryCounter } from '#tests/support/counted-database';
import { countedDatabase } from '#tests/support/counted-database';
import { importLots, ownerGroup } from '#tests/support/lot-setup';
import { numberedLots, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

export async function countedGroup(lotCount: number): Promise<CountedGroup> {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const setup = await ownerGroup(testPorts(database));
  await importLots(setup.ports, setup.owner, setup.group.id, {
    lots: numberedLots(lotCount),
    origin: 'list.csv',
  });
  return { ...setup, counter };
}

type CountedGroup = { counter: QueryCounter; group: PurchaseGroup; owner: Person; ports: Ports };
