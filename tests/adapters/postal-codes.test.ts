import { expect, test } from 'vitest';
import { lookUpPostalCode } from '#source/adapters/places/postal-codes';
import { sampleCity } from '#tests/support/fake';

const MISSING_STATUS = 404;

test('asks the next provider until one returns a whole address', async () => {
  const asked: string[] = [];
  const answers: (() => Response)[] = [
    () => Response.json({ erro: 'true' }),
    () => {
      throw new TypeError('offline');
    },
    () =>
      Response.json({
        bairro: 'Centro',
        localidade: sampleCity,
        logradouro: 'Rua Nova',
        uf: 'to',
      }),
  ];
  const address = await lookUpPostalCode('49000000', async (url) => {
    asked.push(new URL(url).host);
    const answer = answers.shift() ?? (() => Response.json({}));
    return answer();
  });
  expect(asked).toEqual(['viacep.com.br', 'brasilapi.com.br', 'opencep.com']);
  expect(address).toEqual({
    city: sampleCity,
    neighborhood: 'Centro',
    state: 'TO',
    street: 'Rua Nova',
  });
});

test('gives up without an error when no provider returns an address', async () => {
  const asked: string[] = [];
  const address = await lookUpPostalCode('49000000', async (url) => {
    asked.push(new URL(url).host);
    return asked.includes('brasilapi.com.br')
      ? Response.json({}, { status: MISSING_STATUS })
      : Response.json('texto');
  });
  expect(asked).toEqual([
    'viacep.com.br',
    'brasilapi.com.br',
    'opencep.com',
    'cep.awesomeapi.com.br',
  ]);
  expect(address).toBeNull();
});
