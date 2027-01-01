import type { InferOutput } from 'valibot';
import {
  boolean,
  enum_,
  intersect,
  nullable,
  number,
  object,
  record,
  string,
  union,
} from 'valibot';
import type { CostLine } from '#source/domain/cost-line';
import type { Verdict } from '#source/domain/verdict';
import { ActivityKind } from '#source/domain/activity';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { costLineSchema } from '#source/domain/cost-line';
import { debtSchema } from '#source/domain/debt';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { evidenceSchema } from '#source/domain/evidence';
import { FunnelColumn } from '#source/domain/funnel';
import { GroupRole, MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group';
import { listSchema } from '#source/domain/list-schema';
import { LotField, lotSchema, savedSearchSchema } from '#source/domain/lot';
import { recordReadingSchema } from '#source/domain/record-reading';
import { professionalReviewSchema } from '#source/domain/review';

const detailValueSchema = union([string(), number()]);
export const activitySchema = object({
  createdAt: string(),
  createdBy: nullable(string()),
  detail: record(string(), detailValueSchema),
  groupId: string(),
  isAutomatic: boolean(),
  kind: enum_(ActivityKind),
  opportunityId: nullable(string()),
});
export const storedDebtSchema = object({ debt: debtSchema, id: string() });
export const dealMemberSchema = object({
  displayName: string(),
  joinOrder: number(),
  maximumContributionInCents: nullable(number()),
  personId: string(),
  role: enum_(MemberRole),
  typedShareInBasisPoints: nullable(number()),
});
export const storedReviewSchema = object({
  authorName: string(),
  id: string(),
  review: professionalReviewSchema,
});
const identifiedSchema = object({ id: string() });
export const storedScenarioSchema = object({
  costLines: listSchema(intersect([costLineSchema, identifiedSchema])),
  monthsToSale: nullable(number()),
  plannedBidInCents: nullable(number()),
  salePriceEvidence: evidenceSchema,
  salePriceInCents: nullable(number()),
  targetProfitInCents: number(),
});
export const bidSchema = object({
  amountInCents: number(),
  ceilingInCents: nullable(number()),
  createdAt: string(),
  createdBy: string(),
  depositInCents: nullable(number()),
  id: string(),
  paymentMethod: nullable(enum_(PaymentMethod)),
  profitInCents: nullable(number()),
  progressStatus: enum_(BidProgressStatus),
  stageNumber: nullable(number()),
  updatedAt: string(),
});
const lotArchiveSchema = object({ archivedAt: string(), archivedBy: string() });
export const opportunitySchema = object({
  archive: nullable(lotArchiveSchema),
  createdAt: string(),
  createdBy: string(),
  exitRule: string(),
  funnelColumn: enum_(FunnelColumn),
  groupId: string(),
  id: string(),
  isHeld: boolean(),
  isInLatestList: boolean(),
  lot: lotSchema,
  noticeLink: string(),
  propertyRecordLink: string(),
  purchaseStructure: nullable(enum_(PurchaseStructure)),
  recordReading: recordReadingSchema,
  shareMode: enum_(ShareMode),
  updatedAt: string(),
});
export const personSchema = object({ displayName: string(), email: string(), id: string() });
export const lotVersionSchema = object({
  authorName: string(),
  changedFields: listSchema(enum_(LotField)),
  createdAt: string(),
  createdBy: string(),
  lot: lotSchema,
  origin: string(),
});
const cityPriceSchema = object({
  city: string(),
  neighborhood: string(),
  pricePerSquareMeterInCents: number(),
  state: string(),
});
const groupAssumptionsSchema = object({
  appraisalShareInBasisPoints: nullable(number()),
  auctioneerCommissionInBasisPoints: nullable(number()),
  brokerageInBasisPoints: nullable(number()),
  cityPrices: listSchema(cityPriceSchema),
  condominiumFeePerMonthInCents: nullable(number()),
  deedAndRegistrationInCents: nullable(number()),
  documentsInCents: nullable(number()),
  evictionFeesInCents: nullable(number()),
  evictionInCents: nullable(number()),
  incomeTaxInBasisPoints: nullable(number()),
  legalAdvisoryInBasisPoints: nullable(number()),
  monthsToSale: nullable(number()),
  municipalPropertyTaxPerMonthInCents: nullable(number()),
  propertyTransferTaxInBasisPoints: nullable(number()),
  renovationInCents: nullable(number()),
  renovationPerSquareMeterInCents: nullable(number()),
  targetReturnInBasisPoints: nullable(number()),
});
export const purchaseGroupSchema = object({
  assumptions: groupAssumptionsSchema,
  id: string(),
  name: string(),
  savedSearch: savedSearchSchema,
});
export const roleHolderSchema = object({ role: enum_(GroupRole) });
export const groupRuleSchema = object({
  rule: enum_(DecisionRule),
  subject: enum_(DecisionSubject),
});

export type Activity = InferOutput<typeof activitySchema>;

export type ActivityDetail = Readonly<Record<string, number | string>>;

export type Bid = InferOutput<typeof bidSchema>;

export type CityPrice = InferOutput<typeof cityPriceSchema>;

export type DealMember = InferOutput<typeof dealMemberSchema>;

export type Digest = {
  auctions: ReadonlyArray<DigestAuction>;
  belowTargetCount: number;
  worthwhileLots: ReadonlyArray<DigestLot>;
};

export type DigestAuction = {
  address: string;
  bidInCents: number | null;
  opportunityId: string;
  startsAt: string | null;
  startsOn: string;
  verdict: Verdict;
};

export type DigestLot = {
  address: string;
  bidInCents: number | null;
  city: string | null;
  laterStageNumber: number | null;
  maximumBidInCents: number | null;
  opportunityId: string;
  returnOnTotalCostInBasisPoints: number | null;
};

export type GroupAssumptions = InferOutput<typeof groupAssumptionsSchema>;

export type GroupRule = InferOutput<typeof groupRuleSchema>;

type Identified = InferOutput<typeof identifiedSchema>;

export type LotArchive = InferOutput<typeof lotArchiveSchema>;

export type LotVersion = InferOutput<typeof lotVersionSchema>;

export type Opportunity = InferOutput<typeof opportunitySchema>;

export type Person = InferOutput<typeof personSchema>;

export type PurchaseGroup = InferOutput<typeof purchaseGroupSchema>;

export type RoleHolder = InferOutput<typeof roleHolderSchema>;

export type StoredCostLine = CostLine & Identified;

export type StoredDebt = InferOutput<typeof storedDebtSchema>;

export type StoredInputs = Omit<StoredScenario, 'costLines'>;

export type StoredReview = InferOutput<typeof storedReviewSchema>;

export type StoredScenario = InferOutput<typeof storedScenarioSchema>;
