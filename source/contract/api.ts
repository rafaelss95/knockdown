import type { InferOutput } from 'valibot';
import {
  array,
  boolean,
  intersect,
  nullable,
  number,
  object,
  pipe,
  readonly,
  string,
} from 'valibot';
import type { DealMemberUpdate, DealTerms } from '#source/application/deal';
import type { SimulatedGroup } from '#source/application/group-simulation';
import type { AcceptedInvitation } from '#source/application/invitations';
import type { ListingReading, ListingRequest } from '#source/application/listing-readings';
import type { SelectionResult } from '#source/application/lot-archive';
import type { NotificationList } from '#source/application/notifications';
import type { LinkUpdate } from '#source/application/opportunities';
import type { GroupAssumptions, GroupRule } from '#source/application/ports';
import type { LotView, ScenarioInputs } from '#source/application/scenario-editing';
import type { groupNameForm, memberForm } from '#source/contract/forms';
import type { BidProgressStatus, BidTerms } from '#source/domain/bid';
import type { Comparable } from '#source/domain/comparable';
import type { CostLine } from '#source/domain/cost-line';
import type { Debt } from '#source/domain/debt';
import type { DecisionSubject, VoteChoice } from '#source/domain/decision';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { FunnelColumn } from '#source/domain/funnel';
import type { GroupRole, ShareMode } from '#source/domain/group';
import type { ListSearch } from '#source/domain/list-search';
import type { LotField, LotFieldValue, SavedSearch } from '#source/domain/lot';
import type { LotEdit } from '#source/domain/lot-edit';
import type { RecordReading } from '#source/domain/record-reading';
import type { ProfessionalReview } from '#source/domain/review';
import type { SaleTerms } from '#source/domain/sale-terms';
import { lotAnalysisSchema } from '#source/application/analysis';
import { groupBidSchema } from '#source/application/bids';
import { discardNoteSchema } from '#source/application/discard-notes';
import { feedEntrySchema } from '#source/application/funnel-moves';
import { pendingInvitationSchema, receivedInvitationSchema } from '#source/application/invitations';
import { listFilterSchema, listRangesSchema } from '#source/application/list-filter';
import { importSummarySchema } from '#source/application/list-import';
import { opportunityListItemSchema } from '#source/application/opportunities';
import { groupDetailsSchema } from '#source/application/people';
import {
  digestSchema,
  opportunitySchema,
  personSchema,
  purchaseGroupSchema,
} from '#source/application/ports';
import { lotViewSchema } from '#source/application/scenario-editing';
import { decisionViewSchema, groupDecisionPlaceSchema } from '#source/application/votes';
import { knownPlaceSchema } from '#source/domain/neighborhood';
import { pilotMetricsSchema } from '#source/domain/pilot-metrics';
import { postalAddressSchema } from '#source/domain/place';

export const accountDeletionViewSchema = object({
  blockingGroupNames: pipe(array(string()), readonly()),
  soloGroupNames: pipe(array(string()), readonly()),
});
export const apiErrorSchema = object({ problems: pipe(array(string()), readonly()) });
export const bidsViewSchema = object({ bids: pipe(array(groupBidSchema), readonly()) });
export const settingsViewSchema = object({
  assumedLotCount: number(),
  decisions: pipe(array(intersect([decisionViewSchema, groupDecisionPlaceSchema])), readonly()),
  details: groupDetailsSchema,
  invitations: pipe(array(pendingInvitationSchema), readonly()),
  isAdmin: boolean(),
  metrics: pilotMetricsSchema,
});
export const citiesViewSchema = object({ cities: pipe(array(string()), readonly()) });
export const createdGroupSchema = object({ group: purchaseGroupSchema });
export const createdLotSchema = object({ opportunity: opportunitySchema });
export const invitationsViewSchema = object({
  invitations: pipe(array(receivedInvitationSchema), readonly()),
});
export const dossierViewSchema = object({
  generatedAt: string(),
  generatedBy: string(),
  lot: lotViewSchema,
});
const rejectedLineSchema = object({ lineNumber: number(), problem: string() });
export const importResultViewSchema = object({
  rejectedRows: pipe(array(rejectedLineSchema), readonly()),
  summary: importSummarySchema,
});
export const funnelViewSchema = object({
  discards: pipe(array(discardNoteSchema), readonly()),
  group: purchaseGroupSchema,
  isAdmin: boolean(),
  items: pipe(array(opportunityListItemSchema), readonly()),
});
const lotListViewSchema = object({
  filter: listFilterSchema,
  matchCount: number(),
  page: object({
    items: pipe(array(opportunityListItemSchema), readonly()),
    pageCount: number(),
    pageNumber: number(),
  }),
  places: pipe(array(knownPlaceSchema), readonly()),
  ranges: listRangesSchema,
  totalCount: number(),
});
export const groupLotsViewSchema = object({
  archivedCount: number(),
  digest: digestSchema,
  feed: pipe(array(feedEntrySchema), readonly()),
  group: purchaseGroupSchema,
  importFileIds: pipe(array(string()), readonly()),
  isAdmin: boolean(),
  list: lotListViewSchema,
});
export const groupsViewSchema = object({
  groups: pipe(array(purchaseGroupSchema), readonly()),
  pendingInvitationCount: number(),
  person: personSchema,
});
export const keptImportFileViewSchema = object({ fileId: string() });
const listSearchViewSchema = object({ id: string(), name: string(), query: string() });
export const listSearchesViewSchema = object({
  searches: pipe(array(listSearchViewSchema), readonly()),
});
export const neighborhoodsViewSchema = object({ neighborhoods: pipe(array(string()), readonly()) });
export const postalAddressViewSchema = object({ address: nullable(postalAddressSchema) });
export const personViewSchema = object({ person: personSchema });
export const importPartViewSchema = object({
  changed: number(),
  created: number(),
  listedIdentifiers: pipe(array(string()), readonly()),
  problem: nullable(string()),
  rejectedRows: pipe(array(rejectedLineSchema), readonly()),
  skipped: number(),
  states: pipe(array(string()), readonly()),
  unchanged: number(),
});
export const settleViewSchema = object({ moved: number() });
export const simulationViewSchema = object({ analysis: lotAnalysisSchema });

export type AccountDeletionRequest = { keptName: string };

export type AccountDeletionView = InferOutput<typeof accountDeletionViewSchema>;

export type ApiError = InferOutput<typeof apiErrorSchema>;

export type AssumptionsRequest = GroupAssumptions;

export type BidRequest = {
  amountInCents: number;
  isConfirmed: boolean;
  progressStatus: BidProgressStatus;
  terms: BidTerms;
};

export type BidProgressStatusRequest = { progressStatus: BidProgressStatus };

export type ChecklistRequest = ChecklistAnswer;

export type LotMoveRequest = LotSelectionRequest & MoveRequest;

export type CostLineRequest = CostLine;

export type DealMemberRequest = Omit<DealMemberUpdate, 'personId'>;

export type DealTermsRequest = DealTerms;

export type ComparableRequest = Comparable;

export type DebtRequest = Debt;

export type DocumentsRequest = LinkUpdate;

export type FieldRequest = { evidence: Evidence; field: LotField; value: LotFieldValue };

export type GroupSimulationRequest = {
  contributionsInCents: readonly number[];
  shareMode: ShareMode;
  typedSharesInBasisPoints: readonly (number | null)[];
};

export type GroupSimulationView = SimulatedGroup;

export type ImportFinishRequest = {
  changed: number;
  created: number;
  fileId: string;
  listedIdentifiers: readonly string[];
  origin: string;
  rejectedRows: readonly RejectedLine[];
  skipped: number;
  states: readonly string[];
  unchanged: number;
};

export type ImportPartRequest = {
  firstLineNumber: number;
  head: readonly string[];
  lines: readonly string[];
  origin: string;
};

export type ListingReadingRequest = ListingRequest;

export type ListingReadingView = ListingReading;

export type ListSearchRequest = ListSearch;

export type LotPageView = LotView;

export type MemberRequest = InferOutput<typeof memberForm>;

export type DisplayNameRequest = { displayName: string };

export type NotificationsView = NotificationList;

export type LotSelectionRequest = { opportunityIds: readonly string[] };

export type MoveRequest = { reason: string; to: FunnelColumn };

export type NewGroupRequest = InferOutput<typeof groupNameForm>;

export type NewLotRequest = LotEdit;

export type ReviewRequest = ProfessionalReview;

export type RoleRequest = { role: GroupRole };

export type RuleRequest = GroupRule;

export type RecordReadingRequest = RecordReading;

export type SaleTermsRequest = SaleTerms;

export type ScenarioRequest = ScenarioInputs;

export type SearchRequest = SavedSearch;

export type SelectionResultView = SelectionResult;

export type JoinedGroupView = AcceptedInvitation;

export type ShareModeRequest = { shareMode: ShareMode };

export type VoteRequest = { choice: VoteChoice; subject: DecisionSubject };

export type BidsView = InferOutput<typeof bidsViewSchema>;

export type CitiesView = InferOutput<typeof citiesViewSchema>;

export type CreatedGroup = InferOutput<typeof createdGroupSchema>;

export type CreatedLot = InferOutput<typeof createdLotSchema>;

export type DossierView = InferOutput<typeof dossierViewSchema>;

export type FunnelView = InferOutput<typeof funnelViewSchema>;

export type GroupLotsView = InferOutput<typeof groupLotsViewSchema>;

export type GroupsView = InferOutput<typeof groupsViewSchema>;

export type ImportPartView = InferOutput<typeof importPartViewSchema>;

export type ImportResultView = InferOutput<typeof importResultViewSchema>;

export type InvitationsView = InferOutput<typeof invitationsViewSchema>;

export type KeptImportFileView = InferOutput<typeof keptImportFileViewSchema>;

export type ListSearchView = InferOutput<typeof listSearchViewSchema>;

export type ListSearchesView = InferOutput<typeof listSearchesViewSchema>;

export type NeighborhoodsView = InferOutput<typeof neighborhoodsViewSchema>;

export type PersonView = InferOutput<typeof personViewSchema>;

export type PostalAddressView = InferOutput<typeof postalAddressViewSchema>;

type RejectedLine = InferOutput<typeof rejectedLineSchema>;

export type SettingsView = InferOutput<typeof settingsViewSchema>;

export type SettleView = InferOutput<typeof settleViewSchema>;

export type SimulationView = InferOutput<typeof simulationViewSchema>;
