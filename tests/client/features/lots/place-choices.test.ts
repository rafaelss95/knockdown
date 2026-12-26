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
  COAST_CITY,
  NEARBY_CITY,
  OTHER_NEIGHBORHOOD,
  SAMPLE_CITY,
  SAMPLE_NEIGHBORHOOD,
} from '#tests/support/fake';

const places = [
  { city: COAST_CITY, neighborhoods: ['Centro'], state: 'AL' },
  { city: SAMPLE_CITY, neighborhoods: [OTHER_NEIGHBORHOOD, SAMPLE_NEIGHBORHOOD], state: 'TO' },
  { city: NEARBY_CITY, neighborhoods: ['Centro'], state: 'TO' },
] as const;

function valuesOf(options: ReadonlyArray<SelectOption>): ReadonlyArray<string> {
  return options.map((option) => option.value);
}

function sortedNames(names: ReadonlyArray<string>): ReadonlyArray<string> {
  return names.toSorted((one, other) => one.localeCompare(other, 'pt-BR'));
}

test('offers the states of the known places and keeps a chosen state without lots', () => {
  expect(valuesOf(stateChoices(places, ''))).toStrictEqual(
    ['AL', 'TO'].toSorted((one, other) =>
      stateNameOf(one).localeCompare(stateNameOf(other), 'pt-BR'),
    ),
  );
  expect(valuesOf(stateChoices(places, 'SP'))).toContain('SP');
});

test('offers the cities of the chosen state, or of every state, and keeps the chosen ones', () => {
  expect(valuesOf(cityChoices(places, 'TO', []))).toStrictEqual(
    sortedNames([SAMPLE_CITY, NEARBY_CITY]),
  );
  expect(valuesOf(cityChoices(places, '', []))).toStrictEqual(
    sortedNames([COAST_CITY, SAMPLE_CITY, NEARBY_CITY]),
  );
  expect(valuesOf(cityChoices(places, 'AL', [SAMPLE_CITY]))).toStrictEqual(
    sortedNames([COAST_CITY, SAMPLE_CITY]),
  );
});

test('offers the neighborhoods of the chosen cities once and drops the ones left behind', () => {
  expect(valuesOf(neighborhoodChoices(places, 'TO', [SAMPLE_CITY], []))).toStrictEqual(
    sortedNames([OTHER_NEIGHBORHOOD, SAMPLE_NEIGHBORHOOD]),
  );
  expect(valuesOf(neighborhoodChoices(places, '', [], []))).toStrictEqual(
    sortedNames(['Centro', OTHER_NEIGHBORHOOD, SAMPLE_NEIGHBORHOOD]),
  );
  expect(
    keptNeighborhoods(places, 'TO', [NEARBY_CITY], ['Centro', SAMPLE_NEIGHBORHOOD]),
  ).toStrictEqual(['Centro']);
});
