import type { InferOutput } from 'valibot';
import { enum_, nullable, number, object, string } from 'valibot';
import { isCalendarDate } from '#source/domain/calendar';
import { SaleType } from '#source/domain/diligence';
import { NumberKind, numberLimits } from '#source/domain/field-limits';
import { totalOf } from '#source/domain/total';

export enum DebtKind {
  CONDOMINIUM = 'condominium',
  CONSTRUCTION_SOCIAL_SECURITY = 'construction-social-security',
  FIRE_SAFETY_FEE = 'fire-safety-fee',
  LAUDEMIUM = 'laudemium',
  MUNICIPAL_PROPERTY_TAX = 'municipal-property-tax',
  OTHER = 'other',
}

export enum DebtLikelihood {
  HIGH = 'high',
  LOW = 'low',
  MEDIUM = 'medium',
}

export enum LikelihoodReason {
  FOLLOWS_PROPERTY = 'follows-property',
  NOTICE_NAMES_BUYER = 'notice-names-buyer',
  PAID_FROM_PRICE = 'paid-from-price',
  SELLER_PAYS = 'seller-pays',
  TAX_IN_PRICE = 'tax-in-price',
  TRANSFER_NEEDS_IT = 'transfer-needs-it',
}

export enum DebtPeriod {
  ACQUISITION_YEAR = 'acquisition-year',
  AFTER_ACQUISITION = 'after-acquisition',
  BEFORE_ACQUISITION = 'before-acquisition',
  WITHOUT_YEAR = 'without-year',
}

export enum DebtPayer {
  BUYER = 'buyer',
  SALE_PROCEEDS = 'sale-proceeds',
  SELLER = 'seller',
}

export enum DebtProblem {
  AMOUNTS = 'debt-amounts',
  REFERENCE_DATE = 'reference-date',
  SOURCE = 'debt-source',
  YEAR = 'debt-year',
}

export enum DebtPaymentStatus {
  ACTIVE_DEBT = 'active-debt',
  INSTALLMENTS = 'installments',
  OPEN = 'open',
}

const yearLimit = numberLimits[NumberKind.YEAR];

export function debtTotalInCents(debt: Debt): number {
  return debt.principalInCents + debt.fineInCents + debt.interestInCents;
}

export function buyerDebtInCents(debts: ReadonlyArray<Debt>): number {
  return totalOf(debts.map((debt) => buyerShareInCents(debt)));
}

export function debtLikelihood(debt: Debt, saleType: SaleType | null): LikelihoodEntry {
  switch (debt.payer) {
    case DebtPayer.BUYER:
      return { likelihood: DebtLikelihood.HIGH, reason: LikelihoodReason.NOTICE_NAMES_BUYER };
    case DebtPayer.SALE_PROCEEDS:
      return { likelihood: DebtLikelihood.LOW, reason: LikelihoodReason.PAID_FROM_PRICE };
    case DebtPayer.SELLER:
      return sellerDebtLikelihood(debt.kind, saleType);
  }
}

function sellerDebtLikelihood(kind: DebtKind, saleType: SaleType | null): LikelihoodEntry {
  switch (kind) {
    case DebtKind.CONDOMINIUM:
      return { likelihood: DebtLikelihood.MEDIUM, reason: LikelihoodReason.FOLLOWS_PROPERTY };
    case DebtKind.CONSTRUCTION_SOCIAL_SECURITY:
    case DebtKind.FIRE_SAFETY_FEE:
      return { likelihood: DebtLikelihood.LOW, reason: LikelihoodReason.SELLER_PAYS };
    case DebtKind.LAUDEMIUM:
      return { likelihood: DebtLikelihood.MEDIUM, reason: LikelihoodReason.TRANSFER_NEEDS_IT };
    case DebtKind.MUNICIPAL_PROPERTY_TAX:
      return propertyTaxLikelihood(saleType);
    case DebtKind.OTHER:
      return { likelihood: DebtLikelihood.LOW, reason: LikelihoodReason.SELLER_PAYS };
  }
}

function buyerShareInCents(debt: Debt): number {
  switch (debt.payer) {
    case DebtPayer.BUYER:
      return debtTotalInCents(debt);
    case DebtPayer.SALE_PROCEEDS:
    case DebtPayer.SELLER:
      return 0;
  }
}

function propertyTaxLikelihood(saleType: SaleType | null): LikelihoodEntry {
  switch (saleType) {
    case SaleType.DIRECT_SALE:
    case SaleType.EXTRAJUDICIAL:
    case SaleType.ISOLATED_PRODUCTIVE_UNIT:
      return { likelihood: DebtLikelihood.MEDIUM, reason: LikelihoodReason.FOLLOWS_PROPERTY };
    case SaleType.JUDICIAL:
      return { likelihood: DebtLikelihood.LOW, reason: LikelihoodReason.TAX_IN_PRICE };
    case SaleType.OPEN_BIDDING:
    case null:
      return { likelihood: DebtLikelihood.MEDIUM, reason: LikelihoodReason.FOLLOWS_PROPERTY };
  }
}

export function hasPropertyTaxDebt(debts: ReadonlyArray<Debt>): boolean {
  return debts.some((debt) => debt.kind === DebtKind.MUNICIPAL_PROPERTY_TAX);
}

export function debtPeriod(debt: Debt, acquisitionYear: number): DebtPeriod {
  if (debt.year == null) {
    return DebtPeriod.WITHOUT_YEAR;
  }
  if (debt.year < acquisitionYear) {
    return DebtPeriod.BEFORE_ACQUISITION;
  }
  return debt.year === acquisitionYear ? DebtPeriod.ACQUISITION_YEAR : DebtPeriod.AFTER_ACQUISITION;
}

export function debtProblems(debt: Debt): ReadonlyArray<DebtProblem> {
  const problems: DebtProblem[] = [];
  const amounts = [debt.principalInCents, debt.fineInCents, debt.interestInCents];
  if (amounts.some((amount) => amount < 0) || debtTotalInCents(debt) === 0) {
    problems.push(DebtProblem.AMOUNTS);
  }
  if (!isCalendarDate(debt.referenceDate)) {
    problems.push(DebtProblem.REFERENCE_DATE);
  }
  if (debt.source.trim().length === 0) {
    problems.push(DebtProblem.SOURCE);
  }
  if (debt.year != null && (debt.year < yearLimit.minimum || debt.year > yearLimit.maximum)) {
    problems.push(DebtProblem.YEAR);
  }
  return problems;
}

export const debtSchema = object({
  description: string(),
  fineInCents: number(),
  interestInCents: number(),
  kind: enum_(DebtKind),
  payer: enum_(DebtPayer),
  paymentStatus: enum_(DebtPaymentStatus),
  principalInCents: number(),
  referenceDate: string(),
  source: string(),
  year: nullable(number()),
});
export const likelihoodEntrySchema = object({
  likelihood: enum_(DebtLikelihood),
  reason: enum_(LikelihoodReason),
});

export type Debt = InferOutput<typeof debtSchema>;

export type LikelihoodEntry = InferOutput<typeof likelihoodEntrySchema>;
