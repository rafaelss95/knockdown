import { expect, test } from 'vitest';
import { TemplateItem } from '#source/application/cost-template';
import { saveAssumptions } from '#source/application/people';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { CostGroup } from '#source/domain/cost-line';
import { PropertyKind } from '#source/domain/lot';
import { importedLot, lineOf } from '#tests/support/assumed-lot';
import { groupAssumptions, RENOVATION_IN_CENTS } from '#tests/support/assumption-setup';
import { otherNeighborhood, sampleCity, sampleNeighborhood } from '#tests/support/fake';
import { ownerGroup } from '#tests/support/lot-setup';

const LOSING_SHARE_IN_BASIS_POINTS = 5000;
const PRICE_PER_SQUARE_METER_IN_CENTS = 250_000;
const NEIGHBORHOOD_PRICE_IN_CENTS = 200_000;
const RENOVATION_PER_SQUARE_METER_IN_CENTS = 30_000;
const URBAN_SALE_PRICE_IN_CENTS = 11_062_500;
const cityWidePrice = {
  city: sampleCity,
  neighborhood: '',
  pricePerSquareMeterInCents: PRICE_PER_SQUARE_METER_IN_CENTS,
  state: 'TO',
};

test('estimates the sale price and the renovation from the area of the lot', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      cityPrices: [
        {
          city: ` ${sampleCity.toLowerCase()} `,
          neighborhood: '',
          pricePerSquareMeterInCents: PRICE_PER_SQUARE_METER_IN_CENTS,
          state: 'to',
        },
      ],
      renovationPerSquareMeterInCents: RENOVATION_PER_SQUARE_METER_IN_CENTS,
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect({
    renovation: analysis.scenario.costLines.find((line) => line.group === CostGroup.RENOVATION)
      ?.amountInCents,
    salePrice: analysis.scenario.salePriceInCents,
  }).toStrictEqual({ renovation: 1_327_500, salePrice: URBAN_SALE_PRICE_IN_CENTS });
});

test('prices rural lots and parking spaces without the urban price per square meter', async () => {
  for (const kind of [PropertyKind.PARKING_SPACE, PropertyKind.RURAL]) {
    const { opportunityId, owner, ports } = await importedLot(
      groupAssumptions({
        cityPrices: [cityWidePrice],
        renovationPerSquareMeterInCents: RENOVATION_PER_SQUARE_METER_IN_CENTS,
      }),
      { kind },
    );
    const { analysis } = await showLot(ports, owner, opportunityId);
    expect(lineOf(analysis.scenario.costLines, TemplateItem.RENOVATION)?.amountInCents).toBe(
      RENOVATION_IN_CENTS,
    );
    expect(analysis.scenario.salePriceInCents).not.toBe(URBAN_SALE_PRICE_IN_CENTS);
  }
});

test('keeps the appraisal estimate when it is lower or the lot has no area', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      appraisalShareInBasisPoints: LOSING_SHARE_IN_BASIS_POINTS,
      cityPrices: [cityWidePrice],
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.scenario).toMatchObject({ salePriceInCents: 6_546_500 });
});

test('refuses a city price without a two-letter state', async () => {
  const { group, owner, ports } = await ownerGroup();
  await expect(
    saveAssumptions(
      ports,
      owner,
      group.id,
      groupAssumptions({
        cityPrices: [
          { city: sampleCity, neighborhood: '', pricePerSquareMeterInCents: 1, state: 'Tocantins' },
        ],
      }),
    ),
  ).rejects.toThrow(ValidationError);
});

test('prefers the price of the neighborhood of the lot over the price of its city', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      cityPrices: [
        cityWidePrice,
        { ...cityWidePrice, neighborhood: otherNeighborhood, pricePerSquareMeterInCents: 1 },
        {
          ...cityWidePrice,
          neighborhood: ` ${sampleNeighborhood.toLowerCase()} `,
          pricePerSquareMeterInCents: NEIGHBORHOOD_PRICE_IN_CENTS,
        },
      ],
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.scenario).toMatchObject({ salePriceInCents: 8_850_000 });
});

test('falls back to the price of the city when the neighborhood has none', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      cityPrices: [
        {
          city: sampleCity,
          neighborhood: otherNeighborhood,
          pricePerSquareMeterInCents: 1,
          state: 'TO',
        },
        cityWidePrice,
      ],
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.scenario).toMatchObject({ salePriceInCents: 11_062_500 });
});
