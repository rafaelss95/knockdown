import { expect, test } from 'vitest';
import { assumptionsFromJson, lotFromJson } from '#source/adapters/database/lot-json.ts';
import { sampleLot } from '#tests/support/ports.ts';

const PRICE_PER_SQUARE_METER_IN_CENTS = 500_000;

test('reads the neighborhood of a lot saved before the rename', () => {
  const { neighborhood, ...saved } = sampleLot({ neighborhood: 'Centro' });
  expect(neighborhood).toBe('Centro');
  expect(lotFromJson(JSON.stringify({ ...saved, district: 'Atalaia' })).neighborhood).toBe(
    'Atalaia',
  );
  expect(lotFromJson(JSON.stringify(sampleLot({ neighborhood: 'Centro' }))).neighborhood).toBe(
    'Centro',
  );
});

test('reads the neighborhood of a city price saved before the rename', () => {
  const price = { city: 'Aracaju', pricePerSquareMeterInCents: PRICE_PER_SQUARE_METER_IN_CENTS };
  const assumptions = assumptionsFromJson(
    JSON.stringify({
      cityPrices: [
        { ...price, district: 'Atalaia', state: 'SE' },
        { ...price, neighborhood: 'Centro', state: 'SE' },
        { ...price, state: 'SE' },
      ],
    }),
  );
  expect(assumptions.cityPrices.map((entry) => entry.neighborhood)).toEqual([
    'Atalaia',
    'Centro',
    '',
  ]);
});
