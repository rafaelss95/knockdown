import type { Evidence } from '#source/domain/evidence.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { percentageOfAmount } from '#source/domain/money.ts';

export enum CostGroup {
  ACQUISITION = 'acquisition',
  CARRYING = 'carrying',
  EXIT = 'exit',
  REGULARIZATION = 'regularization',
  RENOVATION = 'renovation',
  TAX = 'tax',
}

export enum CostLineKind {
  AGGREGATE = 'aggregate',
  FIXED = 'fixed',
  INCOME_TAX = 'income-tax',
  MONTHLY = 'monthly',
  PERCENTAGE_OF_BID = 'percentage-of-bid',
  PERCENTAGE_OF_SALE = 'percentage-of-sale',
}

export enum CostTiming {
  AT_SALE = 'at-sale',
  BEFORE_SALE = 'before-sale',
}

export function isRateKind(kind: CostLineKind): boolean {
  switch (kind) {
    case CostLineKind.AGGREGATE:
    case CostLineKind.FIXED:
    case CostLineKind.MONTHLY: {
      return false;
    }
    case CostLineKind.INCOME_TAX:
    case CostLineKind.PERCENTAGE_OF_BID:
    case CostLineKind.PERCENTAGE_OF_SALE: {
      return true;
    }
  }
}

export function canItemize(kind: CostLineKind): boolean {
  switch (kind) {
    case CostLineKind.AGGREGATE:
    case CostLineKind.INCOME_TAX: {
      return false;
    }
    case CostLineKind.FIXED:
    case CostLineKind.MONTHLY:
    case CostLineKind.PERCENTAGE_OF_BID:
    case CostLineKind.PERCENTAGE_OF_SALE: {
      return true;
    }
  }
}

export function lineParameter(line: CostLine): number | null {
  if (line.evidence.evidenceClass === EvidenceClass.MISSING) {
    return null;
  }
  return isRateKind(line.kind) ? line.rateInBasisPoints : line.amountInCents;
}

export function lineAmountBeforeTax(line: CostLine, context: LineContext): number {
  const parameter = lineParameter(line) ?? 0;
  switch (line.kind) {
    case CostLineKind.AGGREGATE:
    case CostLineKind.FIXED: {
      return parameter;
    }
    case CostLineKind.INCOME_TAX: {
      return 0;
    }
    case CostLineKind.MONTHLY: {
      return parameter * context.monthsToSale;
    }
    case CostLineKind.PERCENTAGE_OF_BID: {
      return percentageOfAmount(context.bidInCents, parameter);
    }
    case CostLineKind.PERCENTAGE_OF_SALE: {
      return percentageOfAmount(context.salePriceInCents, parameter);
    }
  }
}

export function incomeTaxAmount(line: CostLine, profitBeforeTaxInCents: number): number {
  if (line.kind !== CostLineKind.INCOME_TAX || profitBeforeTaxInCents <= 0) {
    return 0;
  }
  return percentageOfAmount(profitBeforeTaxInCents, lineParameter(line) ?? 0);
}

export type CostLine = {
  amountInCents: number | null;
  evidence: Evidence;
  group: CostGroup;
  isItemized: boolean;
  kind: CostLineKind;
  label: string;
  rateInBasisPoints: number | null;
  timing: CostTiming;
};

export type LineContext = {
  bidInCents: number;
  monthsToSale: number;
  salePriceInCents: number;
};
