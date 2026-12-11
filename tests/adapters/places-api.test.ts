import { expect, test, vi } from 'vitest';
import { placeLookup, unreachablePlaces } from '#source/adapters/places/place-lookup.ts';
import { postalAddress, stateCities } from '#source/application/places.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { testPorts } from '#tests/support/ports.ts';

test('looks up a CEP and the cities of a state through the providers', async () => {
  const fetcher = vi.fn<typeof fetch>(async (input) =>
    String(input).includes('viacep')
      ? Response.json({ bairro: 'Centro', localidade: 'Aracaju', logradouro: 'Rua A', uf: 'se' })
      : Response.json([{ nome: 'Aracaju' }]),
  );
  const places = placeLookup(fetcher);
  await expect(places.address('49000000')).resolves.toEqual({
    city: 'Aracaju',
    neighborhood: 'Centro',
    state: 'SE',
    street: 'Rua A',
  });
  await expect(places.cities('SE')).resolves.toEqual(['Aracaju']);
  await expect(unreachablePlaces().address('49000000')).resolves.toBeNull();
  await expect(unreachablePlaces().cities('SE')).resolves.toEqual([]);
});

test('checks the CEP and the state before asking the providers', async () => {
  const ports = {
    ...testPorts(),
    places: { address: async () => null, cities: async (state: string) => [state] },
  };
  await expect(postalAddress(ports, '49000-000')).resolves.toBeNull();
  await expect(postalAddress(ports, '4900')).rejects.toEqual(new ValidationError(['postal-code']));
  await expect(stateCities(ports, 'se')).resolves.toEqual(['SE']);
  await expect(stateCities(ports, 'XX')).rejects.toEqual(new ValidationError(['state']));
});
