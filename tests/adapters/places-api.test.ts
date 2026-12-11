import { expect, test, vi } from 'vitest';
import { placeLookup, unreachablePlaces } from '#source/adapters/places/place-lookup.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import { emptyAssumptions } from '#source/application/assumptions.ts';
import { createOpportunity } from '#source/application/opportunities.ts';
import { saveAssumptions, signIn } from '#source/application/people.ts';
import { groupNeighborhoods, postalAddress, stateCities } from '#source/application/places.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports.ts';

const CITY_PRICE_IN_CENTS = 250_000;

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

test('suggests the neighborhoods of a city from the lots and the prices of the group', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('the group needs an owner');
  }
  const links = { noticeLink: '', propertyRecordLink: '' };
  await createOpportunity(ports, owner, group.id, sampleLot({ neighborhood: 'Jabotiana' }), links);
  await createOpportunity(
    ports,
    owner,
    group.id,
    sampleLot({ city: 'Lagarto', neighborhood: 'Centro', sourceIdentifier: 'other-city' }),
    links,
  );
  await saveAssumptions(ports, owner, group.id, {
    ...emptyAssumptions(),
    cityPrices: [
      {
        city: 'Aracaju',
        neighborhood: 'Atalaia',
        pricePerSquareMeterInCents: CITY_PRICE_IN_CENTS,
        state: 'SE',
      },
      { city: 'Aracaju', neighborhood: '', pricePerSquareMeterInCents: 1, state: 'SE' },
    ],
  });
  const place = { city: 'Aracaju', state: 'se' };
  await expect(groupNeighborhoods(ports, owner, group.id, place)).resolves.toEqual([
    'Atalaia',
    'Jabotiana',
  ]);
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: 'Lagarto', state: 'SE' }),
  ).resolves.toEqual(['Centro']);
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: 'Aracaju', state: 'XX' }),
  ).rejects.toEqual(new ValidationError(['state']));
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: '  ', state: 'SE' }),
  ).rejects.toEqual(new ValidationError(['city']));
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(groupNeighborhoods(ports, stranger, group.id, place)).rejects.toThrow(
    AbsentResourceError,
  );
});
