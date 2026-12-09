import { isCalendarDate } from "#source/domain/calendar.ts";

export enum DebtKind {
  CONDOMINIUM = "condominium",
  MUNICIPAL_PROPERTY_TAX = "municipal-property-tax",
  OTHER = "other",
}

export enum DebtPeriod {
  ACQUISITION_YEAR = "acquisition-year",
  AFTER_ACQUISITION = "after-acquisition",
  BEFORE_ACQUISITION = "before-acquisition",
  WITHOUT_YEAR = "without-year",
}

export enum DebtPayer {
  BUYER = "buyer",
  SALE_PROCEEDS = "sale-proceeds",
  SELLER = "seller",
}

export enum DebtProblem {
  AMOUNTS = "debt-amounts",
  REFERENCE_DATE = "reference-date",
  SOURCE = "debt-source",
  YEAR = "debt-year",
}

export enum DebtStatus {
  ACTIVE_DEBT = "active-debt",
  INSTALLMENTS = "installments",
  OPEN = "open",
}

const MINIMUM_DEBT_YEAR = 1900;
const MAXIMUM_DEBT_YEAR = 2100;

export function debtTotalInCents(debt: Debt): number {
  return debt.principalInCents + debt.fineInCents + debt.interestInCents;
}

export function buyerDebtInCents(debts: readonly Debt[]): number {
  return debts.reduce(
    (accumulator, debt) =>
      debt.payer === DebtPayer.BUYER ? accumulator + debtTotalInCents(debt) : accumulator,
    0,
  );
}

export function hasPropertyTaxDebt(debts: readonly Debt[]): boolean {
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

export function debtProblems(debt: Debt): DebtProblem[] {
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
  if (debt.year != null && (debt.year < MINIMUM_DEBT_YEAR || debt.year > MAXIMUM_DEBT_YEAR)) {
    problems.push(DebtProblem.YEAR);
  }
  return problems;
}

export type Debt = {
  description: string;
  fineInCents: number;
  interestInCents: number;
  kind: DebtKind;
  payer: DebtPayer;
  principalInCents: number;
  referenceDate: string;
  source: string;
  status: DebtStatus;
  year: number | null;
};
