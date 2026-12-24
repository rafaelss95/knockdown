import type { Debt } from '#source/domain/debt';
import { DebtKind, DebtPayer, DebtPaymentStatus } from '#source/domain/debt';

const SAMPLE_PRINCIPAL_IN_CENTS = 100_000;
const SAMPLE_YEAR = 2025;

export function sampleDebt(overrides: Partial<Debt> = {}): Debt {
  return {
    description: 'Unpaid tax',
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.ACTIVE_DEBT,
    principalInCents: SAMPLE_PRINCIPAL_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    year: SAMPLE_YEAR,
    ...overrides,
  };
}
