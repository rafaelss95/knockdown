import { expect, test } from 'vitest';
import { assumptionsFromJson, lotFromJson } from '#source/adapters/database/lot-json';
import { OTHER_NEIGHBORHOOD, SAMPLE_CITY } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

test('reads the neighborhood of a lot saved before the rename', () => {
  const inCenter = sampleLot({ neighborhood: 'Centro' });
  const { neighborhood, ...saved } = inCenter;
  expect(neighborhood).toBe('Centro');
  expect(lotFromJson(JSON.stringify({ ...saved, district: OTHER_NEIGHBORHOOD })).neighborhood).toBe(
    OTHER_NEIGHBORHOOD,
  );
  expect(lotFromJson(JSON.stringify(inCenter)).neighborhood).toBe('Centro');
});

test('reads the neighborhood of a city price saved before the rename', () => {
  const price = { city: SAMPLE_CITY, pricePerSquareMeterInCents: 500_000 };
  const assumptions = assumptionsFromJson(
    JSON.stringify({
      cityPrices: [
        { ...price, district: OTHER_NEIGHBORHOOD, state: 'TO' },
        { ...price, neighborhood: 'Centro', state: 'TO' },
        { ...price, state: 'TO' },
      ],
    }),
  );
  expect(assumptions.cityPrices.map((entry) => entry.neighborhood)).toStrictEqual([
    OTHER_NEIGHBORHOOD,
    'Centro',
    '',
  ]);
});
