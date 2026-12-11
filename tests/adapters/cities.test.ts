import { expect, test } from 'vitest';
import { loadCities } from '#source/adapters/places/cities.ts';

const FAILED_STATUS = 500;

test('loads the cities of a state from the next provider when one fails', async () => {
  const asked: string[] = [];
  const cities = await loadCities('SE', async (url) => {
    asked.push(new URL(url).host);
    return asked.length === 1
      ? Response.json({}, { status: FAILED_STATUS })
      : Response.json([{ nome: 'NOSSA SENHORA DO SOCORRO' }, { nome: 'ARACAJU' }, { codigo: '1' }]);
  });
  expect(asked).toEqual(['servicodados.ibge.gov.br', 'brasilapi.com.br']);
  expect(cities).toEqual(['Aracaju', 'Nossa Senhora do Socorro']);
});

test('gives up with no cities when no provider answers a list', async () => {
  const cities = await loadCities('SE', async (url) =>
    new URL(url).host === 'brasilapi.com.br'
      ? Response.json({ nome: 'Aracaju' })
      : Response.json('x'),
  );
  expect(cities).toEqual([]);
});
