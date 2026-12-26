import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import {
  addComparable,
  removeComparable,
  useComparablePrice,
} from '#source/application/comparables';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { ComparableProblem, ComparableReach } from '#source/domain/comparable';
import { EvidenceClass } from '#source/domain/evidence';
import { importedSampleLot, ownerGroup } from '#tests/support/lot-setup';
import { recentActivities } from '#tests/support/recent-activities';
import { required } from '#tests/support/required';

const HIGH_PRICE_IN_CENTS = 36_000_000;
const MIDDLE_PRICE_IN_CENTS = 30_000_000;
const LOW_PRICE_IN_CENTS = 24_000_000;
const SUGGESTED_PRICE_IN_CENTS = 22_500_000;
const LOT_AREA_IN_SQUARE_DECIMETERS = 5000;
const LISTING_AREA_IN_SQUARE_DECIMETERS = 6000;
const FEED_LENGTH = 10;
const LISTING_COUNT = 3;

async function lotWithArea(area: number | null): Promise<LotSetup> {
  const { group, owner, ports } = await ownerGroup();
  const opportunity = await importedSampleLot(ports, owner, group.id, {
    privateAreaInSquareDecimeters: area,
    totalAreaInSquareDecimeters: area,
  });
  return { groupId: group.id, opportunityId: opportunity.id, owner, ports };
}

function listing(priceInCents: number): Parameters<typeof addComparable>[3] {
  return {
    areaInSquareDecimeters: LISTING_AREA_IN_SQUARE_DECIMETERS,
    link: ' https://www.olx.com.br/anuncio/1 ',
    observedOn: '2026-12-09',
    priceInCents,
    reach: ComparableReach.STREET,
  };
}

test('records listings, suggests a sale price, and uses it as a hypothesis', async () => {
  const { groupId, opportunityId, owner, ports } = await lotWithArea(LOT_AREA_IN_SQUARE_DECIMETERS);
  for (const price of [HIGH_PRICE_IN_CENTS, MIDDLE_PRICE_IN_CENTS, LOW_PRICE_IN_CENTS]) {
    await addComparable(ports, owner, opportunityId, listing(price));
  }
  const view = await showLot(ports, owner, opportunityId);
  expect(view.comparables).toHaveLength(LISTING_COUNT);
  expect(view.comparables[0]?.comparable.link).toBe('https://www.olx.com.br/anuncio/1');
  expect(view.comparableSummary?.suggestedSalePriceInCents).toBe(SUGGESTED_PRICE_IN_CENTS);
  await useComparablePrice(ports, owner, opportunityId);
  const priced = await showLot(ports, owner, opportunityId);
  expect(priced.analysis.scenario).toMatchObject({
    salePriceEvidence: {
      evidenceClass: EvidenceClass.HYPOTHESIS,
      source: 'Mediana de 3 anúncios comparáveis por m², menos 10% de negociação',
    },
    salePriceInCents: SUGGESTED_PRICE_IN_CENTS,
  });
  const [first] = priced.comparables;
  await removeComparable(ports, owner, opportunityId, required(first?.id));
  await removeComparable(ports, owner, opportunityId, 'missing');
  const after = await showLot(ports, owner, opportunityId);
  expect(after.comparables).toHaveLength(LISTING_COUNT - 1);
  const activities = await recentActivities(ports, groupId, FEED_LENGTH);
  expect(activities.map((activity) => activity.kind)).toContain(ActivityKind.COMPARABLE_REMOVED);
  await expect(
    addComparable(ports, owner, opportunityId, { ...listing(0), link: 'olx' }),
  ).rejects.toThrow(new ValidationError([ComparableProblem.LINK, ComparableProblem.PRICE]));
});

test('refuses to suggest a price without listings or without the lot area', async () => {
  const { opportunityId, owner, ports } = await lotWithArea(null);
  await expect(useComparablePrice(ports, owner, opportunityId)).rejects.toThrow(
    new ValidationError([ComparableProblem.AREA]),
  );
  await addComparable(ports, owner, opportunityId, listing(MIDDLE_PRICE_IN_CENTS));
  await expect(useComparablePrice(ports, owner, opportunityId)).rejects.toThrow(
    new ValidationError([ComparableProblem.AREA]),
  );
});

type LotSetup = { groupId: string; opportunityId: string; owner: Person; ports: Ports };
