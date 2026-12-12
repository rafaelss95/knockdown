import type { GenericSchema } from 'valibot';
import {
  array,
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
import type { LotAnalysis, StageJudgment, StageWait } from '#source/application/analysis';
import type { BidVerdict, GroupBid } from '#source/application/bids';
import type { DebtGroupView, DebtVerdict } from '#source/application/debts';
import type { DiscardNote } from '#source/application/discard-notes';
import type { FeedEntry } from '#source/application/funnel-moves';
import type { SimulatedGroup } from '#source/application/group-simulation';
import type {
  AcceptedInvitation,
  PendingInvitation,
  ReceivedInvitation,
} from '#source/application/invitations';
import type { ListFilter, ListRanges, NumberRange } from '#source/application/list-filter';
import type { ImportSummary } from '#source/application/list-import';
import type { ListingReading } from '#source/application/listing-readings';
import type { SelectionResult } from '#source/application/lot-archive';
import type { NotificationEntry, NotificationList } from '#source/application/notifications';
import type { ArchiveNote, OpportunityListItem } from '#source/application/opportunities';
import type { GroupDetails } from '#source/application/people';
import type {
  Activity,
  Bid,
  CityPrice,
  DealMember,
  Digest,
  DigestAuction,
  DigestLot,
  GroupAssumptions,
  GroupRule,
  Identified,
  LotArchive,
  LotVersion,
  Opportunity,
  Person,
  PurchaseGroup,
  RoleHolder,
  StoredDebt,
  StoredReview,
  StoredScenario,
} from '#source/application/ports';
import type {
  ClashingLot,
  LotView,
  PricedComparable,
  SaleTermsChange,
} from '#source/application/scenario-editing';
import type { DecisionView, GroupDecisionPlace } from '#source/application/votes';
import type {
  ApiError,
  BidsView,
  CitiesView,
  CreatedGroup,
  CreatedLot,
  DossierView,
  FunnelView,
  GroupLotsView,
  GroupsView,
  ImportPartView,
  ImportResultView,
  InvitationsView,
  KeptImportFileView,
  ListSearchView,
  ListSearchesView,
  LotListView,
  NeighborhoodsView,
  PersonView,
  PostalAddressView,
  RejectedLine,
  SettingsView,
  SettleView,
  SimulationView,
} from '#source/contract/api';
import {
  afterAuctionEntrySchema,
  alertEntrySchema,
  analyzedTaskSchema,
  approvedAmountSchema,
  breakEvenPointsSchema,
  caseRowSchema,
  checklistAnswerSchema,
  checklistEntrySchema,
  comparableSchema,
  comparableSummarySchema,
  costLineSchema,
  debtSchema,
  evidenceSchema,
  fieldViewSchema,
  groupPlanSchema,
  judgmentSchema,
  likelihoodEntrySchema,
  listingSuggestionSchema,
  lotLockSchema,
  lotPhotoSchema,
  lotSchema,
  neighborhoodComparisonSchema,
  pilotMetricsSchema,
  postalAddressSchema,
  professionalReviewSchema,
  recordReadingSchema,
  reviewOptionSchema,
  reviewSubjectSchema,
  saleTermsSchema,
  savedSearchSchema,
  scenarioEvaluationSchema,
  sensitivityRowSchema,
  tallySchema,
  upcomingStageSchema,
} from '#source/contract/domain-schemas';
import { ActivityKind } from '#source/domain/activity';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { DebtPeriod } from '#source/domain/debt';
import {
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  VoteChoice,
} from '#source/domain/decision';
import { SaleType } from '#source/domain/diligence';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';
import {
  GroupProblem,
  GroupRole,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from '#source/domain/group';
import { InvitationDeliveryStatus } from '#source/domain/invitation';
import { LotOrder } from '#source/domain/list-order';
import { ListingReadingResultStatus } from '#source/domain/listing-reading';
import { LotField, PropertyKind } from '#source/domain/lot';
import { LotStatus } from '#source/domain/lot-status';
import { RiskLevel } from '#source/domain/record-reading';
import { SaleTermsPart } from '#source/domain/sale-terms';
import { Verdict } from '#source/domain/verdict';

const acceptedInvitationSchema: GenericSchema<unknown, AcceptedInvitation> = object({
  groupId: string(),
  groupName: string(),
});
const activitySchema: GenericSchema<unknown, Activity> = object({
  createdAt: string(),
  createdBy: nullable(string()),
  detail: record(string(), union([string(), number()])),
  groupId: string(),
  isAutomatic: boolean(),
  kind: enum_(ActivityKind),
  opportunityId: nullable(string()),
});
const storedDebtSchema: GenericSchema<unknown, StoredDebt> = object({
  createdAt: string(),
  createdBy: string(),
  debt: debtSchema,
  id: string(),
});
const dealMemberSchema: GenericSchema<unknown, DealMember> = object({
  displayName: string(),
  joinOrder: number(),
  maximumContributionInCents: nullable(number()),
  personId: string(),
  role: enum_(MemberRole),
  typedShareInBasisPoints: nullable(number()),
});
const storedReviewSchema: GenericSchema<unknown, StoredReview> = object({
  authorName: string(),
  createdAt: string(),
  createdBy: string(),
  id: string(),
  review: professionalReviewSchema,
});
const identifiedSchema: GenericSchema<unknown, Identified> = object({ id: string() });
const storedScenarioSchema: GenericSchema<unknown, StoredScenario> = object({
  costLines: array(intersect([costLineSchema, identifiedSchema])),
  monthsToSale: nullable(number()),
  plannedBidInCents: nullable(number()),
  salePriceEvidence: evidenceSchema,
  salePriceInCents: nullable(number()),
  targetProfitInCents: number(),
});
const stageJudgmentSchema: GenericSchema<unknown, StageJudgment> = object({
  judgment: judgmentSchema,
  stageNumber: number(),
  startsAt: nullable(string()),
  startsOn: string(),
});
const stageWaitSchema: GenericSchema<unknown, StageWait> = object({
  gapInCents: nullable(number()),
  nextStageNumber: number(),
  worthwhileStageNumber: number(),
  worthwhileStartsAt: nullable(string()),
  worthwhileStartsOn: string(),
});
const lotAnalysisSchema: GenericSchema<unknown, LotAnalysis> = object({
  annualizedReturnInBasisPoints: nullable(number()),
  bidInCents: number(),
  breakEven: nullable(breakEvenPointsSchema),
  ceilingInCents: nullable(number()),
  checklist: array(checklistEntrySchema),
  checklistAnswers: array(checklistAnswerSchema),
  debtLine: nullable(costLineSchema),
  debts: array(storedDebtSchema),
  evaluation: scenarioEvaluationSchema,
  fields: array(fieldViewSchema),
  groupPlan: nullable(groupPlanSchema),
  groupProblems: array(enum_(GroupProblem)),
  isWellAboveNeighborhood: boolean(),
  judgment: judgmentSchema,
  members: array(dealMemberSchema),
  monthsRows: array(sensitivityRowSchema),
  neededReviews: array(reviewSubjectSchema),
  neighborhoodComparison: nullable(neighborhoodComparisonSchema),
  recordAlerts: array(alertEntrySchema),
  recordRiskLevel: enum_(RiskLevel),
  returnCeilingInCents: nullable(number()),
  reviewOptions: array(reviewOptionSchema),
  reviews: array(storedReviewSchema),
  salePriceRows: array(sensitivityRowSchema),
  scenario: storedScenarioSchema,
  scenarioCases: array(caseRowSchema),
  stageJudgments: array(stageJudgmentSchema),
  stageWait: nullable(stageWaitSchema),
  tasks: array(analyzedTaskSchema),
  typedShareGapInBasisPoints: number(),
  uncoveredReviews: array(reviewSubjectSchema),
  upcomingStage: nullable(upcomingStageSchema),
  usesDefaultTarget: boolean(),
});
const bidSchema: GenericSchema<unknown, Bid> = object({
  amountInCents: number(),
  ceilingInCents: nullable(number()),
  createdAt: string(),
  createdBy: string(),
  depositInCents: nullable(number()),
  id: string(),
  opportunityId: string(),
  paymentMethod: nullable(enum_(PaymentMethod)),
  profitInCents: nullable(number()),
  progressStatus: enum_(BidProgressStatus),
  stageNumber: nullable(number()),
  updatedAt: string(),
});
const bidVerdictSchema: GenericSchema<unknown, BidVerdict> = object({
  isAboveCeiling: boolean(),
  nextProgressStatuses: array(enum_(BidProgressStatus)),
  registeredOn: string(),
});
const clashingLotSchema: GenericSchema<unknown, ClashingLot> = object({
  address: string(),
  opportunityId: string(),
});
const pricedComparableSchema: GenericSchema<unknown, PricedComparable> = object({
  comparable: comparableSchema,
  createdAt: string(),
  createdBy: string(),
  id: string(),
  pricePerSquareMeterInCents: number(),
});
const debtVerdictSchema: GenericSchema<unknown, DebtVerdict> = object({
  likelihood: likelihoodEntrySchema,
  totalInCents: number(),
});
const debtGroupViewSchema: GenericSchema<unknown, DebtGroupView> = object({
  debts: array(intersect([storedDebtSchema, debtVerdictSchema])),
  period: nullable(enum_(DebtPeriod)),
});
const decisionViewSchema: GenericSchema<unknown, DecisionView> = object({
  againstNames: array(string()),
  amountInCents: nullable(number()),
  forNames: array(string()),
  outcome: enum_(DecisionOutcome),
  rule: enum_(DecisionRule),
  subject: enum_(DecisionSubject),
  waitingNames: array(string()),
});
const lotArchiveSchema: GenericSchema<unknown, LotArchive> = object({
  archivedAt: string(),
  archivedBy: string(),
});
const opportunitySchema: GenericSchema<unknown, Opportunity> = object({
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
const personSchema: GenericSchema<unknown, Person> = object({
  displayName: string(),
  email: string(),
  id: string(),
});
const saleTermsChangeSchema: GenericSchema<unknown, SaleTermsChange> = object({
  authorName: string(),
  changedParts: array(enum_(SaleTermsPart)),
  createdAt: string(),
  terms: saleTermsSchema,
});
const lotVersionSchema: GenericSchema<unknown, LotVersion> = object({
  authorName: string(),
  changedFields: array(enum_(LotField)),
  createdAt: string(),
  createdBy: string(),
  lot: lotSchema,
  origin: string(),
});
export const lotViewSchema: GenericSchema<unknown, LotView> = object({
  acquisitionYear: nullable(number()),
  activities: array(activitySchema),
  afterAuction: nullable(array(afterAuctionEntrySchema)),
  analysis: lotAnalysisSchema,
  approvedCeiling: nullable(approvedAmountSchema),
  bids: array(intersect([bidSchema, bidVerdictSchema])),
  clashingLots: array(clashingLotSchema),
  comparableSummary: nullable(comparableSummarySchema),
  comparables: array(pricedComparableSchema),
  debtGroups: array(debtGroupViewSchema),
  decisions: array(decisionViewSchema),
  fields: array(fieldViewSchema),
  lock: lotLockSchema,
  opportunity: opportunitySchema,
  people: array(personSchema),
  photoCandidates: array(lotPhotoSchema),
  photos: array(lotPhotoSchema),
  saleTerms: saleTermsSchema,
  saleTermsHistory: array(saleTermsChangeSchema),
  today: string(),
  versions: array(lotVersionSchema),
});
export const selectionResultSchema: GenericSchema<unknown, SelectionResult> = object({
  changedCount: number(),
  keptCount: number(),
});
const groupBidSchema: GenericSchema<unknown, GroupBid> = object({
  bid: intersect([bidSchema, bidVerdictSchema]),
  bidderName: nullable(string()),
  isInDeal: boolean(),
  myShareInCents: nullable(number()),
  opportunity: opportunitySchema,
});
export const bidsViewSchema: GenericSchema<unknown, BidsView> = object({
  bids: array(groupBidSchema),
});
const groupDecisionPlaceSchema: GenericSchema<unknown, GroupDecisionPlace> = object({
  decidedAt: string(),
  lotIdentifier: string(),
  opportunityId: string(),
});
const cityPriceSchema: GenericSchema<unknown, CityPrice> = object({
  city: string(),
  neighborhood: string(),
  pricePerSquareMeterInCents: number(),
  state: string(),
});
const groupAssumptionsSchema: GenericSchema<unknown, GroupAssumptions> = object({
  appraisalShareInBasisPoints: nullable(number()),
  auctioneerCommissionInBasisPoints: nullable(number()),
  brokerageInBasisPoints: nullable(number()),
  cityPrices: array(cityPriceSchema),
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
const purchaseGroupSchema: GenericSchema<unknown, PurchaseGroup> = object({
  assumptions: groupAssumptionsSchema,
  id: string(),
  name: string(),
  savedSearch: savedSearchSchema,
});
const roleHolderSchema: GenericSchema<unknown, RoleHolder> = object({ role: enum_(GroupRole) });
const groupRuleSchema: GenericSchema<unknown, GroupRule> = object({
  rule: enum_(DecisionRule),
  subject: enum_(DecisionSubject),
});
const groupDetailsSchema: GenericSchema<unknown, GroupDetails> = object({
  group: purchaseGroupSchema,
  members: array(intersect([personSchema, roleHolderSchema])),
  rules: array(groupRuleSchema),
});
const pendingInvitationSchema: GenericSchema<unknown, PendingInvitation> = object({
  createdAt: string(),
  delivery: enum_(InvitationDeliveryStatus),
  email: string(),
  id: string(),
});
export const settingsViewSchema: GenericSchema<unknown, SettingsView> = object({
  assumedLotCount: number(),
  decisions: array(intersect([decisionViewSchema, groupDecisionPlaceSchema])),
  details: groupDetailsSchema,
  invitations: array(pendingInvitationSchema),
  isAdmin: boolean(),
  metrics: pilotMetricsSchema,
});
const citiesViewSchema: GenericSchema<unknown, CitiesView> = object({ cities: array(string()) });
export const createdGroupSchema: GenericSchema<unknown, CreatedGroup> = object({
  group: purchaseGroupSchema,
});
export const createdLotSchema: GenericSchema<unknown, CreatedLot> = object({
  opportunity: opportunitySchema,
});
const receivedInvitationSchema: GenericSchema<unknown, ReceivedInvitation> = object({
  createdAt: string(),
  groupName: string(),
  id: string(),
  inviterName: string(),
  memberCount: number(),
});
export const invitationsViewSchema: GenericSchema<unknown, InvitationsView> = object({
  invitations: array(receivedInvitationSchema),
});
export const dossierViewSchema: GenericSchema<unknown, DossierView> = object({
  generatedAt: string(),
  generatedBy: string(),
  lot: lotViewSchema,
});
const rejectedLineSchema: GenericSchema<unknown, RejectedLine> = object({
  lineNumber: number(),
  problem: string(),
});
const importSummarySchema: GenericSchema<unknown, ImportSummary> = object({
  changed: number(),
  created: number(),
  delisted: number(),
  skipped: number(),
  unchanged: number(),
});
export const importResultViewSchema: GenericSchema<unknown, ImportResultView> = object({
  rejectedRows: array(rejectedLineSchema),
  summary: importSummarySchema,
});
const discardNoteSchema: GenericSchema<unknown, DiscardNote> = object({
  automaticReason: nullable(enum_(MoveReason)),
  movedAt: string(),
  movedByName: nullable(string()),
  opportunityId: string(),
  reasonText: nullable(string()),
});
const archiveNoteSchema: GenericSchema<unknown, ArchiveNote> = object({
  archivedAt: string(),
  archivedByName: string(),
});
const opportunityListItemSchema: GenericSchema<unknown, OpportunityListItem> = object({
  analysis: lotAnalysisSchema,
  archive: nullable(archiveNoteSchema),
  myTriageChoice: nullable(enum_(VoteChoice)),
  opportunity: opportunitySchema,
  triage: tallySchema,
  waitingNames: array(string()),
});
export const funnelViewSchema: GenericSchema<unknown, FunnelView> = object({
  discards: array(discardNoteSchema),
  group: purchaseGroupSchema,
  isAdmin: boolean(),
  items: array(opportunityListItemSchema),
});
const digestAuctionSchema: GenericSchema<unknown, DigestAuction> = object({
  address: string(),
  bidInCents: nullable(number()),
  opportunityId: string(),
  startsAt: nullable(string()),
  startsOn: string(),
  verdict: enum_(Verdict),
});
const digestLotSchema: GenericSchema<unknown, DigestLot> = object({
  address: string(),
  bidInCents: nullable(number()),
  city: nullable(string()),
  laterStageNumber: nullable(number()),
  maximumBidInCents: nullable(number()),
  opportunityId: string(),
  returnOnTotalCostInBasisPoints: nullable(number()),
});
const digestSchema: GenericSchema<unknown, Digest> = object({
  auctions: array(digestAuctionSchema),
  belowTargetCount: number(),
  worthwhile: array(digestLotSchema),
});
const feedEntrySchema: GenericSchema<unknown, FeedEntry> = object({
  activity: activitySchema,
  canUndo: boolean(),
  opportunity: nullable(opportunitySchema),
});
const listFilterSchema: GenericSchema<unknown, ListFilter> = object({
  auctionDayCount: nullable(number()),
  city: string(),
  columns: array(enum_(FunnelColumn)),
  floorNumber: nullable(number()),
  hasElevator: boolean(),
  isAwaitingMyVote: boolean(),
  isUnknownKept: boolean(),
  kinds: array(enum_(PropertyKind)),
  maximumAreaInSquareDecimeters: nullable(number()),
  maximumPriceInCents: nullable(number()),
  minimumAreaInSquareDecimeters: nullable(number()),
  minimumBathroomCount: nullable(number()),
  minimumBedroomCount: nullable(number()),
  minimumDiscountInBasisPoints: nullable(number()),
  minimumParkingSpaceCount: nullable(number()),
  minimumPriceInCents: nullable(number()),
  neighborhood: string(),
  order: enum_(LotOrder),
  saleTypes: array(enum_(SaleType)),
  searchText: string(),
  state: string(),
  statuses: array(enum_(LotStatus)),
  verdicts: array(enum_(Verdict)),
});
const numberRangeSchema: GenericSchema<unknown, NumberRange> = object({
  maximum: number(),
  minimum: number(),
});
const listRangesSchema: GenericSchema<unknown, ListRanges> = object({
  areaInSquareDecimeters: numberRangeSchema,
  discountInBasisPoints: numberRangeSchema,
  priceInCents: numberRangeSchema,
});
const lotListViewSchema: GenericSchema<unknown, LotListView> = object({
  filter: listFilterSchema,
  matchCount: number(),
  page: object({
    items: array(opportunityListItemSchema),
    pageCount: number(),
    pageNumber: number(),
  }),
  ranges: listRangesSchema,
  totalCount: number(),
});
export const groupLotsViewSchema: GenericSchema<unknown, GroupLotsView> = object({
  archivedCount: number(),
  digest: digestSchema,
  feed: array(feedEntrySchema),
  group: purchaseGroupSchema,
  importFileIds: array(string()),
  isAdmin: boolean(),
  list: lotListViewSchema,
});
export const groupsViewSchema: GenericSchema<unknown, GroupsView> = object({
  groups: array(purchaseGroupSchema),
  pendingInvitationCount: number(),
  person: personSchema,
});
const keptImportFileViewSchema: GenericSchema<unknown, KeptImportFileView> = object({
  fileId: string(),
});
const listSearchViewSchema: GenericSchema<unknown, ListSearchView> = object({
  id: string(),
  name: string(),
  query: string(),
});
const listSearchesViewSchema: GenericSchema<unknown, ListSearchesView> = object({
  searches: array(listSearchViewSchema),
});
const neighborhoodsViewSchema: GenericSchema<unknown, NeighborhoodsView> = object({
  neighborhoods: array(string()),
});
const notificationEntrySchema: GenericSchema<unknown, NotificationEntry> = object({
  activity: activitySchema,
  activityNumber: number(),
  actorName: nullable(string()),
  canUndo: boolean(),
  groupName: string(),
  isUnread: boolean(),
  lotAddress: nullable(string()),
});
const notificationListSchema: GenericSchema<unknown, NotificationList> = object({
  entries: array(notificationEntrySchema),
  hasMore: boolean(),
  unreadCount: number(),
});
const postalAddressViewSchema: GenericSchema<unknown, PostalAddressView> = object({
  address: nullable(postalAddressSchema),
});
const listingReadingSchema: GenericSchema<unknown, ListingReading> = object({
  resultStatus: enum_(ListingReadingResultStatus),
  suggestions: array(listingSuggestionSchema),
});
const personViewSchema: GenericSchema<unknown, PersonView> = object({ person: personSchema });
export const importPartViewSchema: GenericSchema<unknown, ImportPartView> = object({
  changed: number(),
  created: number(),
  listedIdentifiers: array(string()),
  problem: nullable(string()),
  rejectedRows: array(rejectedLineSchema),
  skipped: number(),
  states: array(string()),
  unchanged: number(),
});
export const settleViewSchema: GenericSchema<unknown, SettleView> = object({ moved: number() });
export const simulationViewSchema: GenericSchema<unknown, SimulationView> = object({
  analysis: lotAnalysisSchema,
});
export const simulatedGroupSchema: GenericSchema<unknown, SimulatedGroup> = object({
  bidInCents: number(),
  opportunity: opportunitySchema,
  plan: nullable(groupPlanSchema),
  problems: array(enum_(GroupProblem)),
});
export const apiErrorSchema: GenericSchema<unknown, ApiError> = object({
  problems: array(string()),
});
export const answerSchemas = {
  acceptedInvitationSchema,
  bidsViewSchema,
  citiesViewSchema,
  createdGroupSchema,
  createdLotSchema,
  dossierViewSchema,
  funnelViewSchema,
  groupLotsViewSchema,
  groupsViewSchema,
  importPartViewSchema,
  importResultViewSchema,
  invitationsViewSchema,
  keptImportFileViewSchema,
  listSearchesViewSchema,
  listingReadingSchema,
  lotViewSchema,
  neighborhoodsViewSchema,
  notificationListSchema,
  personViewSchema,
  postalAddressViewSchema,
  selectionResultSchema,
  settingsViewSchema,
  settleViewSchema,
  simulatedGroupSchema,
  simulationViewSchema,
};

export type AnswerSchemas = typeof answerSchemas;
