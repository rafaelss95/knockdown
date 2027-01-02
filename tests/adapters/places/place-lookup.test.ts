import { expect, test, vi } from 'vitest';
import { placeLookup } from '#source/adapters/places/place-lookup';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { emptyAssumptions } from '#source/application/assumptions';
import { createOpportunity } from '#source/application/opportunities';
import { saveAssumptions, signIn } from '#source/application/people';
import { groupNeighborhoods, postalAddress, stateCities } from '#source/application/places';
import { ValidationError } from '#source/application/validation-error';
import {
  COAST_CITY,
  OTHER_NEIGHBORHOOD,
  SAMPLE_CITY,
  SAMPLE_NEIGHBORHOOD,
} from '#tests/support/fake';
import { ownerGroup } from '#tests/support/lot-setup';
import { sampleLot, testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

test('looks up a CEP and the cities of a state through the providers', async () => {
  const answers = [
    Response.json({ bairro: 'Centro', localidade: SAMPLE_CITY, logradouro: 'Rua A', uf: 'to' }),
    Response.json([{ nome: SAMPLE_CITY }]),
  ];
  const fetcher = vi.fn<typeof fetch>(() => Promise.resolve(required(answers.shift())));
  const places = placeLookup(fetcher);
  await expect(places.address('49000000')).resolves.toStrictEqual({
    city: SAMPLE_CITY,
    neighborhood: 'Centro',
    state: 'TO',
    street: 'Rua A',
  });
  await expect(places.cities('TO')).resolves.toStrictEqual([SAMPLE_CITY]);
});

test('checks the CEP and the state before asking the providers', async () => {
  const ports = {
    ...testPorts(),
    places: {
      address: (): Promise<null> => Promise.resolve(null),
      cities: (state: string): Promise<ReadonlyArray<string>> => Promise.resolve([state]),
    },
  };
  await expect(postalAddress(ports, '49000-000')).resolves.toBeNull();
  await expect(postalAddress(ports, '4900')).rejects.toStrictEqual(
    new ValidationError(['postal-code']),
  );
  await expect(stateCities(ports, 'to')).resolves.toStrictEqual(['TO']);
  await expect(stateCities(ports, 'XX')).rejects.toStrictEqual(new ValidationError(['state']));
});

test('suggests the neighborhoods of a city from the lots and the prices of the group', async () => {
  const { group, owner, ports } = await ownerGroup();
  await createOpportunity(ports, owner, group.id, sampleLot({ neighborhood: SAMPLE_NEIGHBORHOOD }));
  await createOpportunity(
    ports,
    owner,
    group.id,
    sampleLot({ city: COAST_CITY, neighborhood: 'Centro', sourceIdentifier: 'other-city' }),
  );
  await saveAssumptions(ports, owner, group.id, {
    ...emptyAssumptions(),
    cityPrices: [
      {
        city: SAMPLE_CITY,
        neighborhood: OTHER_NEIGHBORHOOD,
        pricePerSquareMeterInCents: 250_000,
        state: 'TO',
      },
      { city: SAMPLE_CITY, neighborhood: '', pricePerSquareMeterInCents: 1, state: 'TO' },
    ],
  });
  const place = { city: SAMPLE_CITY, state: 'to' };
  await expect(groupNeighborhoods(ports, owner, group.id, place)).resolves.toStrictEqual(
    [OTHER_NEIGHBORHOOD, SAMPLE_NEIGHBORHOOD].toSorted((one, other) =>
      one.localeCompare(other, 'pt-BR'),
    ),
  );
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: COAST_CITY, state: 'TO' }),
  ).resolves.toStrictEqual(['Centro']);
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: SAMPLE_CITY, state: 'XX' }),
  ).rejects.toStrictEqual(new ValidationError(['state']));
  await expect(
    groupNeighborhoods(ports, owner, group.id, { city: '  ', state: 'TO' }),
  ).rejects.toStrictEqual(new ValidationError(['city']));
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(groupNeighborhoods(ports, stranger, group.id, place)).rejects.toThrow(
    AbsentResourceError,
  );
});
