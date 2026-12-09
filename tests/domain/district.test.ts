import { expect, test } from "vitest";
import {
  appraisalPerSquareMeterInCents,
  compareWithDistrict,
  districtBenchmarks,
  isWellAboveDistrict,
} from "#source/domain/district.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import { sampleLot } from "#tests/support/ports.ts";

const AREA_IN_SQUARE_DECIMETERS = 5000;
const FIRST_APPRAISAL_IN_CENTS = 10_000_000;
const SECOND_APPRAISAL_IN_CENTS = 12_500_000;
const THIRD_APPRAISAL_IN_CENTS = 15_000_000;
const HIGH_APPRAISAL_IN_CENTS = 20_000_000;
const MINIMUM_LOT_COUNT = 3;

function lot(appraisalValueInCents: number, district = "Jabotiana"): ReturnType<typeof sampleLot> {
  return sampleLot({
    appraisalValueInCents,
    district,
    privateAreaInSquareDecimeters: AREA_IN_SQUARE_DECIMETERS,
  });
}

test("divides the appraisal value by the area in square meters", () => {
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

test("compares a lot with the median of its district and kind", () => {
  const lots = [
    lot(FIRST_APPRAISAL_IN_CENTS),
    lot(SECOND_APPRAISAL_IN_CENTS),
    lot(THIRD_APPRAISAL_IN_CENTS),
    lot(HIGH_APPRAISAL_IN_CENTS, " jabotiana "),
    lot(HIGH_APPRAISAL_IN_CENTS, "Atalaia"),
    { ...lot(HIGH_APPRAISAL_IN_CENTS), kind: PropertyKind.HOUSE },
  ];
  const comparison = compareWithDistrict(lot(HIGH_APPRAISAL_IN_CENTS), districtBenchmarks(lots));
  expect(comparison).toEqual({
    differenceInBasisPoints: 4545,
    lotCount: 4,
    lotPerSquareMeterInCents: 400_000,
    medianPerSquareMeterInCents: 275_000,
  });
  expect(comparison == null ? null : isWellAboveDistrict(comparison)).toBe(true);
  const below = compareWithDistrict(lot(SECOND_APPRAISAL_IN_CENTS), districtBenchmarks(lots));
  expect(below).toMatchObject({ differenceInBasisPoints: -909 });
  expect(below == null ? null : isWellAboveDistrict(below)).toBe(false);
  const odd = compareWithDistrict(
    lot(HIGH_APPRAISAL_IN_CENTS),
    districtBenchmarks(lots.slice(0, MINIMUM_LOT_COUNT)),
  );
  expect(odd).toMatchObject({
    differenceInBasisPoints: 6000,
    medianPerSquareMeterInCents: 250_000,
  });
  expect(odd == null ? null : isWellAboveDistrict(odd)).toBe(true);
});

test("compares nothing without enough neighbors, a district, or an appraisal", () => {
  const lots = [lot(FIRST_APPRAISAL_IN_CENTS), lot(SECOND_APPRAISAL_IN_CENTS)];
  expect(compareWithDistrict(lot(FIRST_APPRAISAL_IN_CENTS), districtBenchmarks(lots))).toBeNull();
  expect(
    compareWithDistrict(lot(FIRST_APPRAISAL_IN_CENTS, ""), districtBenchmarks(lots)),
  ).toBeNull();
  expect(
    compareWithDistrict(sampleLot({ appraisalValueInCents: null }), districtBenchmarks(lots)),
  ).toBeNull();
  expect(
    compareWithDistrict(sampleLot({ city: null }), districtBenchmarks([sampleLot({ city: null })])),
  ).toBeNull();
});
