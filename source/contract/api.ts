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
import type { ArchivedLot, SelectionResult } from '#source/application/lot-archive';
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
import type { BidStatus, BidTerms } from '#source/domain/bid';
import type { Comparable } from '#source/domain/comparable';
import type { CostLine } from '#source/domain/cost-line';
import type { Debt } from '#source/domain/debt';
import type { DecisionSubject, VoteChoice } from '#source/domain/decision';
import type { ChecklistAnswer, SaleType } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { GroupRole, ShareMode } from '#source/domain/group';
import type { ListSearch } from '#source/domain/list-search';
import type { LotField, LotFieldValue, PropertyKind, SavedSearch } from '#source/domain/lot';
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

export type ApiError = {
  problems: readonly string[];
};

export type ArchivedLotsView = {
  lots: readonly ArchivedLot[];
};

export type AssumptionsRequest = GroupAssumptions;

export type BidRequest = {
  amountInCents: number;
  isConfirmed: boolean;
  status: BidStatus;
  terms: BidTerms;
};

export type BidStatusRequest = {
  status: BidStatus;
};

export type BidsView = {
  bids: readonly GroupBid[];
};

export type PipelineView = {
  discards: readonly DiscardNote[];
  group: PurchaseGroup;
  isAdmin: boolean;
  items: readonly OpportunityListItem[];
};

export type ChecklistRequest = ChecklistAnswer;

export type ClassifyRequest = LotSelectionRequest & MoveRequest;

export type CostLineRequest = CostLine;

export type CreatedGroup = {
  group: PurchaseGroup;
};

export type CreatedLot = {
  opportunity: Opportunity;
};

export type DealMemberRequest = Omit<DealMemberUpdate, 'personId'>;

export type DealTermsRequest = DealTerms;

export type ComparableRequest = Comparable;

export type DebtRequest = Debt;

export type DocumentsRequest = LinkUpdate;

export type DossierView = {
  generatedAt: string;
  generatedBy: string;
  lot: LotView;
};

export type FieldRequest = {
  evidence: Evidence;
  field: LotField;
  value: LotFieldValue;
};

export type GroupLotsView = {
  archivedCount: number;
  digest: Digest;
  feed: readonly FeedEntry[];
  group: PurchaseGroup;
  importFileIds: readonly string[];
  isAdmin: boolean;
  list: LotListView;
};

export type KeptImportFileView = {
  fileId: string;
};

export type GroupSimulationRequest = {
  contributionsInCents: readonly number[];
  shareMode: ShareMode;
  typedSharesInBasisPoints: readonly (number | null)[];
};

export type GroupSimulationView = SimulatedGroup;

export type GroupsView = {
  groups: readonly PurchaseGroup[];
  pendingInvitationCount: number;
  person: Person;
};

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

export type ImportPartView = {
  changed: number;
  created: number;
  listedIdentifiers: readonly string[];
  problem: string | null;
  rejectedRows: readonly RejectedLine[];
  skipped: number;
  states: readonly string[];
  unchanged: number;
};

export type ImportResultView = {
  rejectedRows: readonly RejectedLine[];
  summary: ImportSummary;
};

type LotListView = {
  filter: ListFilter;
  matchCount: number;
  page: ListPage<OpportunityListItem>;
  ranges: ListRanges;
  totalCount: number;
};

export type CitiesView = {
  cities: readonly string[];
};

export type ListingReadingRequest = ListingRequest;

export type ListingReadingView = ListingReading;

export type NeighborhoodsView = {
  neighborhoods: readonly string[];
};

export type ListSearchesView = {
  searches: readonly ListSearchView[];
};

export type ListSearchRequest = ListSearch;

export type ListSearchView = {
  id: string;
  name: string;
  query: string;
};

export type LotPageView = LotView;

export type PostalAddressView = {
  address: PostalAddress | null;
};

export type MemberRequest = InferOutput<typeof memberForm>;

export type DisplayNameRequest = {
  displayName: string;
};

export type NotificationsView = NotificationList;

export type PersonView = {
  person: Person;
};

export type LotSelectionRequest = {
  opportunityIds: readonly string[];
};

export type MoveRequest = {
  reason: string;
  to: PipelineColumn;
};

export type NewGroupRequest = InferOutput<typeof groupNameForm>;

export type NewLotRequest = {
  address: string;
  appraisalValueInCents: number | null;
  bathroomCount: number | null;
  bedroomCount: number | null;
  city: string;
  description: string;
  floorNumber: number | null;
  kind: PropertyKind | null;
  link: string;
  neighborhood: string;
  parkingSpaceCount: number | null;
  priceInCents: number | null;
  privateAreaInSquareDecimeters: number | null;
  recordNumber: string;
  saleType: SaleType | null;
  state: string;
  totalAreaInSquareDecimeters: number | null;
};

type RejectedLine = {
  lineNumber: number;
  problem: string;
};

export type ReviewRequest = ProfessionalReview;

export type RoleRequest = {
  role: GroupRole;
};

export type RuleRequest = GroupRule;

export type RecordReadingRequest = RecordReading;

export type SaleTermsRequest = SaleTerms;

export type ScenarioRequest = ScenarioInputs;

export type SearchRequest = SavedSearch;

export type SettleView = {
  moved: number;
};

export type SelectionResultView = SelectionResult;

export type SettingsView = {
  assumedLotCount: number;
  decisions: readonly GroupDecision[];
  details: GroupDetails;
  invitations: readonly PendingInvitation[];
  isAdmin: boolean;
  metrics: PilotMetrics;
};

export type InvitationsView = {
  invitations: readonly ReceivedInvitation[];
};

export type JoinedGroupView = AcceptedInvitation;

export type ShareModeRequest = {
  shareMode: ShareMode;
};

export type SimulationView = {
  analysis: LotAnalysis;
};

export type VoteRequest = {
  choice: VoteChoice;
  subject: DecisionSubject;
};
