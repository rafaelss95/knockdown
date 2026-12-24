import { expect, test } from 'vitest';
import {
  DebtKind,
  DebtLikelihood,
  debtLikelihood,
  DebtPayer,
  LikelihoodReason,
} from '#source/domain/debt';
import { SaleType } from '#source/domain/diligence';
import { sampleDebt } from '#tests/support/sample-debt';

test('rates the chance that a debt falls on the buyer, with the reason', () => {
  const rated = (kind: DebtKind, payer: DebtPayer, saleType: SaleType | null): string[] => {
    const entry = debtLikelihood(sampleDebt({ kind, payer }), saleType);
    return [entry.likelihood, entry.reason];
  };
  expect(rated(DebtKind.OTHER, DebtPayer.BUYER, null)).toEqual([
    DebtLikelihood.HIGH,
    LikelihoodReason.NOTICE_NAMES_BUYER,
  ]);
  expect(rated(DebtKind.CONDOMINIUM, DebtPayer.SALE_PROCEEDS, SaleType.JUDICIAL)).toEqual([
    DebtLikelihood.LOW,
    LikelihoodReason.PAID_FROM_PRICE,
  ]);
  expect(rated(DebtKind.CONDOMINIUM, DebtPayer.SELLER, SaleType.EXTRAJUDICIAL)).toEqual([
    DebtLikelihood.MEDIUM,
    LikelihoodReason.FOLLOWS_PROPERTY,
  ]);
  expect(rated(DebtKind.LAUDEMIUM, DebtPayer.SELLER, null)).toEqual([
    DebtLikelihood.MEDIUM,
    LikelihoodReason.TRANSFER_NEEDS_IT,
  ]);
  expect(rated(DebtKind.MUNICIPAL_PROPERTY_TAX, DebtPayer.SELLER, SaleType.JUDICIAL)).toEqual([
    DebtLikelihood.LOW,
    LikelihoodReason.TAX_IN_PRICE,
  ]);
  expect(rated(DebtKind.MUNICIPAL_PROPERTY_TAX, DebtPayer.SELLER, SaleType.DIRECT_SALE)).toEqual([
    DebtLikelihood.MEDIUM,
    LikelihoodReason.FOLLOWS_PROPERTY,
  ]);
  for (const kind of [
    DebtKind.CONSTRUCTION_SOCIAL_SECURITY,
    DebtKind.FIRE_SAFETY_FEE,
    DebtKind.OTHER,
  ]) {
    expect(rated(kind, DebtPayer.SELLER, null)).toEqual([
      DebtLikelihood.LOW,
      LikelihoodReason.SELLER_PAYS,
    ]);
  }
});
