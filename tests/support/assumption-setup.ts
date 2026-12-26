import type { GroupAssumptions } from '#source/application/stored-records';

const BROKERAGE_IN_BASIS_POINTS = 600;
export const COMMISSION_IN_BASIS_POINTS = 500;
const CONDOMINIUM_FEE_IN_CENTS = 40_000;
const DEED_IN_CENTS = 250_000;
const INCOME_TAX_IN_BASIS_POINTS = 1500;
export const MONTHS_TO_SALE = 12;
const PROPERTY_TAX_IN_CENTS = 10_000;
export const RENOVATION_IN_CENTS = 1_000_000;
export const TARGET_RETURN_IN_BASIS_POINTS = 2000;
const TRANSFER_TAX_IN_BASIS_POINTS = 300;
export const WHOLE_APPRAISAL_IN_BASIS_POINTS = 10_000;

export function groupAssumptions(overrides: Partial<GroupAssumptions> = {}): GroupAssumptions {
  return {
    appraisalShareInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS,
    auctioneerCommissionInBasisPoints: COMMISSION_IN_BASIS_POINTS,
    brokerageInBasisPoints: BROKERAGE_IN_BASIS_POINTS,
    cityPrices: [],
    condominiumFeePerMonthInCents: CONDOMINIUM_FEE_IN_CENTS,
    deedAndRegistrationInCents: DEED_IN_CENTS,
    documentsInCents: 0,
    evictionFeesInCents: 0,
    evictionInCents: 0,
    incomeTaxInBasisPoints: INCOME_TAX_IN_BASIS_POINTS,
    legalAdvisoryInBasisPoints: 0,
    monthsToSale: MONTHS_TO_SALE,
    municipalPropertyTaxPerMonthInCents: PROPERTY_TAX_IN_CENTS,
    propertyTransferTaxInBasisPoints: TRANSFER_TAX_IN_BASIS_POINTS,
    renovationInCents: RENOVATION_IN_CENTS,
    renovationPerSquareMeterInCents: null,
    targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS,
    ...overrides,
  };
}
