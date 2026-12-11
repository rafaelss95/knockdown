import { expect, test } from 'vitest';
import { loadCities } from '#source/adapters/places/cities';

const FAILED_STATUS = 500;

test('loads the cities of a state from the next provider when one fails', async () => {
  const asked: string[] = [];
  const cities = await loadCities('TO', async (url) => {
    asked.push(new URL(url).host);
    return asked.length === 1
      ? Response.json({}, { status: FAILED_STATUS })
      : Response.json([{ nome: 'CIDADE VIZINHA' }, { nome: 'CIDADE EXEMPLO' }, { codigo: '1' }]);
  });
  expect(asked).toEqual(['servicodados.ibge.gov.br', 'brasilapi.com.br']);
  expect(cities).toEqual(['Cidade Exemplo', 'Cidade Vizinha']);
});

test('gives up with no cities when no provider answers a list', async () => {
  const cities = await loadCities('TO', async (url) =>
    new URL(url).host === 'brasilapi.com.br'
      ? Response.json({ nome: 'Cidade Exemplo' })
      : Response.json('x'),
  );
  expect(cities).toEqual([]);
});
