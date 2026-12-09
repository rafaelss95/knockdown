import type {
  CityPrice,
  GroupAssumptions,
  StoredCostLine,
  StoredScenario,
} from "#source/application/ports.ts";
import type { Evidence } from "#source/domain/evidence.ts";
import type { Lot } from "#source/domain/lot.ts";
import {
  assumptionSource,
  costTemplate,
  defaultSource,
  TemplateItem,
} from "#source/application/cost-template.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { isRateKind } from "#source/domain/cost-line.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { normalizedPlaceName, PropertyKind } from "#source/domain/lot.ts";
import { percentageOfAmount, roundedQuotient } from "#source/domain/money.ts";

const AMOUNT_PROBLEM = "amount";
const CITY_PRICE_PROBLEM = "city-price";
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100n;
const statePattern = /^[A-Z]{2}$/u;
const systemDefaults: GroupAssumptions = {
  appraisalShareInBasisPoints: 9000,
  auctioneerCommissionInBasisPoints: 500,
  brokerageInBasisPoints: 600,
  cityPrices: [],
  condominiumFeePerMonthInCents: 30_000,
  deedAndRegistrationInCents: 300_000,
  incomeTaxInBasisPoints: 1500,
  monthsToSale: 12,
  municipalPropertyTaxPerMonthInCents: 8000,
  propertyTransferTaxInBasisPoints: 300,
  renovationInCents: null,
  renovationPerSquareMeterInCents: 20_000,
  targetReturnInBasisPoints: 2000,
};

export function defaultAssumptions(): GroupAssumptions {
  return systemDefaults;
}

export function targetReturnOf(assumptions: GroupAssumptions): number | null {
  return assumptions.targetReturnInBasisPoints ?? systemDefaults.targetReturnInBasisPoints;
}

export function usesDefaultTarget(assumptions: GroupAssumptions): boolean {
  return assumptions.targetReturnInBasisPoints == null;
}

export function emptyAssumptions(): GroupAssumptions {
  return {
    appraisalShareInBasisPoints: null,
    auctioneerCommissionInBasisPoints: null,
    brokerageInBasisPoints: null,
    cityPrices: [],
    condominiumFeePerMonthInCents: null,
    deedAndRegistrationInCents: null,
    incomeTaxInBasisPoints: null,
    monthsToSale: null,
    municipalPropertyTaxPerMonthInCents: null,
    propertyTransferTaxInBasisPoints: null,
    renovationInCents: null,
    renovationPerSquareMeterInCents: null,
    targetReturnInBasisPoints: null,
  };
}

export function checkedAssumptions(assumptions: GroupAssumptions): GroupAssumptions {
  const { cityPrices, ...numbers } = assumptions;
  const isValid = Object.values(numbers).every((value) => value == null || isAmount(value));
  if (!isValid) {
    throw new ValidationError([AMOUNT_PROBLEM]);
  }
  const cleaned = cityPrices.map((price) => ({
    city: price.city.trim(),
    district: price.district.trim(),
    pricePerSquareMeterInCents: price.pricePerSquareMeterInCents,
    state: price.state.trim().toUpperCase(),
  }));
  const isEveryPriceValid = cleaned.every(
    (price) =>
      price.city.length > 0 &&
      statePattern.test(price.state) &&
      isAmount(price.pricePerSquareMeterInCents),
  );
  if (!isEveryPriceValid) {
    throw new ValidationError([CITY_PRICE_PROBLEM]);
  }
  return { ...assumptions, cityPrices: cleaned };
}

function isAmount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

export function assumedScenario(
  stored: StoredScenario,
  lot: Lot,
  assumptions: GroupAssumptions,
): StoredScenario {
  const isSalePriceMissing = stored.salePriceEvidence.evidenceClass === EvidenceClass.MISSING;
  const estimate = isSalePriceMissing ? estimatedSalePriceOf(lot, assumptions) : null;
  return {
    ...stored,
    costLines: stored.costLines.map((line) => assumedLine(line, lot, assumptions)),
    monthsToSale: stored.monthsToSale ?? assumptions.monthsToSale ?? systemDefaults.monthsToSale,
    salePriceEvidence:
      estimate == null ? stored.salePriceEvidence : assumedEvidence(estimate.isDefault),
    salePriceInCents: estimate?.value ?? stored.salePriceInCents,
  };
}

function estimatedSalePriceOf(lot: Lot, assumptions: GroupAssumptions): AssumedValue | null {
  const estimates: AssumedValue[] = [];
  const share = assumptions.appraisalShareInBasisPoints;
  const appliedShare = share ?? systemDefaults.appraisalShareInBasisPoints;
  if (appliedShare != null && lot.appraisalValueInCents != null) {
    estimates.push({
      isDefault: share == null,
      value: percentageOfAmount(lot.appraisalValueInCents, appliedShare),
    });
  }
  const cityPrice =
    lot.kind === PropertyKind.LAND ? null : cityPriceOf(lot, assumptions.cityPrices);
  const cityEstimate =
    cityPrice == null ? null : areaAmount(cityPrice.pricePerSquareMeterInCents, lot);
  if (cityEstimate != null) {
    estimates.push({ isDefault: false, value: cityEstimate });
  }
  let lowest: AssumedValue | null = null;
  for (const estimate of estimates) {
    if (lowest == null || estimate.value < lowest.value) {
      lowest = estimate;
    }
  }
  return lowest;
}

function cityPriceOf(lot: Lot, cityPrices: readonly CityPrice[]): CityPrice | null {
  const city = normalizedPlaceName(lot.city ?? "");
  if (city.length === 0) {
    return null;
  }
  const district = normalizedPlaceName(lot.district);
  let cityWide: CityPrice | null = null;
  for (const price of cityPrices) {
    if (price.state !== lot.state || normalizedPlaceName(price.city) !== city) {
      continue;
    }
    const priceDistrict = normalizedPlaceName(price.district);
    if (priceDistrict.length === 0) {
      cityWide ??= price;
      continue;
    }
    if (district.length > 0 && priceDistrict === district) {
      return price;
    }
  }
  return cityWide;
}

function areaAmount(perSquareMeterInCents: number, lot: Lot): number | null {
  const squareDecimeters = lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters;
  if (squareDecimeters == null) {
    return null;
  }
  return roundedQuotient(
    BigInt(perSquareMeterInCents) * BigInt(squareDecimeters),
    SQUARE_DECIMETERS_PER_SQUARE_METER,
  );
}

function assumedLine(
  line: StoredCostLine,
  lot: Lot,
  assumptions: GroupAssumptions,
): StoredCostLine {
  if (line.evidence.evidenceClass !== EvidenceClass.MISSING) {
    return line;
  }
  const item = templateItemOf(line);
  if (item == null) {
    return line;
  }
  const own = assumedParameter(assumptions, item, lot);
  const parameter = own == null ? defaultParameter(item, lot) : { isDefault: false, value: own };
  if (parameter == null) {
    return line;
  }
  const evidence = assumedEvidence(parameter.isDefault);
  return isRateKind(line.kind)
    ? { ...line, evidence, rateInBasisPoints: parameter.value }
    : { ...line, amountInCents: parameter.value, evidence };
}

function defaultParameter(item: TemplateItem, lot: Lot): AssumedValue | null {
  const value = defaultValue(item, lot);
  return value == null ? null : { isDefault: true, value };
}

function defaultValue(item: TemplateItem, lot: Lot): number | null {
  switch (item) {
    case TemplateItem.AUCTIONEER_COMMISSION: {
      return lot.saleType === SaleType.DIRECT_SALE
        ? 0
        : systemDefaults.auctioneerCommissionInBasisPoints;
    }
    case TemplateItem.CONDOMINIUM_FEE: {
      return lot.kind === PropertyKind.APARTMENT ? systemDefaults.condominiumFeePerMonthInCents : 0;
    }
    case TemplateItem.RENOVATION: {
      const perSquareMeterInCents = systemDefaults.renovationPerSquareMeterInCents;
      if (lot.kind === PropertyKind.LAND) {
        return 0;
      }
      return perSquareMeterInCents == null ? null : areaAmount(perSquareMeterInCents, lot);
    }
    case TemplateItem.BROKERAGE:
    case TemplateItem.DEED_AND_REGISTRATION:
    case TemplateItem.INCOME_TAX:
    case TemplateItem.MUNICIPAL_PROPERTY_TAX:
    case TemplateItem.PROPERTY_TRANSFER_TAX: {
      return assumedParameter(systemDefaults, item, lot);
    }
  }
}

function templateItemOf(line: StoredCostLine): TemplateItem | null {
  const match = costTemplate().find(
    (templateLine) =>
      templateLine.label === line.label &&
      templateLine.kind === line.kind &&
      templateLine.group === line.group,
  );
  return match?.item ?? null;
}

function assumedParameter(
  assumptions: GroupAssumptions,
  item: TemplateItem,
  lot: Lot,
): number | null {
  switch (item) {
    case TemplateItem.AUCTIONEER_COMMISSION: {
      return assumptions.auctioneerCommissionInBasisPoints;
    }
    case TemplateItem.BROKERAGE: {
      return assumptions.brokerageInBasisPoints;
    }
    case TemplateItem.CONDOMINIUM_FEE: {
      return assumptions.condominiumFeePerMonthInCents;
    }
    case TemplateItem.DEED_AND_REGISTRATION: {
      return assumptions.deedAndRegistrationInCents;
    }
    case TemplateItem.INCOME_TAX: {
      return assumptions.incomeTaxInBasisPoints;
    }
    case TemplateItem.MUNICIPAL_PROPERTY_TAX: {
      return assumptions.municipalPropertyTaxPerMonthInCents;
    }
    case TemplateItem.PROPERTY_TRANSFER_TAX: {
      return assumptions.propertyTransferTaxInBasisPoints;
    }
    case TemplateItem.RENOVATION: {
      const perSquareMeterInCents = assumptions.renovationPerSquareMeterInCents;
      const byArea = perSquareMeterInCents == null ? null : areaAmount(perSquareMeterInCents, lot);
      return byArea ?? assumptions.renovationInCents;
    }
  }
}

function assumedEvidence(isDefault: boolean): Evidence {
  return {
    evidenceClass: EvidenceClass.HYPOTHESIS,
    source: isDefault ? defaultSource() : assumptionSource(),
  };
}

type AssumedValue = {
  isDefault: boolean;
  value: number;
};
