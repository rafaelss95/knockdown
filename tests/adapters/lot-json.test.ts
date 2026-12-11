import { expect, test } from 'vitest';
import { assumptionsFromJson, lotFromJson } from '#source/adapters/database/lot-json';
import { sampleLot } from '#tests/support/ports';

const PRICE_PER_SQUARE_METER_IN_CENTS = 500_000;

test('reads the neighborhood of a lot saved before the rename', () => {
  const { neighborhood, ...saved } = sampleLot({ neighborhood: 'Centro' });
  expect(neighborhood).toBe('Centro');
  expect(lotFromJson(JSON.stringify({ ...saved, district: 'Aurora' })).neighborhood).toBe('Aurora');
  expect(lotFromJson(JSON.stringify(sampleLot({ neighborhood: 'Centro' }))).neighborhood).toBe(
    'Centro',
  );
});

test('reads the neighborhood of a city price saved before the rename', () => {
  const price = {
    city: 'Cidade Exemplo',
    pricePerSquareMeterInCents: PRICE_PER_SQUARE_METER_IN_CENTS,
  };
  const assumptions = assumptionsFromJson(
    JSON.stringify({
      cityPrices: [
        { ...price, district: 'Aurora', state: 'TO' },
        { ...price, neighborhood: 'Centro', state: 'TO' },
        { ...price, state: 'TO' },
      ],
    }),
  );
  expect(assumptions.cityPrices.map((entry) => entry.neighborhood)).toEqual([
    'Aurora',
    'Centro',
    '',
  ]);
});
