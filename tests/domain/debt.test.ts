import { expect, test } from 'vitest';
import type { Debt } from '#source/domain/debt';
import {
  buyerDebtInCents,
  DebtKind,
  DebtLikelihood,
  debtLikelihood,
  DebtPayer,
  DebtPeriod,
  debtPeriod,
  DebtProblem,
  debtProblems,
  debtTotalInCents,
  hasPropertyTaxDebt,
  LikelihoodReason,
} from '#source/domain/debt';
import { SaleType } from '#source/domain/diligence';
import { sampleDebt } from '#tests/support/sample-debt';

const PROPERTY_TAX_TOTAL_IN_CENTS = 126_000;
const ACQUISITION_YEAR = 2025;

function propertyTax(overrides: Partial<Debt> = {}): Debt {
  return sampleDebt({
    fineInCents: 2400,
    interestInCents: 3600,
    principalInCents: 120_000,
    year: 2024,
    ...overrides,
  });
}

test('adds principal, fine, and interest, and counts only what the buyer pays', () => {
  const condominium = propertyTax({
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.CONDOMINIUM,
    payer: DebtPayer.SELLER,
    principalInCents: 450_000,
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
        year: 1850,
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

test('places each debt before, in, or after the year of the acquisition', () =>
  expect(
    [
      propertyTax(),
      propertyTax({ year: ACQUISITION_YEAR }),
      propertyTax({ year: 2026 }),
      propertyTax({ year: null }),
    ].map((debt) => debtPeriod(debt, ACQUISITION_YEAR)),
  ).toStrictEqual([
    DebtPeriod.BEFORE_ACQUISITION,
    DebtPeriod.ACQUISITION_YEAR,
    DebtPeriod.AFTER_ACQUISITION,
    DebtPeriod.WITHOUT_YEAR,
  ]));

test('rates the chance that a debt falls on the buyer, with the reason', () => {
  expect(rated(DebtKind.OTHER, DebtPayer.BUYER, null)).toStrictEqual([
    DebtLikelihood.HIGH,
    LikelihoodReason.NOTICE_NAMES_BUYER,
  ]);
  expect(rated(DebtKind.CONDOMINIUM, DebtPayer.SALE_PROCEEDS, SaleType.JUDICIAL)).toStrictEqual([
    DebtLikelihood.LOW,
    LikelihoodReason.PAID_FROM_PRICE,
  ]);
  expect(rated(DebtKind.CONDOMINIUM, DebtPayer.SELLER, SaleType.EXTRAJUDICIAL)).toStrictEqual([
    DebtLikelihood.MEDIUM,
    LikelihoodReason.FOLLOWS_PROPERTY,
  ]);
  expect(rated(DebtKind.LAUDEMIUM, DebtPayer.SELLER, null)).toStrictEqual([
    DebtLikelihood.MEDIUM,
    LikelihoodReason.TRANSFER_NEEDS_IT,
  ]);
  expect(rated(DebtKind.MUNICIPAL_PROPERTY_TAX, DebtPayer.SELLER, SaleType.JUDICIAL)).toStrictEqual(
    [DebtLikelihood.LOW, LikelihoodReason.TAX_IN_PRICE],
  );
  expect(
    rated(DebtKind.MUNICIPAL_PROPERTY_TAX, DebtPayer.SELLER, SaleType.DIRECT_SALE),
  ).toStrictEqual([DebtLikelihood.MEDIUM, LikelihoodReason.FOLLOWS_PROPERTY]);
  for (const kind of [
    DebtKind.CONSTRUCTION_SOCIAL_SECURITY,
    DebtKind.FIRE_SAFETY_FEE,
    DebtKind.OTHER,
  ]) {
    expect(rated(kind, DebtPayer.SELLER, null)).toStrictEqual([
      DebtLikelihood.LOW,
      LikelihoodReason.SELLER_PAYS,
    ]);
  }
});

function rated(kind: DebtKind, payer: DebtPayer, saleType: SaleType | null): ReadonlyArray<string> {
  const entry = debtLikelihood(sampleDebt({ kind, payer }), saleType);
  return [entry.likelihood, entry.reason];
}
