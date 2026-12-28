import { expect, test } from 'vitest';
import {
  basisPointsToField,
  formatArea,
  formatDateTime,
  formatLocalDate,
  formatMoney,
  formatPercent,
  parseBasisPoints,
  parseCents,
  parseWholeNumber,
} from '#source/client/format';
import { centsToInput } from '#source/contract/money-text';

const AREA_IN_SQUARE_DECIMETERS = 4425;
const AMOUNT_IN_CENTS = 2_286_911;
const RATE_IN_BASIS_POINTS = 2040;
const NEGATIVE_AMOUNT_IN_CENTS = -105;

test('formats money, percentages, areas, and dates for the interface', () => {
  expect({
    area: formatArea(AREA_IN_SQUARE_DECIMETERS),
    date: formatDateTime('2026-12-09T09:00:00.000Z'),
    emptyMoney: formatMoney(null),
    emptyPercent: formatPercent(null),
    localDate: formatLocalDate('2027-01-01T01:00:00.000Z'),
    money: formatMoney(AMOUNT_IN_CENTS),
    percent: formatPercent(RATE_IN_BASIS_POINTS),
  }).toStrictEqual({
    area: '44,25\u00A0m²',
    date: '9 de dez. de 2026, 06:00',
    emptyMoney: '',
    emptyPercent: '',
    localDate: '31/12/2026',
    money: 'R$\u00A022.869,11',
    percent: '20,40%',
  });
});

test('reads and writes the amounts typed in forms', () => {
  expect({
    comma: parseCents('1234,5'),
    empty: centsToInput(null),
    grouped: parseCents('1.234,56'),
    invalid: parseCents('12.3456'),
    negative: parseCents('-1.05'),
    negativeInput: centsToInput(NEGATIVE_AMOUNT_IN_CENTS),
    percent: parseBasisPoints('20.4'),
    rateField: basisPointsToField(RATE_IN_BASIS_POINTS),
    thousands: parseCents('12.345'),
    whole: parseWholeNumber(' 12 '),
    wrongWhole: parseWholeNumber('1.5'),
  }).toStrictEqual({
    comma: 123_450,
    empty: null,
    grouped: 123_456,
    invalid: null,
    negative: -105,
    negativeInput: '-1.05',
    percent: 2040,
    rateField: '20,40',
    thousands: 1_234_500,
    whole: 12,
    wrongWhole: null,
  });
});
