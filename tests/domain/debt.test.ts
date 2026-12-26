import { expect, test } from 'vitest';
import type { Debt } from '#source/domain/debt';
import {
  buyerDebtInCents,
  DebtKind,
  DebtPayer,
  DebtPeriod,
  debtPeriod,
  DebtProblem,
  debtProblems,
  debtTotalInCents,
  hasPropertyTaxDebt,
} from '#source/domain/debt';
import { sampleDebt } from '#tests/support/sample-debt';

const PRINCIPAL_IN_CENTS = 120_000;
const FINE_IN_CENTS = 2400;
const INTEREST_IN_CENTS = 3600;
const PROPERTY_TAX_TOTAL_IN_CENTS = 126_000;
const CONDOMINIUM_IN_CENTS = 450_000;
const TAX_YEAR = 2024;
const FAR_PAST_YEAR = 1850;
const ACQUISITION_YEAR = 2025;
const LATER_YEAR = 2026;

function propertyTax(overrides: Partial<Debt> = {}): Debt {
  return sampleDebt({
    fineInCents: FINE_IN_CENTS,
    interestInCents: INTEREST_IN_CENTS,
    principalInCents: PRINCIPAL_IN_CENTS,
    year: TAX_YEAR,
    ...overrides,
  });
}

test('adds principal, fine, and interest, and counts only what the buyer pays', () => {
  const condominium = propertyTax({
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.CONDOMINIUM,
    payer: DebtPayer.SELLER,
    principalInCents: CONDOMINIUM_IN_CENTS,
    year: null,
  });
  expect(debtTotalInCents(propertyTax())).toBe(PROPERTY_TAX_TOTAL_IN_CENTS);
  expect(buyerDebtInCents([propertyTax(), condominium])).toBe(PROPERTY_TAX_TOTAL_IN_CENTS);
  expect(buyerDebtInCents([])).toBe(0);
  expect([hasPropertyTaxDebt([condominium]), hasPropertyTaxDebt([propertyTax()])]).toStrictEqual([
    false,
    true,
  ]);
});

test('names every gap of a debt line', () => {
  expect(debtProblems(propertyTax())).toStrictEqual([]);
  expect(
    debtProblems(
      propertyTax({
        fineInCents: 0,
        interestInCents: 0,
        principalInCents: 0,
        referenceDate: '2026-13-01',
        source: ' ',
        year: FAR_PAST_YEAR,
      }),
    ),
  ).toStrictEqual([
    DebtProblem.AMOUNTS,
    DebtProblem.REFERENCE_DATE,
    DebtProblem.SOURCE,
    DebtProblem.YEAR,
  ]);
  expect(debtProblems(propertyTax({ fineInCents: -1 }))).toStrictEqual([DebtProblem.AMOUNTS]);
});

test('places each debt before, in, or after the year of the acquisition', () => {
  expect(
    [
      propertyTax(),
      propertyTax({ year: ACQUISITION_YEAR }),
      propertyTax({ year: LATER_YEAR }),
      propertyTax({ year: null }),
    ].map((debt) => debtPeriod(debt, ACQUISITION_YEAR)),
  ).toStrictEqual([
    DebtPeriod.BEFORE_ACQUISITION,
    DebtPeriod.ACQUISITION_YEAR,
    DebtPeriod.AFTER_ACQUISITION,
    DebtPeriod.WITHOUT_YEAR,
  ]);
});
