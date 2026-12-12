import { expect, test, vi } from 'vitest';
import { placeLookup, unreachablePlaces } from '#source/adapters/places/place-lookup';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { emptyAssumptions } from '#source/application/assumptions';
import { createOpportunity } from '#source/application/opportunities';
import { saveAssumptions, signIn } from '#source/application/people';
import { groupNeighborhoods, postalAddress, stateCities } from '#source/application/places';
import { ValidationError } from '#source/application/validation-error';
import { coastCity, otherNeighborhood, sampleCity, sampleNeighborhood } from '#tests/support/fake';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const CITY_PRICE_IN_CENTS = 250_000;

test('looks up a CEP and the cities of a state through the providers', async () => {
  const fetcher = vi.fn<typeof fetch>(async (input) =>
    String(input).includes('viacep')
      ? Response.json({
          bairro: 'Centro',
          localidade: sampleCity,
          logradouro: 'Rua A',
          uf: 'to',
        })
      : Response.json([{ nome: sampleCity }]),
  );
  const places = placeLookup(fetcher);
  await expect(places.address('49000000')).resolves.toEqual({
    city: sampleCity,
    neighborhood: 'Centro',
    state: 'TO',
    street: 'Rua A',
  });
  await expect(places.cities('TO')).resolves.toEqual([sampleCity]);
  await expect(unreachablePlaces().address('49000000')).resolves.toBeNull();
  await expect(unreachablePlaces().cities('TO')).resolves.toEqual([]);
});

test('checks the CEP and the state before asking the providers', async () => {
  const ports = {
    ...testPorts(),
    places: { address: async () => null, cities: async (state: string) => [state] },
  };
  await expect(postalAddress(ports, '49000-000')).resolves.toBeNull();
  await expect(postalAddress(ports, '4900')).rejects.toEqual(new ValidationError(['postal-code']));
  await expect(stateCities(ports, 'to')).resolves.toEqual(['TO']);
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
  await createOpportunity(
    ports,
    owner,
    group.id,
    sampleLot({ neighborhood: sampleNeighborhood }),
    links,
  );
  await createOpportunity(
    ports,
    owner,
    group.id,
    sampleLot({ city: coastCity, neighborhood: 'Centro', sourceIdentifier: 'other-city' }),
    links,
  );
  await saveAssumptions(ports, owner, group.id, {
    ...emptyAssumptions(),
    cityPrices: [
      {
        city: sampleCity,
        neighborhood: otherNeighborhood,
        pricePerSquareMeterInCents: CITY_PRICE_IN_CENTS,
        state: 'TO',
      },
      { city: sampleCity, neighborhood: '', pricePerSquareMeterInCents: 1, state: 'TO' },
    ],
  });
  const place = { city: sampleCity, state: 'to' };
  await expect(groupNeighborhoods(ports, owner, group.id, place)).resolves.toEqual(
    [otherNeighborhood, sampleNeighborhood].toSorted((one, other) =>
      one.localeCompare(other, 'pt-BR'),
    ),
  );
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: coastCity, state: 'TO' }),
  ).resolves.toEqual(['Centro']);
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: sampleCity, state: 'XX' }),
  ).rejects.toEqual(new ValidationError(['state']));
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: '  ', state: 'TO' }),
  ).rejects.toEqual(new ValidationError(['city']));
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(groupNeighborhoods(ports, stranger, group.id, place)).rejects.toThrow(
    AbsentResourceError,
  );
});
