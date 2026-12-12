import type { GenericSchema } from 'valibot';
import { array, boolean, enum_, literal, nullable, number, object, string, union } from 'valibot';
import type { AfterAuctionEntry } from '#source/domain/after-auction';
import type { BreakEvenPoints } from '#source/domain/ceiling';
import type { Comparable, ComparableSummary } from '#source/domain/comparable';
import type { CostLine } from '#source/domain/cost-line';
import type { Debt, LikelihoodEntry } from '#source/domain/debt';
import type { ApprovedAmount, Tally } from '#source/domain/decision';
import type { ChecklistAnswer, ChecklistEntry } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { GroupPlan, MemberPlan } from '#source/domain/group';
import type { ListingSuggestion } from '#source/domain/listing-reading';
import type { Lot, SavedSearch } from '#source/domain/lot';
import type { LotLock } from '#source/domain/lot-edit';
import type { FieldVersion, FieldView } from '#source/domain/lot-evidence';
import type { LotPhoto } from '#source/domain/lot-photo';
import type { NeighborhoodComparison } from '#source/domain/neighborhood';
import type { PilotMetrics, WeekCount } from '#source/domain/pilot-metrics';
import type { PostalAddress } from '#source/domain/place';
import type { AlertEntry, RecordReading } from '#source/domain/record-reading';
import type { ProfessionalReview, ReviewOption, ReviewSubject } from '#source/domain/review';
import type { AuctionStage, SaleTerms, UpcomingStage } from '#source/domain/sale-terms';
import type { MissingInput, ScenarioEvaluation, ScenarioResult } from '#source/domain/scenario';
import type { CaseRow } from '#source/domain/scenario-cases';
import type { SensitivityRow } from '#source/domain/sensitivity';
import type { AnalyzedTask } from '#source/domain/tasks';
import type { Judgment } from '#source/domain/verdict';
import { AfterAuctionStep } from '#source/domain/after-auction';
import { ComparableReach } from '#source/domain/comparable';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import {
  DebtKind,
  DebtLikelihood,
  DebtPayer,
  DebtPaymentStatus,
  LikelihoodReason,
} from '#source/domain/debt';
import { DecisionOutcome } from '#source/domain/decision';
import { ChecklistAnswerStatus, ChecklistItem, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { BindingLimit } from '#source/domain/group';
import { ListingField } from '#source/domain/listing-reading';
import { LotField, LotSource, PropertyKind } from '#source/domain/lot';
import {
  AlertWeight,
  NoticeKind,
  RecordAlert,
  RecordFlag,
  SaleObject,
} from '#source/domain/record-reading';
import { DealAssumption, Profession } from '#source/domain/review';
import { Acceptance, Occupancy } from '#source/domain/sale-terms';
import { ScenarioInput } from '#source/domain/scenario';
import { ScenarioCase } from '#source/domain/scenario-cases';
import { TaskEffect, TaskKind } from '#source/domain/tasks';
import { Verdict } from '#source/domain/verdict';

export const reviewSubjectSchema: GenericSchema<unknown, ReviewSubject> = union([
  enum_(ChecklistItem),
  enum_(DealAssumption),
]);
export const afterAuctionEntrySchema: GenericSchema<unknown, AfterAuctionEntry> = object({
  dueOn: nullable(string()),
  step: enum_(AfterAuctionStep),
});
export const breakEvenPointsSchema: GenericSchema<unknown, BreakEvenPoints> = object({
  bidLimitInCents: nullable(number()),
  costRiseInBasisPoints: nullable(number()),
  saleDropInBasisPoints: nullable(number()),
});
export const checklistEntrySchema: GenericSchema<unknown, ChecklistEntry> = object({
  isCritical: boolean(),
  item: enum_(ChecklistItem),
  needsLawyer: boolean(),
});
export const checklistAnswerSchema: GenericSchema<unknown, ChecklistAnswer> = object({
  answerStatus: enum_(ChecklistAnswerStatus),
  item: enum_(ChecklistItem),
  note: string(),
  source: string(),
});
export const evidenceSchema: GenericSchema<unknown, Evidence> = object({
  evidenceClass: enum_(EvidenceClass),
  source: string(),
});
export const costLineSchema: GenericSchema<unknown, CostLine> = object({
  amountInCents: nullable(number()),
  evidence: evidenceSchema,
  group: enum_(CostGroup),
  isItemized: boolean(),
  kind: enum_(CostLineKind),
  label: string(),
  rateInBasisPoints: nullable(number()),
  timing: enum_(CostTiming),
});
export const debtSchema: GenericSchema<unknown, Debt> = object({
  description: string(),
  fineInCents: number(),
  interestInCents: number(),
  kind: enum_(DebtKind),
  payer: enum_(DebtPayer),
  paymentStatus: enum_(DebtPaymentStatus),
  principalInCents: number(),
  referenceDate: string(),
  source: string(),
  year: nullable(number()),
});
const missingInputSchema: GenericSchema<unknown, MissingInput> = object({
  input: enum_(ScenarioInput),
  label: string(),
});
const scenarioResultSchema: GenericSchema<unknown, ScenarioResult> = object({
  bidInCents: number(),
  cashBeforeSaleInCents: number(),
  costBeforeTaxInCents: number(),
  incomeTaxInCents: number(),
  itemizedInCents: number(),
  lineAmountsInCents: array(number()),
  profitBeforeTaxInCents: number(),
  profitInCents: number(),
  returnOnBidInBasisPoints: nullable(number()),
  returnOnTotalCostInBasisPoints: nullable(number()),
  salePriceInCents: number(),
  totalCostInCents: number(),
});
export const scenarioEvaluationSchema: GenericSchema<unknown, ScenarioEvaluation> = object({
  missingInputs: array(missingInputSchema),
  result: nullable(scenarioResultSchema),
});
const fieldVersionSchema: GenericSchema<unknown, FieldVersion> = object({
  authorName: string(),
  createdAt: string(),
  evidence: evidenceSchema,
  field: enum_(LotField),
  isFromList: boolean(),
  value: nullable(
    union([
      number(),
      literal(SaleType.DIRECT_SALE),
      literal(SaleType.EXTRAJUDICIAL),
      literal(SaleType.ISOLATED_PRODUCTIVE_UNIT),
      literal(SaleType.JUDICIAL),
      literal(SaleType.OPEN_BIDDING),
    ]),
  ),
});
export const fieldViewSchema: GenericSchema<unknown, FieldView> = object({
  current: nullable(fieldVersionSchema),
  field: enum_(LotField),
  hasConflict: boolean(),
  history: array(fieldVersionSchema),
});
const memberPlanSchema: GenericSchema<unknown, MemberPlan> = object({
  bidShareInCents: number(),
  cashBeforeSaleInCents: number(),
  profitShareInCents: number(),
  shortfallInCents: nullable(number()),
});
export const groupPlanSchema: GenericSchema<unknown, GroupPlan> = object({
  bindingLimit: enum_(BindingLimit),
  groupBidCeilingInCents: nullable(number()),
  limitingMemberIndexes: array(number()),
  members: array(memberPlanSchema),
  pocketBidLimitInCents: nullable(number()),
  pocketCeilingInCents: nullable(number()),
  returnCeilingInCents: nullable(number()),
  sharesInBasisPoints: array(number()),
});
export const judgmentSchema: GenericSchema<unknown, Judgment> = object({
  bidInCents: nullable(number()),
  isPessimisticLoss: boolean(),
  maximumBidInCents: nullable(number()),
  missingInputs: array(missingInputSchema),
  pessimisticProfitInCents: nullable(number()),
  returnOnTotalCostInBasisPoints: nullable(number()),
  targetReturnInBasisPoints: nullable(number()),
  verdict: enum_(Verdict),
});
export const sensitivityRowSchema: GenericSchema<unknown, SensitivityRow> = object({
  monthsToSale: number(),
  profitInCents: number(),
  returnOnTotalCostInBasisPoints: nullable(number()),
  salePriceInCents: number(),
  shareOfSalePriceInBasisPoints: number(),
});
export const neighborhoodComparisonSchema: GenericSchema<unknown, NeighborhoodComparison> = object({
  differenceInBasisPoints: nullable(number()),
  lotCount: number(),
  lotPerSquareMeterInCents: number(),
  medianPerSquareMeterInCents: number(),
});
export const alertEntrySchema: GenericSchema<unknown, AlertEntry> = object({
  alert: enum_(RecordAlert),
  weight: enum_(AlertWeight),
});
export const reviewOptionSchema: GenericSchema<unknown, ReviewOption> = object({
  profession: enum_(Profession),
  subject: reviewSubjectSchema,
});
export const professionalReviewSchema: GenericSchema<unknown, ProfessionalReview> = object({
  profession: enum_(Profession),
  professionalName: string(),
  registrationNumber: string(),
  reviewedOn: string(),
  scope: string(),
  subjects: array(reviewSubjectSchema),
});
export const caseRowSchema: GenericSchema<unknown, CaseRow> = object({
  annualizedReturnInBasisPoints: nullable(number()),
  monthsToSale: nullable(number()),
  profitInCents: number(),
  returnOnTotalCostInBasisPoints: nullable(number()),
  salePriceInCents: number(),
  scenarioCase: enum_(ScenarioCase),
  totalCostInCents: number(),
});
export const analyzedTaskSchema: GenericSchema<unknown, AnalyzedTask> = object({
  effects: array(enum_(TaskEffect)),
  isCritical: boolean(),
  kind: enum_(TaskKind),
  subject: string(),
  suggestedPersonId: string(),
});
export const upcomingStageSchema: GenericSchema<unknown, UpcomingStage> = object({
  dayCount: number(),
  minimumPriceInCents: nullable(number()),
  stageNumber: number(),
  startsAt: nullable(string()),
  startsOn: string(),
});
export const approvedAmountSchema: GenericSchema<unknown, ApprovedAmount> = object({
  amountInCents: number(),
  approvedAt: string(),
});
export const comparableSchema: GenericSchema<unknown, Comparable> = object({
  areaInSquareDecimeters: number(),
  link: string(),
  observedOn: string(),
  priceInCents: number(),
  reach: enum_(ComparableReach),
});
export const comparableSummarySchema: GenericSchema<unknown, ComparableSummary> = object({
  count: number(),
  highestPerSquareMeterInCents: number(),
  isStrong: boolean(),
  lowestPerSquareMeterInCents: number(),
  medianPerSquareMeterInCents: number(),
  negotiationDiscountInBasisPoints: number(),
  suggestedSalePriceInCents: nullable(number()),
});
export const likelihoodEntrySchema: GenericSchema<unknown, LikelihoodEntry> = object({
  likelihood: enum_(DebtLikelihood),
  reason: enum_(LikelihoodReason),
});
export const lotLockSchema: GenericSchema<unknown, LotLock> = object({
  fields: array(enum_(ListingField)),
  isLinkLocked: boolean(),
});
export const lotSchema: GenericSchema<unknown, Lot> = object({
  address: string(),
  appraisalValueInCents: nullable(number()),
  bathroomCount: nullable(number()),
  bedroomCount: nullable(number()),
  city: nullable(string()),
  description: string(),
  discountInBasisPoints: nullable(number()),
  floorNumber: nullable(number()),
  hasElevator: nullable(boolean()),
  kind: enum_(PropertyKind),
  link: string(),
  neighborhood: string(),
  parkingSpaceCount: nullable(number()),
  photoLink: nullable(string()),
  priceInCents: nullable(number()),
  privateAreaInSquareDecimeters: nullable(number()),
  recordNumber: string(),
  saleType: nullable(enum_(SaleType)),
  source: enum_(LotSource),
  sourceIdentifier: string(),
  state: string(),
  totalAreaInSquareDecimeters: nullable(number()),
});
export const recordReadingSchema: GenericSchema<unknown, RecordReading> = object({
  appraisalDate: nullable(string()),
  attachmentCount: number(),
  contractBalanceInCents: nullable(number()),
  flags: array(enum_(RecordFlag)),
  isDebtorNotified: nullable(boolean()),
  isDebtorToldOfDates: nullable(boolean()),
  isMortgageCreditorNotified: nullable(boolean()),
  noticeKind: nullable(enum_(NoticeKind)),
  saleObject: enum_(SaleObject),
  source: string(),
});
export const lotPhotoSchema: GenericSchema<unknown, LotPhoto> = object({
  link: string(),
  readAt: string(),
  source: enum_(LotSource),
});
const auctionStageSchema: GenericSchema<unknown, AuctionStage> = object({
  minimumPriceInCents: nullable(number()),
  startsAt: nullable(string()),
  startsOn: string(),
});
export const saleTermsSchema: GenericSchema<unknown, SaleTerms> = object({
  auctioneer: string(),
  commissionRule: string(),
  declaredDebts: string(),
  fgtsAcceptance: enum_(Acceptance),
  financingAcceptance: enum_(Acceptance),
  occupancy: enum_(Occupancy),
  paymentRules: string(),
  source: string(),
  stages: array(auctionStageSchema),
});
export const savedSearchSchema: GenericSchema<unknown, SavedSearch> = object({
  cities: array(string()),
  kinds: array(enum_(PropertyKind)),
  maximumPriceInCents: nullable(number()),
  minimumDiscountInBasisPoints: nullable(number()),
  saleTypes: array(enum_(SaleType)),
  states: array(string()),
});
const weekCountSchema: GenericSchema<unknown, WeekCount> = object({
  count: number(),
  weekStart: string(),
});
export const pilotMetricsSchema: GenericSchema<unknown, PilotMetrics> = object({
  bidsAboveCeilingCount: number(),
  confirmedInputShareInBasisPoints: nullable(number()),
  medianDecisionHours: nullable(number()),
  quickTriageShareInBasisPoints: nullable(number()),
  weeklyTriageCounts: array(weekCountSchema),
});
export const tallySchema: GenericSchema<unknown, Tally> = object({
  outcome: enum_(DecisionOutcome),
  pendingPersonIds: array(string()),
});
export const postalAddressSchema: GenericSchema<unknown, PostalAddress> = object({
  city: string(),
  neighborhood: string(),
  state: string(),
  street: string(),
});
export const listingSuggestionSchema: GenericSchema<unknown, ListingSuggestion> = object({
  field: enum_(ListingField),
  quote: string(),
  value: union([string(), number()]),
});
