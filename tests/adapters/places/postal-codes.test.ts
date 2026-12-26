import { expect, test } from 'vitest';
import { lookUpPostalCode } from '#source/adapters/places/postal-codes';
import { SAMPLE_CITY } from '#tests/support/fake';
import { required } from '#tests/support/required';

const MISSING_STATUS = 404;

test('asks the next provider until one returns a whole address', async () => {
  const asked: string[] = [];
  const answers: (() => Response)[] = [
    (): Response => Response.json({ erro: 'true' }),
    (): Response => {
      throw new TypeError('Offline.');
    },
    (): Response =>
      Response.json({
        bairro: 'Centro',
        localidade: SAMPLE_CITY,
        logradouro: 'Rua Nova',
        uf: 'to',
      }),
  ];
  const address = await lookUpPostalCode('49000000', (url) => {
    asked.push(new URL(url).host);
    const answer = required(answers.shift());
    return Promise.resolve(answer());
  });
  expect(asked).toStrictEqual(['viacep.com.br', 'brasilapi.com.br', 'opencep.com']);
  expect(address).toStrictEqual({
    city: SAMPLE_CITY,
    neighborhood: 'Centro',
    state: 'TO',
    street: 'Rua Nova',
  });
});

test('gives up without an error when no provider returns an address', async () => {
  const asked: string[] = [];
  const answers = [
    Response.json('texto'),
    Response.json({}, { status: MISSING_STATUS }),
    Response.json({}, { status: MISSING_STATUS }),
    Response.json({}, { status: MISSING_STATUS }),
  ];
  const address = await lookUpPostalCode('49000000', (url) => {
    asked.push(new URL(url).host);
    return Promise.resolve(required(answers.shift()));
  });
  expect(asked).toStrictEqual([
    'viacep.com.br',
    'brasilapi.com.br',
    'opencep.com',
    'cep.awesomeapi.com.br',
  ]);
  expect(address).toBeNull();
});
