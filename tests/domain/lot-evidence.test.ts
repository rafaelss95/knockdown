import { expect, test } from 'vitest';
import type { FieldVersion, ReportedVersion } from '#source/domain/lot-evidence.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { EvidenceClass, EvidenceProblem } from '#source/domain/evidence.ts';
import {
  confirmedFields,
  conflictingFields,
  FieldProblem,
  fieldHistory,
  fieldProblems,
  fieldViews,
} from '#source/domain/lot-evidence.ts';
import { LotField } from '#source/domain/lot.ts';
import { sampleLot } from '#tests/support/ports.ts';

const HALF_ROOM = 1.5;
const HIGHEST_FLOOR_NUMBER = 99;
const MEASURED_AREA_IN_SQUARE_DECIMETERS = 4300;
const LOWER_PRICE_IN_CENTS = 7_000_000;
const WHOLE_DISCOUNT_IN_BASIS_POINTS = 10_000;
const confirmed = { evidenceClass: EvidenceClass.CONFIRMED, source: 'Property record' };
const missing = { evidenceClass: EvidenceClass.MISSING, source: '' };

test('accepts a value with its evidence and names every mismatch', () => {
  expect(
    fieldProblems(LotField.PRIVATE_AREA, MEASURED_AREA_IN_SQUARE_DECIMETERS, confirmed),
  ).toEqual([]);
  expect(fieldProblems(LotField.TOTAL_AREA, null, missing)).toEqual([]);
  expect(fieldProblems(LotField.SALE_TYPE, SaleType.JUDICIAL, confirmed)).toEqual([]);
  expect(fieldProblems(LotField.PRICE, SaleType.JUDICIAL, { ...confirmed, source: ' ' })).toEqual([
    EvidenceProblem.CONFIRMATION_WITHOUT_SOURCE,
    FieldProblem.VALUE_KIND,
  ]);
  expect(fieldProblems(LotField.SALE_TYPE, null, confirmed)).toEqual([
    FieldProblem.CLASS_WITHOUT_VALUE,
  ]);
  expect(fieldProblems(LotField.PRICE, -1, missing)).toEqual([
    FieldProblem.VALUE_WITHOUT_CLASS,
    FieldProblem.VALUE_OUT_OF_RANGE,
  ]);
  expect(fieldProblems(LotField.DISCOUNT, WHOLE_DISCOUNT_IN_BASIS_POINTS + 1, confirmed)).toEqual([
    FieldProblem.VALUE_OUT_OF_RANGE,
  ]);
  expect(fieldProblems(LotField.ELEVATOR, 1, confirmed)).toEqual([]);
  expect(fieldProblems(LotField.ELEVATOR, HALF_ROOM + HALF_ROOM, confirmed)).toEqual([
    FieldProblem.VALUE_OUT_OF_RANGE,
  ]);
  expect(fieldProblems(LotField.BATHROOMS, HALF_ROOM, confirmed)).toEqual([
    FieldProblem.VALUE_OUT_OF_RANGE,
  ]);
  expect(fieldProblems(LotField.FLOOR, HIGHEST_FLOOR_NUMBER, confirmed)).toEqual([]);
  expect(fieldProblems(LotField.FLOOR, HIGHEST_FLOOR_NUMBER + 1, confirmed)).toEqual([
    FieldProblem.VALUE_OUT_OF_RANGE,
  ]);
});

test('lists every version of a value from the lists and from the members in time order', () => {
  const first: ReportedVersion = {
    authorName: 'Owner',
    changedFields: [],
    createdAt: '2026-12-01T09:00:00.000Z',
    lot: sampleLot({ totalAreaInSquareDecimeters: null }),
    origin: 'first.csv',
  };
  const second: ReportedVersion = {
    ...first,
    changedFields: [LotField.PRICE],
    createdAt: '2026-12-05T09:00:00.000Z',
    lot: sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS }),
    origin: 'second.csv',
  };
  const correction: FieldVersion = {
    authorName: 'Partner',
    createdAt: '2026-12-03T09:00:00.000Z',
    evidence: confirmed,
    field: LotField.PRIVATE_AREA,
    isFromList: false,
    value: MEASURED_AREA_IN_SQUARE_DECIMETERS,
  };
  expect(
    fieldHistory(LotField.PRIVATE_AREA, [first, second], [correction]).map(
      (version) => version.value,
    ),
  ).toEqual([sampleLot().privateAreaInSquareDecimeters, MEASURED_AREA_IN_SQUARE_DECIMETERS]);
  expect(fieldHistory(LotField.PRICE, [first, second], [correction])).toMatchObject([
    { evidence: { evidenceClass: EvidenceClass.REPORTED, source: 'first.csv' } },
    { evidence: { source: 'second.csv' }, value: LOWER_PRICE_IN_CENTS },
  ]);
  expect(fieldHistory(LotField.TOTAL_AREA, [first], [])).toMatchObject([
    { evidence: { evidenceClass: EvidenceClass.MISSING }, value: null },
  ]);
});

test('keeps a confirmed value current and flags a later list that contradicts it', () => {
  const first: ReportedVersion = {
    authorName: 'Owner',
    changedFields: [],
    createdAt: '2026-12-01T09:00:00.000Z',
    lot: sampleLot(),
    origin: 'first.csv',
  };
  const confirmation: FieldVersion = {
    authorName: 'Partner',
    createdAt: '2026-12-02T09:00:00.000Z',
    evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: 'Auction notice' },
    field: LotField.PRICE,
    isFromList: false,
    value: sampleLot().priceInCents,
  };
  const contradiction: ReportedVersion = {
    ...first,
    changedFields: [LotField.PRICE],
    createdAt: '2026-12-03T09:00:00.000Z',
    lot: sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS }),
    origin: 'second.csv',
  };
  const views = fieldViews([first, contradiction], [confirmation]);
  const price = views.find((view) => view.field === LotField.PRICE);
  expect(price?.current).toEqual(confirmation);
  expect(price?.history.map((entry) => entry.value)).toEqual([
    sampleLot().priceInCents,
    sampleLot().priceInCents,
    LOWER_PRICE_IN_CENTS,
  ]);
  expect(conflictingFields(views)).toEqual([LotField.PRICE]);
  expect(confirmedFields([confirmation])).toEqual([LotField.PRICE]);
  expect(conflictingFields(fieldViews([first], [confirmation]))).toEqual([]);
});
