import type { Evidence } from '#source/domain/evidence';
import { EvidenceClass } from '#source/domain/evidence';
import { percentageOfAmount } from '#source/domain/money';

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

export function isPaidBeforeSale(timing: CostTiming): boolean {
  switch (timing) {
    case CostTiming.AT_SALE:
      return false;
    case CostTiming.BEFORE_SALE:
      return true;
  }
}

export function isCarryingCost(group: CostGroup): boolean {
  switch (group) {
    case CostGroup.ACQUISITION:
    case CostGroup.EXIT:
    case CostGroup.REGULARIZATION:
    case CostGroup.RENOVATION:
    case CostGroup.TAX:
      return false;
    case CostGroup.CARRYING:
      return true;
  }
}

export function isAggregateKind(kind: CostLineKind): boolean {
  switch (kind) {
    case CostLineKind.AGGREGATE:
      return true;
    case CostLineKind.FIXED:
    case CostLineKind.INCOME_TAX:
    case CostLineKind.MONTHLY:
    case CostLineKind.PERCENTAGE_OF_BID:
    case CostLineKind.PERCENTAGE_OF_SALE:
      return false;
  }
}

export function isRateKind(kind: CostLineKind): boolean {
  switch (kind) {
    case CostLineKind.AGGREGATE:
    case CostLineKind.FIXED:
    case CostLineKind.MONTHLY:
      return false;
    case CostLineKind.INCOME_TAX:
    case CostLineKind.PERCENTAGE_OF_BID:
    case CostLineKind.PERCENTAGE_OF_SALE:
      return true;
  }
}

export function canItemize(kind: CostLineKind): boolean {
  switch (kind) {
    case CostLineKind.AGGREGATE:
    case CostLineKind.INCOME_TAX:
      return false;
    case CostLineKind.FIXED:
    case CostLineKind.MONTHLY:
    case CostLineKind.PERCENTAGE_OF_BID:
    case CostLineKind.PERCENTAGE_OF_SALE:
      return true;
  }
}

export function lineParameter(line: CostLine): number | null {
  switch (line.evidence.evidenceClass) {
    case EvidenceClass.CONFIRMED:
    case EvidenceClass.HYPOTHESIS:
    case EvidenceClass.REPORTED:
      return isRateKind(line.kind) ? line.rateInBasisPoints : line.amountInCents;
    case EvidenceClass.MISSING:
      return null;
  }
}

export function lineAmountBeforeTax(line: CostLine, context: LineContext): number {
  const parameter = lineParameter(line) ?? 0;
  switch (line.kind) {
    case CostLineKind.AGGREGATE:
    case CostLineKind.FIXED:
      return parameter;
    case CostLineKind.INCOME_TAX:
      return 0;
    case CostLineKind.MONTHLY:
      return parameter * context.monthsToSale;
    case CostLineKind.PERCENTAGE_OF_BID:
      return percentageOfAmount(context.bidInCents, parameter);
    case CostLineKind.PERCENTAGE_OF_SALE:
      return percentageOfAmount(context.salePriceInCents, parameter);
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
