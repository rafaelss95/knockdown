import type { InferOutput } from 'valibot';
import type { LotAnalysis } from '#source/application/analysis';
import type { GroupBid } from '#source/application/bids';
import type { DealMemberUpdate, DealTerms } from '#source/application/deal';
import type { DiscardNote } from '#source/application/discard-notes';
import type { SimulatedGroup } from '#source/application/group-simulation';
import type {
  AcceptedInvitation,
  PendingInvitation,
  ReceivedInvitation,
} from '#source/application/invitations';
import type { ListFilter, ListPage, ListRanges } from '#source/application/list-filter';
import type { ImportSummary } from '#source/application/list-import';
import type { ListingReading, ListingRequest } from '#source/application/listing-readings';
import type { SelectionResult } from '#source/application/lot-archive';
import type { NotificationList } from '#source/application/notifications';
import type { LinkUpdate, OpportunityListItem } from '#source/application/opportunities';
import type { GroupDetails } from '#source/application/people';
import type { FeedEntry } from '#source/application/pipeline-moves';
import type {
  Digest,
  GroupAssumptions,
  GroupRule,
  Opportunity,
  Person,
  PurchaseGroup,
} from '#source/application/ports';
import type { LotView, ScenarioInputs } from '#source/application/scenario-editing';
import type { GroupDecision } from '#source/application/votes';
import type { groupNameForm, memberForm } from '#source/contract/forms';
import type { BidProgressStatus, BidTerms } from '#source/domain/bid';
import type { Comparable } from '#source/domain/comparable';
import type { CostLine } from '#source/domain/cost-line';
import type { Debt } from '#source/domain/debt';
import type { DecisionSubject, VoteChoice } from '#source/domain/decision';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { GroupRole, ShareMode } from '#source/domain/group';
import type { ListSearch } from '#source/domain/list-search';
import type { LotField, LotFieldValue, SavedSearch } from '#source/domain/lot';
import type { LotEdit } from '#source/domain/lot-edit';
import type { PilotMetrics } from '#source/domain/pilot-metrics';
import type { PipelineColumn } from '#source/domain/pipeline';
import type { PostalAddress } from '#source/domain/place';
import type { RecordReading } from '#source/domain/record-reading';
import type { ProfessionalReview } from '#source/domain/review';
import type { SaleTerms } from '#source/domain/sale-terms';

export enum ApiProblem {
  CROSS_ORIGIN = 'cross-origin',
  FAILED = 'failed',
  MISSING = 'missing',
  SIGNED_OUT = 'signed-out',
}

export type ApiError = { readonly problems: readonly string[] };

export type AssumptionsRequest = GroupAssumptions;

export type BidRequest = {
  readonly amountInCents: number;
  readonly isConfirmed: boolean;
  readonly progressStatus: BidProgressStatus;
  readonly terms: BidTerms;
};

export type BidProgressStatusRequest = { readonly progressStatus: BidProgressStatus };

export type BidsView = { readonly bids: readonly GroupBid[] };

export type PipelineView = {
  readonly discards: readonly DiscardNote[];
  readonly group: PurchaseGroup;
  readonly isAdmin: boolean;
  readonly items: readonly OpportunityListItem[];
};

export type ChecklistRequest = ChecklistAnswer;

export type ClassifyRequest = LotSelectionRequest & MoveRequest;

export type CostLineRequest = CostLine;

export type CreatedGroup = { readonly group: PurchaseGroup };

export type CreatedLot = { readonly opportunity: Opportunity };

export type DealMemberRequest = Omit<DealMemberUpdate, 'personId'>;

export type DealTermsRequest = DealTerms;

export type ComparableRequest = Comparable;

export type DebtRequest = Debt;

export type DocumentsRequest = LinkUpdate;

export type DossierView = {
  readonly generatedAt: string;
  readonly generatedBy: string;
  readonly lot: LotView;
};

export type FieldRequest = {
  readonly evidence: Evidence;
  readonly field: LotField;
  readonly value: LotFieldValue;
};

export type GroupLotsView = {
  readonly archivedCount: number;
  readonly digest: Digest;
  readonly feed: readonly FeedEntry[];
  readonly group: PurchaseGroup;
  readonly importFileIds: readonly string[];
  readonly isAdmin: boolean;
  readonly list: LotListView;
};

export type KeptImportFileView = { readonly fileId: string };

export type GroupSimulationRequest = {
  readonly contributionsInCents: readonly number[];
  readonly shareMode: ShareMode;
  readonly typedSharesInBasisPoints: readonly (number | null)[];
};

export type GroupSimulationView = SimulatedGroup;

export type GroupsView = {
  readonly groups: readonly PurchaseGroup[];
  readonly pendingInvitationCount: number;
  readonly person: Person;
};

export type ImportFinishRequest = {
  readonly changed: number;
  readonly created: number;
  readonly fileId: string;
  readonly listedIdentifiers: readonly string[];
  readonly origin: string;
  readonly rejectedRows: readonly RejectedLine[];
  readonly skipped: number;
  readonly states: readonly string[];
  readonly unchanged: number;
};

export type ImportPartRequest = {
  readonly firstLineNumber: number;
  readonly head: readonly string[];
  readonly lines: readonly string[];
  readonly origin: string;
};

export type ImportPartView = {
  readonly changed: number;
  readonly created: number;
  readonly listedIdentifiers: readonly string[];
  readonly problem: string | null;
  readonly rejectedRows: readonly RejectedLine[];
  readonly skipped: number;
  readonly states: readonly string[];
  readonly unchanged: number;
};

export type ImportResultView = {
  readonly rejectedRows: readonly RejectedLine[];
  readonly summary: ImportSummary;
};

type LotListView = {
  readonly filter: ListFilter;
  readonly matchCount: number;
  readonly page: ListPage<OpportunityListItem>;
  readonly ranges: ListRanges;
  readonly totalCount: number;
};

export type CitiesView = { readonly cities: readonly string[] };

export type ListingReadingRequest = ListingRequest;

export type ListingReadingView = ListingReading;

export type NeighborhoodsView = { readonly neighborhoods: readonly string[] };

export type ListSearchesView = { readonly searches: readonly ListSearchView[] };

export type ListSearchRequest = ListSearch;

export type ListSearchView = { readonly id: string; readonly name: string; readonly query: string };

export type LotPageView = LotView;

export type PostalAddressView = { readonly address: PostalAddress | null };

export type MemberRequest = InferOutput<typeof memberForm>;

export type DisplayNameRequest = { readonly displayName: string };

export type NotificationsView = NotificationList;

export type PersonView = { readonly person: Person };

export type LotSelectionRequest = { readonly opportunityIds: readonly string[] };

export type MoveRequest = { readonly reason: string; readonly to: PipelineColumn };

export type NewGroupRequest = InferOutput<typeof groupNameForm>;

export type NewLotRequest = LotEdit;

type RejectedLine = { readonly lineNumber: number; readonly problem: string };

export type ReviewRequest = ProfessionalReview;

export type RoleRequest = { readonly role: GroupRole };

export type RuleRequest = GroupRule;

export type RecordReadingRequest = RecordReading;

export type SaleTermsRequest = SaleTerms;

export type ScenarioRequest = ScenarioInputs;

export type SearchRequest = SavedSearch;

export type SettleView = { readonly moved: number };

export type SelectionResultView = SelectionResult;

export type SettingsView = {
  readonly assumedLotCount: number;
  readonly decisions: readonly GroupDecision[];
  readonly details: GroupDetails;
  readonly invitations: readonly PendingInvitation[];
  readonly isAdmin: boolean;
  readonly metrics: PilotMetrics;
};

export type InvitationsView = { readonly invitations: readonly ReceivedInvitation[] };

export type JoinedGroupView = AcceptedInvitation;

export type ShareModeRequest = { readonly shareMode: ShareMode };

export type SimulationView = { readonly analysis: LotAnalysis };

export type VoteRequest = { readonly choice: VoteChoice; readonly subject: DecisionSubject };
