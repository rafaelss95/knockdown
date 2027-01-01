import type { InferOutput } from 'valibot';
import { boolean, intersect, nullable, number, object, string } from 'valibot';
import type { AccessEmailList } from '#source/application/access-emails';
import type { DealMemberUpdate, DealTerms } from '#source/application/deal';
import type { GroupSimulation, SimulatedGroup } from '#source/application/group-simulation';
import type { ImportHistory } from '#source/application/import-history';
import type { AcceptedInvitation } from '#source/application/invitations';
import type { ListingReading, ListingRequest } from '#source/application/listing-readings';
import type { SelectionResult } from '#source/application/lot-archive';
import type { NotificationList } from '#source/application/notifications';
import type { LinkUpdate } from '#source/application/opportunities';
import type { LotView } from '#source/application/scenario-editing';
import type { GroupAssumptions, GroupRule, StoredInputs } from '#source/application/stored-records';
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
import { todaySummarySchema } from '#source/application/digest';
import { discardNoteSchema } from '#source/application/discard-notes';
import { pendingInvitationSchema, receivedInvitationSchema } from '#source/application/invitations';
import { listFilterSchema, listRangesSchema } from '#source/application/list-filter';
import { importSummarySchema } from '#source/application/list-import';
import { funnelLotSchema, listedLotSchema } from '#source/application/listed-lots';
import { groupDetailsSchema } from '#source/application/people';
import { lotViewSchema } from '#source/application/scenario-editing';
import {
  opportunitySchema,
  personSchema,
  purchaseGroupSchema,
} from '#source/application/stored-records';
import { decisionViewSchema, groupDecisionPlaceSchema } from '#source/application/votes';
import { listSchema } from '#source/domain/list-schema';
import { knownPlaceSchema } from '#source/domain/neighborhood';
import { pilotMetricsSchema } from '#source/domain/pilot-metrics';
import { postalAddressSchema } from '#source/domain/place';

export const accountDeletionViewSchema = object({
  blockingGroupNames: listSchema(string()),
  soloGroupNames: listSchema(string()),
});
export const apiErrorSchema = object({ problems: listSchema(string()) });
export const bidsViewSchema = object({ bids: listSchema(groupBidSchema) });
export const settingsViewSchema = object({
  assumedLotCount: number(),
  decisions: listSchema(intersect([decisionViewSchema, groupDecisionPlaceSchema])),
  details: groupDetailsSchema,
  invitations: listSchema(pendingInvitationSchema),
  isAdmin: boolean(),
  metrics: pilotMetricsSchema,
});
export const citiesViewSchema = object({ cities: listSchema(string()) });
export const createdGroupSchema = object({ group: purchaseGroupSchema });
export const createdLotSchema = object({ opportunity: opportunitySchema });
export const invitationsViewSchema = object({ invitations: listSchema(receivedInvitationSchema) });
export const dossierViewSchema = object({
  generatedAt: string(),
  generatedBy: string(),
  lot: lotViewSchema,
});
const rejectedLineSchema = object({ lineNumber: number(), problem: string() });
export const importResultViewSchema = object({
  rejectedRows: listSchema(rejectedLineSchema),
  summary: importSummarySchema,
});
export const funnelViewSchema = object({
  discards: listSchema(discardNoteSchema),
  group: purchaseGroupSchema,
  isAdmin: boolean(),
  items: listSchema(funnelLotSchema),
});
const lotListViewSchema = object({
  filter: listFilterSchema,
  page: object({ items: listSchema(listedLotSchema), pageCount: number(), pageNumber: number() }),
  places: listSchema(knownPlaceSchema),
  ranges: listRangesSchema,
  totalCount: number(),
});
export const groupLotsViewSchema = object({
  archivedCount: number(),
  digest: todaySummarySchema,
  group: purchaseGroupSchema,
  isAdmin: boolean(),
  list: lotListViewSchema,
});
export const groupsViewSchema = object({
  canManageAccess: boolean(),
  groups: listSchema(purchaseGroupSchema),
  pendingInvitationCount: number(),
  person: personSchema,
});
export const keptImportFileViewSchema = object({ fileId: string() });
const listSearchViewSchema = object({ id: string(), name: string(), query: string() });
export const listSearchesViewSchema = object({ searches: listSchema(listSearchViewSchema) });
export const neighborhoodsViewSchema = object({ neighborhoods: listSchema(string()) });
export const postalAddressViewSchema = object({ address: nullable(postalAddressSchema) });
export const personViewSchema = object({ person: personSchema });
export const importPartViewSchema = object({
  changed: number(),
  created: number(),
  listedIdentifiers: listSchema(string()),
  problem: nullable(string()),
  rejectedRows: listSchema(rejectedLineSchema),
  skipped: number(),
  states: listSchema(string()),
  unchanged: number(),
});
export const settleViewSchema = object({ moved: number() });
export const simulationViewSchema = object({ analysis: lotAnalysisSchema });

export type AccessEmailsView = AccessEmailList;

export type AccountDeletionRequest = { keptName: string };

export type AccountDeletionView = InferOutput<typeof accountDeletionViewSchema>;

export type ApiError = InferOutput<typeof apiErrorSchema>;

export type AssumptionsRequest = GroupAssumptions;

export type BidProgressStatusRequest = { progressStatus: BidProgressStatus };

export type BidRequest = {
  amountInCents: number;
  isConfirmed: boolean;
  progressStatus: BidProgressStatus;
  terms: BidTerms;
};

export type BidsView = InferOutput<typeof bidsViewSchema>;

export type ChecklistRequest = ChecklistAnswer;

export type CitiesView = InferOutput<typeof citiesViewSchema>;

export type ComparableRequest = Comparable;

export type CostLineRequest = CostLine;

export type CreatedGroup = InferOutput<typeof createdGroupSchema>;

export type CreatedLot = InferOutput<typeof createdLotSchema>;

export type DealMemberRequest = Omit<DealMemberUpdate, 'personId'>;

export type DealTermsRequest = DealTerms;

export type DebtRequest = Debt;

export type DisplayNameRequest = { displayName: string };

export type DocumentsRequest = LinkUpdate;

export type DossierView = InferOutput<typeof dossierViewSchema>;

export type FieldRequest = { evidence: Evidence; field: LotField; value: LotFieldValue };

export type FunnelView = InferOutput<typeof funnelViewSchema>;

export type GroupLotsView = InferOutput<typeof groupLotsViewSchema>;

export type GroupSimulationRequest = GroupSimulation;

export type GroupSimulationView = SimulatedGroup;

export type GroupsView = InferOutput<typeof groupsViewSchema>;

export type ImportFinishRequest = {
  changed: number;
  created: number;
  fileId: string;
  listedIdentifiers: ReadonlyArray<string>;
  origin: string;
  rejectedRows: ReadonlyArray<RejectedLine>;
  skipped: number;
  states: ReadonlyArray<string>;
  unchanged: number;
};

export type ImportHistoryView = ImportHistory;

export type ImportPartRequest = {
  firstLineNumber: number;
  headLines: ReadonlyArray<string>;
  lines: ReadonlyArray<string>;
  origin: string;
};

export type ImportPartView = InferOutput<typeof importPartViewSchema>;

export type ImportResultView = InferOutput<typeof importResultViewSchema>;

export type InvitationsView = InferOutput<typeof invitationsViewSchema>;

export type JoinedGroupView = AcceptedInvitation;

export type KeptImportFileView = InferOutput<typeof keptImportFileViewSchema>;

export type ListSearchRequest = ListSearch;

export type ListSearchView = InferOutput<typeof listSearchViewSchema>;

export type ListSearchesView = InferOutput<typeof listSearchesViewSchema>;

export type ListingReadingRequest = ListingRequest;

export type ListingReadingView = ListingReading;

export type LotMoveRequest = LotSelectionRequest & MoveRequest;

export type LotPageView = LotView;

export type LotSelectionRequest = { opportunityIds: ReadonlyArray<string> };

export type MemberRequest = InferOutput<typeof memberForm>;

export type MoveRequest = { reason: string; to: FunnelColumn };

export type NeighborhoodsView = InferOutput<typeof neighborhoodsViewSchema>;

export type NewGroupRequest = InferOutput<typeof groupNameForm>;

export type NewLotRequest = LotEdit;

export type NotificationsView = NotificationList;

export type PersonView = InferOutput<typeof personViewSchema>;

export type PostalAddressView = InferOutput<typeof postalAddressViewSchema>;

export type RecordReadingRequest = RecordReading;

type RejectedLine = InferOutput<typeof rejectedLineSchema>;

export type ReviewRequest = ProfessionalReview;

export type RoleRequest = { role: GroupRole };

export type RuleRequest = GroupRule;

export type SaleTermsRequest = SaleTerms;

export type ScenarioRequest = StoredInputs;

export type SearchRequest = SavedSearch;

export type SelectionResultView = SelectionResult;

export type SettingsView = InferOutput<typeof settingsViewSchema>;

export type SettleView = InferOutput<typeof settleViewSchema>;

export type ShareModeRequest = { shareMode: ShareMode };

export type SimulationView = InferOutput<typeof simulationViewSchema>;

export type VoteRequest = { choice: VoteChoice; subject: DecisionSubject };
