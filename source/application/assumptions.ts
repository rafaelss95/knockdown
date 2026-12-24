import type {
  CityPrice,
  GroupAssumptions,
  StoredCostLine,
  StoredScenario,
} from '#source/application/ports';
import type { Evidence } from '#source/domain/evidence';
import type { Lot } from '#source/domain/lot';
import {
  assumptionSource,
  costTemplate,
  defaultSource,
  TemplateItem,
} from '#source/application/cost-template';
import { ValidationError } from '#source/application/validation-error';
import { isRateKind } from '#source/domain/cost-line';
import { chargesCommission } from '#source/domain/diligence';
import { EvidenceClass, isMissing } from '#source/domain/evidence';
import { isApartment, normalizedPlaceName, usesUrbanAreaPrices } from '#source/domain/lot';
import { isShareInBasisPoints, percentageOfAmount, roundedQuotient } from '#source/domain/money';
import { Occupancy } from '#source/domain/sale-terms';

const AMOUNT_PROBLEM = 'amount';
const CITY_PRICE_PROBLEM = 'city-price';
const percentageAssumptions = [
  'appraisalShareInBasisPoints',
  'auctioneerCommissionInBasisPoints',
  'brokerageInBasisPoints',
  'incomeTaxInBasisPoints',
  'legalAdvisoryInBasisPoints',
  'propertyTransferTaxInBasisPoints',
  'targetReturnInBasisPoints',
] as const satisfies readonly (keyof GroupAssumptions)[];
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100n;
const statePattern = /^[A-Z]{2}$/u;
export const DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS = 500;
const systemDefaults: GroupAssumptions = {
  appraisalShareInBasisPoints: 9000,
  auctioneerCommissionInBasisPoints: DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS,
  brokerageInBasisPoints: 600,
  cityPrices: [],
  condominiumFeePerMonthInCents: 30_000,
  deedAndRegistrationInCents: 300_000,
  documentsInCents: 50_000,
  evictionFeesInCents: 100_000,
  evictionInCents: 300_000,
  incomeTaxInBasisPoints: 1500,
  legalAdvisoryInBasisPoints: 500,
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
    documentsInCents: null,
    evictionFeesInCents: null,
    evictionInCents: null,
    incomeTaxInBasisPoints: null,
    legalAdvisoryInBasisPoints: null,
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
  if (!percentageAssumptions.every((name) => isShareOrNull(assumptions[name]))) {
    throw new ValidationError(['percentage']);
  }
  const cleaned = cityPrices.map((price) => ({
    city: price.city.trim(),
    neighborhood: price.neighborhood.trim(),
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

function isShareOrNull(value: number | null): boolean {
  return value == null || isShareInBasisPoints(value);
}

export function assumedScenario(
  stored: StoredScenario,
  lot: Lot,
  assumptions: GroupAssumptions,
  occupancy: Occupancy,
): StoredScenario {
  const facts = { lot, occupancy };
  const isSalePriceMissing = stored.salePriceEvidence.evidenceClass === EvidenceClass.MISSING;
  const estimate = isSalePriceMissing ? estimatedSalePriceOf(lot, assumptions) : null;
  return {
    ...stored,
    costLines: stored.costLines.map((line) => assumedLine(line, facts, assumptions)),
    monthsToSale: stored.monthsToSale ?? assumptions.monthsToSale ?? systemDefaults.monthsToSale,
    salePriceEvidence:
      estimate == null ? stored.salePriceEvidence : assumedEvidence(estimate.isDefault),
    salePriceInCents: estimate?.value ?? stored.salePriceInCents,
  };
}

export function usesGroupAssumptions(
  stored: StoredScenario,
  lot: Lot,
  assumptions: GroupAssumptions,
  occupancy: Occupancy,
): boolean {
  const isMonthsFromGroup = stored.monthsToSale == null && assumptions.monthsToSale != null;
  if (assumptions.targetReturnInBasisPoints != null || isMonthsFromGroup) {
    return true;
  }
  return !isSameScenario(
    assumedScenario(stored, lot, assumptions, occupancy),
    assumedScenario(stored, lot, emptyAssumptions(), occupancy),
  );
}

function isSameScenario(one: StoredScenario, other: StoredScenario): boolean {
  return (
    one.salePriceInCents === other.salePriceInCents &&
    one.salePriceEvidence.source === other.salePriceEvidence.source &&
    one.costLines.every((line, index) => isSameLine(line, other.costLines.at(index)))
  );
}

function isSameLine(one: StoredCostLine, other: StoredCostLine | undefined): boolean {
  return (
    other != null &&
    one.amountInCents === other.amountInCents &&
    one.rateInBasisPoints === other.rateInBasisPoints &&
    one.evidence.source === other.evidence.source
  );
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
  const cityPrice = usesUrbanAreaPrices(lot.kind) ? cityPriceOf(lot, assumptions.cityPrices) : null;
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
  if (cityPrices.length === 0) {
    return null;
  }
  const city = normalizedPlaceName(lot.city ?? '');
  if (city.length === 0) {
    return null;
  }
  const neighborhood = normalizedPlaceName(lot.neighborhood);
  let cityWide: CityPrice | null = null;
  for (const price of cityPrices) {
    if (price.state !== lot.state || normalizedPlaceName(price.city) !== city) {
      continue;
    }
    const priceNeighborhood = normalizedPlaceName(price.neighborhood);
    if (priceNeighborhood.length === 0) {
      cityWide ??= price;
      continue;
    }
    if (neighborhood.length > 0 && priceNeighborhood === neighborhood) {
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
  facts: LineFacts,
  assumptions: GroupAssumptions,
): StoredCostLine {
  if (!isMissing(line.evidence.evidenceClass)) {
    return line;
  }
  const item = templateItemOf(line);
  if (item == null) {
    return line;
  }
  const own = assumedParameter(assumptions, item, facts);
  const parameter = own == null ? defaultParameter(item, facts) : { isDefault: false, value: own };
  if (parameter == null) {
    return line;
  }
  const evidence = assumedEvidence(parameter.isDefault);
  return isRateKind(line.kind)
    ? { ...line, evidence, rateInBasisPoints: parameter.value }
    : { ...line, amountInCents: parameter.value, evidence };
}

function defaultParameter(item: TemplateItem, facts: LineFacts): AssumedValue | null {
  const value = defaultValue(item, facts);
  return value == null ? null : { isDefault: true, value };
}

function defaultValue(item: TemplateItem, facts: LineFacts): number | null {
  const { lot } = facts;
  switch (item) {
    case TemplateItem.AUCTIONEER_COMMISSION:
      return chargesCommission(lot.saleType) ? systemDefaults.auctioneerCommissionInBasisPoints : 0;
    case TemplateItem.CONDOMINIUM_FEE:
      return isApartment(lot.kind) ? systemDefaults.condominiumFeePerMonthInCents : 0;
    case TemplateItem.RENOVATION: {
      const perSquareMeterInCents = systemDefaults.renovationPerSquareMeterInCents;
      if (!usesUrbanAreaPrices(lot.kind)) {
        return 0;
      }
      return perSquareMeterInCents == null ? null : areaAmount(perSquareMeterInCents, lot);
    }
    case TemplateItem.BROKERAGE:
    case TemplateItem.DEED_AND_REGISTRATION:
    case TemplateItem.DOCUMENTS:
    case TemplateItem.EVICTION:
    case TemplateItem.EVICTION_FEES:
    case TemplateItem.INCOME_TAX:
    case TemplateItem.LEGAL_ADVISORY:
    case TemplateItem.MUNICIPAL_PROPERTY_TAX:
    case TemplateItem.PROPERTY_TRANSFER_TAX:
      return assumedParameter(systemDefaults, item, facts);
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
  facts: LineFacts,
): number | null {
  const isVacant = facts.occupancy === Occupancy.VACANT;
  switch (item) {
    case TemplateItem.AUCTIONEER_COMMISSION:
      return assumptions.auctioneerCommissionInBasisPoints;
    case TemplateItem.BROKERAGE:
      return assumptions.brokerageInBasisPoints;
    case TemplateItem.CONDOMINIUM_FEE:
      return assumptions.condominiumFeePerMonthInCents;
    case TemplateItem.DEED_AND_REGISTRATION:
      return assumptions.deedAndRegistrationInCents;
    case TemplateItem.DOCUMENTS:
      return assumptions.documentsInCents;
    case TemplateItem.EVICTION:
      return isVacant ? 0 : assumptions.evictionInCents;
    case TemplateItem.EVICTION_FEES:
      return isVacant ? 0 : assumptions.evictionFeesInCents;
    case TemplateItem.INCOME_TAX:
      return assumptions.incomeTaxInBasisPoints;
    case TemplateItem.LEGAL_ADVISORY:
      return assumptions.legalAdvisoryInBasisPoints;
    case TemplateItem.MUNICIPAL_PROPERTY_TAX:
      return assumptions.municipalPropertyTaxPerMonthInCents;
    case TemplateItem.PROPERTY_TRANSFER_TAX:
      return assumptions.propertyTransferTaxInBasisPoints;
    case TemplateItem.RENOVATION: {
      const perSquareMeterInCents = usesUrbanAreaPrices(facts.lot.kind)
        ? assumptions.renovationPerSquareMeterInCents
        : null;
      const byArea =
        perSquareMeterInCents == null ? null : areaAmount(perSquareMeterInCents, facts.lot);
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

type AssumedValue = { isDefault: boolean; value: number };

type LineFacts = { lot: Lot; occupancy: Occupancy };
