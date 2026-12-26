import type { Debt } from '#source/domain/debt';
import { DebtKind, DebtPayer, DebtPaymentStatus } from '#source/domain/debt';

export function sampleDebt(overrides: Partial<Debt> = {}): Debt {
  return {
    description: 'Unpaid tax',
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.ACTIVE_DEBT,
    principalInCents: 100_000,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    year: 2025,
    ...overrides,
  };
}
