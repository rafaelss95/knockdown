import { expect, test } from 'vitest';
import type { SelectOption } from '#source/client/design-system/select';
import {
  cityChoices,
  keptNeighborhoods,
  neighborhoodChoices,
  stateChoices,
} from '#source/client/features/lots/place-choices';
import { stateNameOf } from '#source/client/texts/sentences';
import {
  coastCity,
  nearbyCity,
  otherNeighborhood,
  sampleCity,
  sampleNeighborhood,
} from '#tests/support/fake';

const places = [
  { city: coastCity, neighborhoods: ['Centro'], state: 'AL' },
  { city: sampleCity, neighborhoods: [otherNeighborhood, sampleNeighborhood], state: 'TO' },
  { city: nearbyCity, neighborhoods: ['Centro'], state: 'TO' },
] as const;

function valuesOf(options: readonly SelectOption[]): readonly string[] {
  return options.map((option) => option.value);
}

function sortedNames(names: readonly string[]): readonly string[] {
  return names.toSorted((one, other) => one.localeCompare(other, 'pt-BR'));
}

test('offers the states of the known places and keeps a chosen state without lots', () => {
  expect(valuesOf(stateChoices(places, ''))).toEqual(
    ['AL', 'TO'].toSorted((one, other) =>
      stateNameOf(one).localeCompare(stateNameOf(other), 'pt-BR'),
    ),
  );
  expect(valuesOf(stateChoices(places, 'SP'))).toContain('SP');
});

test('offers the cities of the chosen state, or of every state, and keeps the chosen ones', () => {
  expect(valuesOf(cityChoices(places, 'TO', []))).toEqual(sortedNames([sampleCity, nearbyCity]));
  expect(valuesOf(cityChoices(places, '', []))).toEqual(
    sortedNames([coastCity, sampleCity, nearbyCity]),
  );
  expect(valuesOf(cityChoices(places, 'AL', [sampleCity]))).toEqual(
    sortedNames([coastCity, sampleCity]),
  );
});

test('offers the neighborhoods of the chosen cities once and drops the ones left behind', () => {
  expect(valuesOf(neighborhoodChoices(places, 'TO', [sampleCity], []))).toEqual(
    sortedNames([otherNeighborhood, sampleNeighborhood]),
  );
  expect(valuesOf(neighborhoodChoices(places, '', [], []))).toEqual(
    sortedNames(['Centro', otherNeighborhood, sampleNeighborhood]),
  );
  expect(keptNeighborhoods(places, 'TO', [nearbyCity], ['Centro', sampleNeighborhood])).toEqual([
    'Centro',
  ]);
});
