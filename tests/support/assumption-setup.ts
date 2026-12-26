import type { GroupAssumptions } from '#source/application/stored-records';

export const COMMISSION_IN_BASIS_POINTS = 500;
export const MONTHS_TO_SALE = 12;
export const RENOVATION_IN_CENTS = 1_000_000;
export const TARGET_RETURN_IN_BASIS_POINTS = 2000;
export const WHOLE_APPRAISAL_IN_BASIS_POINTS = 10_000;

export function groupAssumptions(overrides: Partial<GroupAssumptions> = {}): GroupAssumptions {
  return {
    appraisalShareInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS,
    auctioneerCommissionInBasisPoints: COMMISSION_IN_BASIS_POINTS,
    brokerageInBasisPoints: 600,
    cityPrices: [],
    condominiumFeePerMonthInCents: 40_000,
    deedAndRegistrationInCents: 250_000,
    documentsInCents: 0,
    evictionFeesInCents: 0,
    evictionInCents: 0,
    incomeTaxInBasisPoints: 1500,
    legalAdvisoryInBasisPoints: 0,
    monthsToSale: MONTHS_TO_SALE,
    municipalPropertyTaxPerMonthInCents: 10_000,
    propertyTransferTaxInBasisPoints: 300,
    renovationInCents: RENOVATION_IN_CENTS,
    renovationPerSquareMeterInCents: null,
    targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS,
    ...overrides,
  };
}
