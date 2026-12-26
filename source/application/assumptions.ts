import type {
  CityPrice,
  GroupAssumptions,
  StoredCostLine,
  StoredScenario,
} from '#source/application/stored-records';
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
import { areaOf, isApartment, normalizedPlaceName, usesUrbanAreaPrices } from '#source/domain/lot';
import {
  isShareInBasisPoints,
  isWholeOrNull,
  percentageOfAmount,
  roundedQuotient,
} from '#source/domain/money';
import { Occupancy } from '#source/domain/sale-terms';

const AMOUNT_PROBLEM = 'amount';
const CITY_PRICE_PROBLEM = 'city-price';
const assumptionNames = {
  [TemplateItem.AUCTIONEER_COMMISSION]: 'auctioneerCommissionInBasisPoints',
  [TemplateItem.BROKERAGE]: 'brokerageInBasisPoints',
  [TemplateItem.CONDOMINIUM_FEE]: 'condominiumFeePerMonthInCents',
  [TemplateItem.DEED_AND_REGISTRATION]: 'deedAndRegistrationInCents',
  [TemplateItem.DOCUMENTS]: 'documentsInCents',
  [TemplateItem.EVICTION]: 'evictionInCents',
  [TemplateItem.EVICTION_FEES]: 'evictionFeesInCents',
  [TemplateItem.INCOME_TAX]: 'incomeTaxInBasisPoints',
  [TemplateItem.LEGAL_ADVISORY]: 'legalAdvisoryInBasisPoints',
  [TemplateItem.MUNICIPAL_PROPERTY_TAX]: 'municipalPropertyTaxPerMonthInCents',
  [TemplateItem.PROPERTY_TRANSFER_TAX]: 'propertyTransferTaxInBasisPoints',
  [TemplateItem.RENOVATION]: 'renovationInCents',
} as const satisfies Record<TemplateItem, keyof GroupAssumptions>;
const freeItemChecks: Readonly<Partial<Record<TemplateItem, (lot: Lot) => boolean>>> = {
  [TemplateItem.AUCTIONEER_COMMISSION]: (lot) => !chargesCommission(lot.saleType),
  [TemplateItem.CONDOMINIUM_FEE]: (lot) => !isApartment(lot.kind),
  [TemplateItem.RENOVATION]: (lot) => !usesUrbanAreaPrices(lot.kind),
};
const percentageAssumptions = [
  'appraisalShareInBasisPoints',
  'auctioneerCommissionInBasisPoints',
  'brokerageInBasisPoints',
  'incomeTaxInBasisPoints',
  'legalAdvisoryInBasisPoints',
  'propertyTransferTaxInBasisPoints',
  'targetReturnInBasisPoints',
] as const satisfies ReadonlyArray<keyof GroupAssumptions>;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100n;
const STATE_PATTERN = /^[A-Z]{2}$/u;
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
  const isValid = Object.values(numbers).every((value) => isWholeOrNull(value));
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
      STATE_PATTERN.test(price.state) &&
      isWholeOrNull(price.pricePerSquareMeterInCents),
  );
  if (!isEveryPriceValid) {
    throw new ValidationError([CITY_PRICE_PROBLEM]);
  }
  return { ...assumptions, cityPrices: cleaned };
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
    if (lowest != null && estimate.value >= lowest.value) {
      continue;
    }
    lowest = estimate;
  }
  return lowest;
}

function cityPriceOf(lot: Lot, cityPrices: ReadonlyArray<CityPrice>): CityPrice | null {
  if (cityPrices.length === 0) {
    return null;
  }
  const city = normalizedPlaceName(lot.city ?? '');
  const neighborhood = normalizedPlaceName(lot.neighborhood);
  if (city.length === 0) {
    return null;
  }
  const prices = cityPrices.filter(
    (price) => price.state === lot.state && normalizedPlaceName(price.city) === city,
  );
  const ownPrice = neighborhood.length === 0 ? null : priceOfNeighborhood(prices, neighborhood);
  return ownPrice ?? priceOfNeighborhood(prices, '');
}

function priceOfNeighborhood(
  prices: ReadonlyArray<CityPrice>,
  neighborhood: string,
): CityPrice | null {
  return prices.find((price) => normalizedPlaceName(price.neighborhood) === neighborhood) ?? null;
}

function areaAmount(perSquareMeterInCents: number, lot: Lot): number | null {
  const squareDecimeters = areaOf(lot);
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
  return isFreeFor(item, facts.lot) ? 0 : assumedParameter(systemDefaults, item, facts);
}

function isFreeFor(item: TemplateItem, lot: Lot): boolean {
  return freeItemChecks[item]?.(lot) ?? false;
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
  if (isVacant && (item === TemplateItem.EVICTION || item === TemplateItem.EVICTION_FEES)) {
    return 0;
  }
  const ownAmount =
    item === TemplateItem.RENOVATION && usesUrbanAreaPrices(facts.lot.kind)
      ? renovationAmount(assumptions, facts.lot)
      : null;
  return ownAmount ?? assumptions[assumptionNames[item]];
}

function renovationAmount(assumptions: GroupAssumptions, lot: Lot): number | null {
  const perSquareMeterInCents = assumptions.renovationPerSquareMeterInCents;
  return perSquareMeterInCents == null ? null : areaAmount(perSquareMeterInCents, lot);
}

function assumedEvidence(isDefault: boolean): Evidence {
  return {
    evidenceClass: EvidenceClass.HYPOTHESIS,
    source: isDefault ? defaultSource() : assumptionSource(),
  };
}

type AssumedValue = { isDefault: boolean; value: number };

type LineFacts = { lot: Lot; occupancy: Occupancy };
