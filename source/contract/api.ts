import type { LotAnalysis } from '#source/application/analysis.ts';
import type { GroupBid } from '#source/application/bids.ts';
import type { DealMemberUpdate, DealTerms } from '#source/application/deal.ts';
import type { SimulatedGroup } from '#source/application/group-simulation.ts';
import type {
  AcceptedInvitation,
  PendingInvitation,
  ReceivedInvitation,
} from '#source/application/invitations.ts';
import type { ListFilter, ListPage, ListRanges } from '#source/application/list-filter.ts';
import type { ImportSummary } from '#source/application/list-import.ts';
import type { ListingReading, ListingRequest } from '#source/application/listing-readings.ts';
import type { ArchivedLot, SelectionResult } from '#source/application/lot-archive.ts';
import type { LinkUpdate, OpportunityListItem } from '#source/application/opportunities.ts';
import type { GroupDetails } from '#source/application/people.ts';
import type { FeedEntry } from '#source/application/pipeline-moves.ts';
import type {
  Digest,
  GroupAssumptions,
  GroupRule,
  Opportunity,
  Person,
  PurchaseGroup,
} from '#source/application/ports.ts';
import type { LotView, ScenarioInputs } from '#source/application/scenario-editing.ts';
import type { GroupDecision } from '#source/application/votes.ts';
import type { BidStatus, BidTerms } from '#source/domain/bid.ts';
import type { Comparable } from '#source/domain/comparable.ts';
import type { CostLine } from '#source/domain/cost-line.ts';
import type { Debt } from '#source/domain/debt.ts';
import type { DecisionSubject, VoteChoice } from '#source/domain/decision.ts';
import type { ChecklistAnswer, SaleType } from '#source/domain/diligence.ts';
import type { Evidence } from '#source/domain/evidence.ts';
import type { GroupRole, ShareMode } from '#source/domain/group.ts';
import type { ListSearch } from '#source/domain/list-search.ts';
import type { LotField, LotFieldValue, PropertyKind, SavedSearch } from '#source/domain/lot.ts';
import type { PilotMetrics } from '#source/domain/pilot-metrics.ts';
import type { PipelineColumn } from '#source/domain/pipeline.ts';
import type { PostalAddress } from '#source/domain/place.ts';
import type { RecordReading } from '#source/domain/record-reading.ts';
import type { ProfessionalReview } from '#source/domain/review.ts';
import type { SaleTerms } from '#source/domain/sale-terms.ts';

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

export type MemberRequest = {
  email: string;
};

export type DisplayNameRequest = {
  displayName: string;
};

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

export type NewGroupRequest = {
  name: string;
};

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
