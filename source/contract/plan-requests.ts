import type { NullishSchema, ObjectSchema } from 'valibot';
import { nullish, object } from 'valibot';
import type {
  AssumptionsRequest,
  CostLineRequest,
  DealMemberRequest,
  DealTermsRequest,
  GroupSimulationRequest,
  ScenarioRequest,
} from '#source/contract/api';
import type { DefaultEnumField, RequestReader, TextField } from '#source/contract/request-fields';
import {
  BODY_PROBLEM,
  checkField,
  defaultEnumField,
  defaultNumberField,
  enumField,
  fieldsReader,
  listField,
  numberField,
  optionalEnumField,
  optionalNumberField,
  requestReader,
  textField,
} from '#source/contract/request-fields';
import { CostGroup, CostLineKind, CostTiming, isRateKind } from '#source/domain/cost-line';
import { EvidenceClass } from '#source/domain/evidence';
import { NumberKind, TextKind } from '#source/domain/field-limits';
import { MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group';

const AMOUNT_PROBLEM = 'amount';
const CITY_PRICE_PROBLEM = 'city-price';
const CONTRIBUTIONS_PROBLEM = 'contributions';
const MEMBER_PROBLEM = 'member';
const MONTHS_TO_SALE_PROBLEM = 'months-to-sale';
const SHARE_MODE_PROBLEM = 'share-mode';
const TARGET_PROFIT_PROBLEM = 'target-profit';
const cityPrice = object(
  {
    city: textField(TextKind.LINE, CITY_PRICE_PROBLEM),
    neighborhood: textField(TextKind.LINE, CITY_PRICE_PROBLEM),
    pricePerSquareMeterInCents: numberField(
      NumberKind.AMOUNT,
      CITY_PRICE_PROBLEM,
      CITY_PRICE_PROBLEM,
    ),
    state: textField(TextKind.STATE, CITY_PRICE_PROBLEM),
  },
  CITY_PRICE_PROBLEM,
);
const percentageInBasisPoints = optionalNumberField(NumberKind.PERCENTAGE);
export const parseAssumptionsRequest: RequestReader<AssumptionsRequest> = fieldsReader(
  object({
    appraisalShareInBasisPoints: percentageInBasisPoints,
    auctioneerCommissionInBasisPoints: percentageInBasisPoints,
    brokerageInBasisPoints: percentageInBasisPoints,
    cityPrices: listField(cityPrice),
    condominiumFeePerMonthInCents: optionalNumberField(NumberKind.AMOUNT),
    deedAndRegistrationInCents: optionalNumberField(NumberKind.AMOUNT),
    documentsInCents: optionalNumberField(NumberKind.AMOUNT),
    evictionFeesInCents: optionalNumberField(NumberKind.AMOUNT),
    evictionInCents: optionalNumberField(NumberKind.AMOUNT),
    incomeTaxInBasisPoints: percentageInBasisPoints,
    legalAdvisoryInBasisPoints: percentageInBasisPoints,
    monthsToSale: optionalNumberField(NumberKind.COUNT, AMOUNT_PROBLEM),
    municipalPropertyTaxPerMonthInCents: optionalNumberField(NumberKind.AMOUNT),
    propertyTransferTaxInBasisPoints: percentageInBasisPoints,
    renovationInCents: optionalNumberField(NumberKind.AMOUNT),
    renovationPerSquareMeterInCents: optionalNumberField(NumberKind.AMOUNT),
    targetReturnInBasisPoints: percentageInBasisPoints,
  }),
);

export const parseCostLineRequest: RequestReader<CostLineRequest> = requestReader(
  object({
    amountInCents: optionalNumberField(NumberKind.AMOUNT),
    evidence: evidencePart(EvidenceClass.HYPOTHESIS),
    group: defaultEnumField(CostGroup, CostGroup.ACQUISITION),
    isItemized: checkField(),
    kind: defaultEnumField(CostLineKind, CostLineKind.FIXED),
    label: textField(TextKind.LINE),
    rateInBasisPoints: percentageInBasisPoints,
    timing: defaultEnumField(CostTiming, CostTiming.BEFORE_SALE),
  }),
  (fields) => ({
    ...fields,
    amountInCents: isRateKind(fields.kind) ? null : fields.amountInCents,
    rateInBasisPoints: isRateKind(fields.kind) ? fields.rateInBasisPoints : null,
  }),
);

export const parseDealMemberRequest: RequestReader<DealMemberRequest> = fieldsReader(
  object({
    maximumContributionInCents: optionalNumberField(NumberKind.AMOUNT, MEMBER_PROBLEM),
    role: defaultEnumField(MemberRole, MemberRole.MEMBER),
    typedShareInBasisPoints: percentageInBasisPoints,
  }),
);

export const parseDealTermsRequest: RequestReader<DealTermsRequest> = fieldsReader(
  object({
    exitRule: textField(TextKind.DESCRIPTION),
    purchaseStructure: optionalEnumField(PurchaseStructure),
  }),
);

const contributionInCents = numberField(
  NumberKind.AMOUNT,
  CONTRIBUTIONS_PROBLEM,
  CONTRIBUTIONS_PROBLEM,
);
export const parseGroupSimulationRequest: RequestReader<GroupSimulationRequest> = fieldsReader(
  object({
    contributionsInCents: listField(contributionInCents),
    shareMode: enumField(ShareMode, SHARE_MODE_PROBLEM),
    typedSharesInBasisPoints: listField(percentageInBasisPoints),
  }),
);

export const parseScenarioRequest: RequestReader<ScenarioRequest> = fieldsReader(
  object({
    monthsToSale: optionalNumberField(NumberKind.COUNT, MONTHS_TO_SALE_PROBLEM),
    plannedBidInCents: optionalNumberField(NumberKind.AMOUNT),
    salePriceEvidence: evidencePart(EvidenceClass.MISSING),
    salePriceInCents: optionalNumberField(NumberKind.AMOUNT),
    targetProfitInCents: defaultNumberField(NumberKind.SIGNED_AMOUNT, 0, TARGET_PROFIT_PROBLEM),
  }),
);

function evidencePart(fallbackClass: EvidenceClass): EvidencePart {
  return nullish(
    object(
      {
        evidenceClass: defaultEnumField(EvidenceClass, fallbackClass),
        source: textField(TextKind.DESCRIPTION),
      },
      BODY_PROBLEM,
    ),
    {},
  );
}

type EvidenceFields = { evidenceClass: DefaultEnumField<typeof EvidenceClass>; source: TextField };

type EvidencePart = NullishSchema<
  ObjectSchema<EvidenceFields, typeof BODY_PROBLEM>,
  Record<string, never>
>;
