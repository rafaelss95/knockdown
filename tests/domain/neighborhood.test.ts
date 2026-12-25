import { expect, test } from 'vitest';
import { PropertyKind } from '#source/domain/lot';
import {
  appraisalPerSquareMeterInCents,
  compareWithNeighborhood,
  isWellAboveNeighborhood,
  knownPlaces,
  neighborhoodBenchmarks,
  neighborhoodNames,
} from '#source/domain/neighborhood';
import { sampleLot } from '#tests/support/ports';

const AREA_IN_SQUARE_DECIMETERS = 5000;
const FIRST_APPRAISAL_IN_CENTS = 10_000_000;
const SECOND_APPRAISAL_IN_CENTS = 12_500_000;
const THIRD_APPRAISAL_IN_CENTS = 15_000_000;
const HIGH_APPRAISAL_IN_CENTS = 20_000_000;
const MINIMUM_LOT_COUNT = 3;

function lot(appraisalValueInCents: number, neighborhood = 'Jasmim'): ReturnType<typeof sampleLot> {
  return sampleLot({
    appraisalValueInCents,
    neighborhood,
    privateAreaInSquareDecimeters: AREA_IN_SQUARE_DECIMETERS,
  });
}

test('divides the appraisal value by the area in square meters', () => {
  expect({ price: appraisalPerSquareMeterInCents(lot(FIRST_APPRAISAL_IN_CENTS)) }).toEqual({
    price: 200_000,
  });
  expect(
    appraisalPerSquareMeterInCents(
      sampleLot({ privateAreaInSquareDecimeters: null, totalAreaInSquareDecimeters: 0 }),
    ),
  ).toBeNull();
  expect(appraisalPerSquareMeterInCents(sampleLot({ appraisalValueInCents: null }))).toBeNull();
});

test('compares a lot with the median of its neighborhood and kind', () => {
  const lots = [
    lot(FIRST_APPRAISAL_IN_CENTS),
    lot(SECOND_APPRAISAL_IN_CENTS),
    lot(THIRD_APPRAISAL_IN_CENTS),
    lot(HIGH_APPRAISAL_IN_CENTS, ' jasmim '),
    lot(HIGH_APPRAISAL_IN_CENTS, 'Aurora'),
    { ...lot(HIGH_APPRAISAL_IN_CENTS), kind: PropertyKind.HOUSE },
  ];
  const comparison = compareWithNeighborhood(
    lot(HIGH_APPRAISAL_IN_CENTS),
    neighborhoodBenchmarks(lots),
  );
  expect(comparison).toEqual({
    differenceInBasisPoints: 4545,
    lotCount: 4,
    lotPerSquareMeterInCents: 400_000,
    medianPerSquareMeterInCents: 275_000,
  });
  expect(comparison == null ? null : isWellAboveNeighborhood(comparison)).toBe(true);
  const below = compareWithNeighborhood(
    lot(SECOND_APPRAISAL_IN_CENTS),
    neighborhoodBenchmarks(lots),
  );
  expect(below).toMatchObject({ differenceInBasisPoints: -909 });
  expect(below == null ? null : isWellAboveNeighborhood(below)).toBe(false);
  const odd = compareWithNeighborhood(
    lot(HIGH_APPRAISAL_IN_CENTS),
    neighborhoodBenchmarks(lots.slice(0, MINIMUM_LOT_COUNT)),
  );
  expect(odd).toMatchObject({
    differenceInBasisPoints: 6000,
    medianPerSquareMeterInCents: 250_000,
  });
  expect(odd == null ? null : isWellAboveNeighborhood(odd)).toBe(true);
});

test('compares nothing without enough neighbors, a neighborhood, or an appraisal', () => {
  const lots = [lot(FIRST_APPRAISAL_IN_CENTS), lot(SECOND_APPRAISAL_IN_CENTS)];
  expect(
    compareWithNeighborhood(lot(FIRST_APPRAISAL_IN_CENTS), neighborhoodBenchmarks(lots)),
  ).toBeNull();
  expect(
    compareWithNeighborhood(lot(FIRST_APPRAISAL_IN_CENTS, ''), neighborhoodBenchmarks(lots)),
  ).toBeNull();
  expect(
    compareWithNeighborhood(
      sampleLot({ appraisalValueInCents: null }),
      neighborhoodBenchmarks(lots),
    ),
  ).toBeNull();
  expect(
    compareWithNeighborhood(
      sampleLot({ city: null }),
      neighborhoodBenchmarks([sampleLot({ city: null })]),
    ),
  ).toBeNull();
});

test('suggests each neighborhood of the city once, in its most used spelling', () => {
  const place = (neighborhood: string, city: string | null = 'Cidade Exemplo', state = 'TO') => ({
    city,
    neighborhood,
    state,
  });
  expect(
    neighborhoodNames(
      [
        place('FENIX'),
        place('Fênix'),
        place('Fenix'),
        place(' Jasmim '),
        place('jasmim'),
        place('Jasmim'),
        place('Girassol', 'CIDADE EXEMPLO', 'to'),
        place('Centro', 'Cidade Vizinha'),
        place('Centro', 'Cidade Exemplo', 'PI'),
        place('Aurora', null),
        place('   '),
      ],
      'to',
      'cidade exemplo',
    ),
  ).toEqual(['Fênix', 'Girassol', 'Jasmim']);
});

test('suggests no neighborhood for a city no lot is in', () => {
  const places = [{ city: 'Cidade Exemplo', neighborhood: 'Aurora', state: 'TO' }];
  expect(neighborhoodNames(places, 'TO', 'Cidade Vizinha')).toEqual([]);
});

test('prefers the spelling used most even when it is written in capitals', () => {
  expect(
    neighborhoodNames(
      [
        { city: 'Cidade Exemplo', neighborhood: 'AURORA', state: 'TO' },
        { city: 'Cidade Exemplo', neighborhood: 'AURORA', state: 'TO' },
        { city: 'Cidade Exemplo', neighborhood: 'Aurora', state: 'TO' },
      ],
      'TO',
      'Cidade Exemplo',
    ),
  ).toEqual(['AURORA']);
});

test('lists each known city once per state, with its neighborhoods in their most used spelling', () => {
  const place = (city: string | null, neighborhood: string, state = 'TO') => ({
    city,
    neighborhood,
    state,
  });
  expect(
    knownPlaces([
      place('Cidade Exemplo', 'Jasmim'),
      place('CIDADE EXEMPLO', 'Jasmim'),
      place(' Cidade  Exemplo ', 'jasmim'),
      place('Cidade Exemplo', 'Aurora'),
      place('Cidade Exemplo', ''),
      place('Cidade Vizinha', '   ', 'to'),
      place('Cidade Exemplo', 'Centro', 'AL'),
      place(null, 'Girassol'),
      place('  ', 'Girassol'),
    ]),
  ).toEqual([
    { city: 'Cidade Exemplo', neighborhoods: ['Centro'], state: 'AL' },
    { city: 'Cidade Exemplo', neighborhoods: ['Aurora', 'Jasmim'], state: 'TO' },
    { city: 'Cidade Vizinha', neighborhoods: [], state: 'TO' },
  ]);
});
