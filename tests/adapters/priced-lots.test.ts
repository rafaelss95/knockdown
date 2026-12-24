import { expect, test } from 'vitest';
import type { Lot } from '#source/domain/lot';
import { importLots } from '#source/application/list-import';
import { neighborhoodBenchmarks } from '#source/domain/neighborhood';
import { otherNeighborhood } from '#tests/support/fake';
import { ownerGroup } from '#tests/support/lot-setup';
import { sampleLot, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const COMPARED_LOT_COUNT = 3;
const LOWER_APPRAISAL_IN_CENTS = 9_000_000;
const TOTAL_AREA_IN_SQUARE_DECIMETERS = 6000;
const RENAME_TO_OLD_KEY =
  "UPDATE opportunities SET lot = json_remove(json_set(lot, '$.district', json_extract(lot, '$.neighborhood')), '$.neighborhood') WHERE source_identifier = ?";

test('compares neighborhoods from the priced lots exactly as from the whole lots', async () => {
  const database = sqliteDatabase();
  const ports = testPorts(database);
  const { group, owner } = await ownerGroup(ports);
  const lots: readonly Lot[] = [
    sampleLot({ sourceIdentifier: 'full' }),
    sampleLot({ appraisalValueInCents: LOWER_APPRAISAL_IN_CENTS, sourceIdentifier: 'lower' }),
    sampleLot({
      privateAreaInSquareDecimeters: null,
      sourceIdentifier: 'total-area',
      totalAreaInSquareDecimeters: TOTAL_AREA_IN_SQUARE_DECIMETERS,
    }),
    sampleLot({ appraisalValueInCents: null, sourceIdentifier: 'no-appraisal' }),
    sampleLot({ neighborhood: otherNeighborhood, sourceIdentifier: 'renamed' }),
  ];
  await importLots(ports, owner, group.id, lots, 'list.csv');
  await database.prepare(RENAME_TO_OLD_KEY).bind('renamed').run();
  const opportunities = await ports.opportunities.forGroup(group.id);
  const whole = neighborhoodBenchmarks(opportunities.map((opportunity) => opportunity.lot));
  const priced = neighborhoodBenchmarks(await ports.opportunities.pricedLots(group.id));
  expect(priced).toEqual(whole);
  expect([...priced.values()].map((benchmark) => benchmark.lotCount)).toContain(COMPARED_LOT_COUNT);
});
