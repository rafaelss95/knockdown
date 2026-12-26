import { expect, test } from 'vitest';
import { loadCities } from '#source/adapters/places/cities';
import { required } from '#tests/support/required';

const FAILED_STATUS = 500;

test('loads the cities of a state from the next provider when one fails', async () => {
  const asked: string[] = [];
  const answers = [
    Response.json({}, { status: FAILED_STATUS }),
    Response.json([{ nome: 'CIDADE VIZINHA' }, { nome: 'CIDADE EXEMPLO' }, { codigo: '1' }]),
  ];
  const cities = await loadCities('TO', (url) => {
    asked.push(new URL(url).host);
    return Promise.resolve(required(answers.shift()));
  });
  expect(asked).toStrictEqual(['servicodados.ibge.gov.br', 'brasilapi.com.br']);
  expect(cities).toStrictEqual(['Cidade Exemplo', 'Cidade Vizinha']);
});

test('gives up with no cities when no provider answers a list', async () => {
  const answers = [Response.json('x'), Response.json({ nome: 'Cidade Exemplo' })];
  const cities = await loadCities('TO', () => Promise.resolve(required(answers.shift())));
  expect(cities).toStrictEqual([]);
});
