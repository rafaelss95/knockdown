import { expect, test } from 'vitest';
import type { Lot } from '#source/domain/lot';
import { neighborhoodBenchmarks } from '#source/domain/neighborhood';
import { OTHER_NEIGHBORHOOD } from '#tests/support/fake';
import { importLots, ownerGroup } from '#tests/support/lot-setup';
import { sampleLot, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const COMPARED_LOT_COUNT = 3;
const RENAME_TO_OLD_KEY =
  "UPDATE opportunities SET lot = json_remove(json_set(lot, '$.district', json_extract(lot, '$.neighborhood')), '$.neighborhood') WHERE source_identifier = ?";

test('compares neighborhoods from the priced lots exactly as from the whole lots', async () => {
  const database = sqliteDatabase();
  const ports = testPorts(database);
  const { group, owner } = await ownerGroup(ports);
  const lots = [
    sampleLot({ sourceIdentifier: 'full' }),
    sampleLot({ appraisalValueInCents: 9_000_000, sourceIdentifier: 'lower' }),
    sampleLot({
      privateAreaInSquareDecimeters: null,
      sourceIdentifier: 'total-area',
      totalAreaInSquareDecimeters: 6000,
    }),
    sampleLot({ appraisalValueInCents: null, sourceIdentifier: 'no-appraisal' }),
    sampleLot({ neighborhood: OTHER_NEIGHBORHOOD, sourceIdentifier: 'renamed' }),
  ] as const satisfies ReadonlyArray<Lot>;
  await importLots(ports, owner, group.id, { lots, origin: 'list.csv' });
  await database.prepare(RENAME_TO_OLD_KEY).bind('renamed').run();
  const opportunities = await ports.opportunities.forGroup(group.id);
  const whole = neighborhoodBenchmarks(opportunities.map((opportunity) => opportunity.lot));
  const priced = neighborhoodBenchmarks(await ports.opportunities.pricedLots(group.id));
  expect(priced).toStrictEqual(whole);
  expect([...priced.values()].map((benchmark) => benchmark.lotCount)).toContain(COMPARED_LOT_COUNT);
});
