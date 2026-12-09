import type {
  GroupAssumptions,
  StoredCostLine,
  StoredScenario,
} from "#source/application/ports.ts";
import type { Evidence } from "#source/domain/evidence.ts";
import type { Lot } from "#source/domain/lot.ts";
import { assumptionSource, costTemplate, TemplateItem } from "#source/application/cost-template.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { isRateKind } from "#source/domain/cost-line.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { percentageOfAmount } from "#source/domain/money.ts";

const AMOUNT_PROBLEM = "amount";

export function emptyAssumptions(): GroupAssumptions {
  return {
    appraisalShareInBasisPoints: null,
    auctioneerCommissionInBasisPoints: null,
    brokerageInBasisPoints: null,
    condominiumFeePerMonthInCents: null,
    deedAndRegistrationInCents: null,
    incomeTaxInBasisPoints: null,
    monthsToSale: null,
    municipalPropertyTaxPerMonthInCents: null,
    propertyTransferTaxInBasisPoints: null,
    renovationInCents: null,
    targetReturnInBasisPoints: null,
  };
}

export function checkedAssumptions(assumptions: GroupAssumptions): GroupAssumptions {
  const isValid = Object.values(assumptions).every(
    (value) => value == null || (Number.isSafeInteger(value) && value >= 0),
  );
  if (!isValid) {
    throw new ValidationError([AMOUNT_PROBLEM]);
  }
  return assumptions;
}

export function assumedScenario(
  stored: StoredScenario,
  lot: Lot,
  assumptions: GroupAssumptions,
): StoredScenario {
  const isSalePriceMissing = stored.salePriceEvidence.evidenceClass === EvidenceClass.MISSING;
  const { appraisalShareInBasisPoints } = assumptions;
  const { appraisalValueInCents } = lot;
  const shouldEstimateSalePrice =
    isSalePriceMissing && appraisalShareInBasisPoints != null && appraisalValueInCents != null;
  return {
    ...stored,
    costLines: stored.costLines.map((line) => assumedLine(line, assumptions)),
    monthsToSale: stored.monthsToSale ?? assumptions.monthsToSale,
    salePriceEvidence: shouldEstimateSalePrice ? assumedEvidence() : stored.salePriceEvidence,
    salePriceInCents: shouldEstimateSalePrice
      ? percentageOfAmount(appraisalValueInCents, appraisalShareInBasisPoints)
      : stored.salePriceInCents,
  };
}

function assumedLine(line: StoredCostLine, assumptions: GroupAssumptions): StoredCostLine {
  if (line.evidence.evidenceClass !== EvidenceClass.MISSING) {
    return line;
  }
  const item = templateItemOf(line);
  const parameter = item == null ? null : assumedParameter(assumptions, item);
  if (parameter == null) {
    return line;
  }
  return isRateKind(line.kind)
    ? { ...line, evidence: assumedEvidence(), rateInBasisPoints: parameter }
    : { ...line, amountInCents: parameter, evidence: assumedEvidence() };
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

function assumedParameter(assumptions: GroupAssumptions, item: TemplateItem): number | null {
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
      return assumptions.renovationInCents;
    }
  }
}

function assumedEvidence(): Evidence {
  return { evidenceClass: EvidenceClass.HYPOTHESIS, source: assumptionSource() };
}
