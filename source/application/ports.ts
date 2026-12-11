import type { BidStatus, PaymentMethod } from '#source/domain/bid';
import type { Comparable } from '#source/domain/comparable';
import type { CostLine } from '#source/domain/cost-line';
import type { Debt } from '#source/domain/debt';
import type { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { GroupRole, MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group';
import type { DeliveryStatus, InvitationStatus } from '#source/domain/invitation';
import type { ListSearch } from '#source/domain/list-search';
import type { Lot, LotField, LotFieldValue, LotSource, SavedSearch } from '#source/domain/lot';
import type { FieldVersion } from '#source/domain/lot-evidence';
import type { PipelineColumn } from '#source/domain/pipeline';
import type { PostalAddress } from '#source/domain/place';
import type { RecordReading } from '#source/domain/record-reading';
import type { ProfessionalReview } from '#source/domain/review';
import type { SaleTerms } from '#source/domain/sale-terms';
import type { Verdict } from '#source/domain/verdict';

export enum ActivityKind {
  BID_EDITED = 'bid-edited',
  BID_RECORDED = 'bid-recorded',
  BID_UNDONE = 'bid-undone',
  CARD_MOVED = 'card-moved',
  CHECKLIST_ANSWERED = 'checklist-answered',
  COMPARABLE_ADDED = 'comparable-added',
  COMPARABLE_REMOVED = 'comparable-removed',
  COST_LINE_REMOVED = 'cost-line-removed',
  COST_LINE_SAVED = 'cost-line-saved',
  DAILY_RUN = 'daily-run',
  DEAL_CHANGED = 'deal-changed',
  DEBT_RECORDED = 'debt-recorded',
  DEBT_REMOVED = 'debt-removed',
  DOCUMENTS_CHANGED = 'documents-changed',
  LIST_CHECKED = 'list-checked',
  LIST_IMPORTED = 'list-imported',
  LOT_ARCHIVED = 'lot-archived',
  LOT_CHANGED = 'lot-changed',
  LOT_CREATED = 'lot-created',
  LOT_RESTORED = 'lot-restored',
  RECORD_READ = 'record-read',
  REVIEW_RECORDED = 'review-recorded',
  SALE_TERMS_CHANGED = 'sale-terms-changed',
  SALE_TERMS_CHECKED = 'sale-terms-checked',
  SCENARIO_CHANGED = 'scenario-changed',
  SETTINGS_CHANGED = 'settings-changed',
  VOTE_CAST = 'vote-cast',
}

export type Activity = {
  createdAt: string;
  createdBy: string | null;
  detail: ActivityDetail;
  groupId: string;
  isAutomatic: boolean;
  kind: ActivityKind;
  opportunityId: string | null;
};

export type ActivityDetail = Readonly<Record<string, number | string>>;

type LoggedActivity = Activity & ActivityNumber;

type ActivityNumber = {
  activityNumber: number;
};

export type ActivityRepository = {
  add: (activity: Activity) => Promise<void>;
  byOthers: (
    groupIds: readonly string[],
    kinds: readonly ActivityKind[],
    personId: string,
    limit: number,
  ) => Promise<readonly LoggedActivity[]>;
  feed: (
    groupId: string,
    kinds: readonly ActivityKind[],
    limit: number,
  ) => Promise<readonly Activity[]>;
  forOpportunity: (opportunityId: string) => Promise<readonly Activity[]>;
  latest: (opportunityId: string, kind: ActivityKind) => Promise<Activity | null>;
  latestForGroup: (groupId: string, kind: ActivityKind) => Promise<ReadonlyMap<string, Activity>>;
  recent: (groupId: string, limit: number) => Promise<readonly Activity[]>;
};

type ArchiveChange = {
  activities: readonly Activity[];
  archive: LotArchive | null;
  opportunityIds: readonly string[];
  updatedAt: string;
};

export type Bid = {
  amountInCents: number;
  ceilingInCents: number | null;
  createdAt: string;
  createdBy: string;
  depositInCents: number | null;
  id: string;
  opportunityId: string;
  paymentMethod: PaymentMethod | null;
  profitInCents: number | null;
  stageNumber: number | null;
  status: BidStatus;
  updatedAt: string;
};

export type BidRepository = {
  add: (bid: Bid) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly Bid[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly Bid[]>;
  remove: (bidId: string) => Promise<void>;
  update: (bid: Bid) => Promise<void>;
  updateStatus: (bidId: string, status: BidStatus, updatedAt: string) => Promise<void>;
};

export type CheckedSaleTerms = {
  checkedAt: string;
  terms: SaleTerms;
};

export type ChecklistRepository = {
  answers: (opportunityId: string) => Promise<readonly ChecklistAnswer[]>;
  answersForGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly ChecklistAnswer[]>>;
  save: (
    opportunityId: string,
    answer: ChecklistAnswer,
    updatedBy: string,
    updatedAt: string,
  ) => Promise<void>;
};

export type CityPrice = {
  city: string;
  neighborhood: string;
  pricePerSquareMeterInCents: number;
  state: string;
};

export type Clock = () => string;

export type DealMember = {
  displayName: string;
  joinOrder: number;
  maximumContributionInCents: number | null;
  personId: string;
  role: MemberRole;
  typedShareInBasisPoints: number | null;
};

export type DealRepository = {
  members: (opportunityId: string) => Promise<readonly DealMember[]>;
  membersForGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly DealMember[]>>;
  remove: (opportunityId: string, personId: string) => Promise<void>;
  save: (opportunityId: string, member: DealMember) => Promise<void>;
};

export type ComparableRepository = {
  add: (opportunityId: string, comparable: StoredComparable) => Promise<void>;
  forOpportunity: (opportunityId: string) => Promise<readonly StoredComparable[]>;
  remove: (opportunityId: string, comparableId: string) => Promise<void>;
};

export type DebtRepository = {
  add: (opportunityId: string, debt: StoredDebt) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly StoredDebt[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly StoredDebt[]>;
  remove: (opportunityId: string, debtId: string) => Promise<void>;
};

export type Digest = {
  auctions: readonly DigestAuction[];
  belowTargetCount: number;
  worthwhile: readonly DigestLot[];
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

export type DigestMail = {
  digest: Digest;
  groupName: string;
  recipients: readonly string[];
};

export type GroupAssumptions = {
  appraisalShareInBasisPoints: number | null;
  auctioneerCommissionInBasisPoints: number | null;
  brokerageInBasisPoints: number | null;
  cityPrices: readonly CityPrice[];
  condominiumFeePerMonthInCents: number | null;
  deedAndRegistrationInCents: number | null;
  documentsInCents: number | null;
  evictionFeesInCents: number | null;
  evictionInCents: number | null;
  incomeTaxInBasisPoints: number | null;
  legalAdvisoryInBasisPoints: number | null;
  monthsToSale: number | null;
  municipalPropertyTaxPerMonthInCents: number | null;
  propertyTransferTaxInBasisPoints: number | null;
  renovationInCents: number | null;
  renovationPerSquareMeterInCents: number | null;
  targetReturnInBasisPoints: number | null;
};

export type GroupMember = Person & RoleHolder;

export type GroupRepository = {
  addMember: (
    groupId: string,
    personId: string,
    createdAt: string,
    role: GroupRole,
  ) => Promise<void>;
  all: () => Promise<readonly PurchaseGroup[]>;
  create: (group: PurchaseGroup, createdBy: string, createdAt: string) => Promise<void>;
  find: (groupId: string) => Promise<PurchaseGroup | null>;
  forPerson: (personId: string) => Promise<readonly PurchaseGroup[]>;
  members: (groupId: string) => Promise<readonly GroupMember[]>;
  removeMember: (groupId: string, personId: string) => Promise<void>;
  rename: (groupId: string, name: string) => Promise<void>;
  rules: (groupId: string) => Promise<readonly GroupRule[]>;
  saveAssumptions: (groupId: string, assumptions: GroupAssumptions) => Promise<void>;
  saveRule: (groupId: string, rule: GroupRule) => Promise<void>;
  saveSearch: (groupId: string, search: SavedSearch) => Promise<void>;
  setRole: (groupId: string, personId: string, role: GroupRole) => Promise<void>;
};

export type GroupRule = {
  rule: DecisionRule;
  subject: DecisionSubject;
};

type Identified = {
  id: string;
};

export type IdentifierSource = () => string;

export type ImportChanges = {
  activities: readonly Activity[];
  createdOpportunities: readonly Opportunity[];
  listingChanges: readonly ListingChange[];
  versions: readonly VersionRecord[];
};

export type ImportFile = {
  content: Uint8Array<ArrayBuffer>;
  createdAt: string;
  createdBy: string;
  fileName: string;
  groupId: string;
  id: string;
};

export type ImportFileRepository = {
  find: (groupId: string, fileId: string, since: string) => Promise<ImportFile | null>;
  idsFor: (groupId: string, since: string) => Promise<readonly string[]>;
  removeBefore: (cutoff: string) => Promise<void>;
  save: (file: ImportFile) => Promise<void>;
};

export type ImportRepository = {
  save: (changes: ImportChanges) => Promise<void>;
};

export type Invitation = {
  createdAt: string;
  delivery: DeliveryStatus;
  email: string;
  groupId: string;
  id: string;
  invitedBy: string;
  status: InvitationStatus;
};

export type InvitationMail = {
  groupName: string;
  inviterName: string;
  recipient: string;
};

export type InvitationRepository = {
  add: (invitation: Invitation) => Promise<void>;
  answer: (invitationId: string, status: InvitationStatus, answeredAt: string) => Promise<void>;
  find: (invitationId: string) => Promise<Invitation | null>;
  markDelivery: (invitationId: string, delivery: DeliveryStatus) => Promise<void>;
  pendingForEmail: (email: string) => Promise<readonly Invitation[]>;
  pendingForGroup: (groupId: string) => Promise<readonly Invitation[]>;
};

export type ListCheck = {
  isAvailable: boolean;
  status: number;
};

export type ListingChange = {
  id: string;
  isInLatestList: boolean;
  lot: Lot;
  updatedAt: string;
};

export type ListProbe = {
  check: (state: string) => Promise<ListCheck>;
};

export type ListingPages = {
  text: (link: string) => Promise<string | null>;
};

export type ListSearchRepository = {
  forPerson: (groupId: string, personId: string) => Promise<readonly StoredListSearch[]>;
  remove: (groupId: string, personId: string, searchId: string) => Promise<void>;
  save: (search: StoredListSearch) => Promise<void>;
};

type LotArchive = {
  archivedAt: string;
  archivedBy: string;
};

export type LotFieldRepository = {
  add: (opportunityId: string, record: StoredFieldRecord) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly FieldVersion[]>>;
  forOpportunities: (
    opportunityIds: readonly string[],
  ) => Promise<ReadonlyMap<string, readonly FieldVersion[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly FieldVersion[]>;
};

export type LotVersion = {
  authorName: string;
  changedFields: readonly LotField[];
  createdAt: string;
  createdBy: string;
  lot: Lot;
  origin: string;
};

export type Notifier = {
  sendDigest: (mail: DigestMail) => Promise<number>;
  sendInvitation: (mail: InvitationMail) => Promise<DeliveryStatus>;
};

export type Opportunity = {
  archive: LotArchive | null;
  createdAt: string;
  createdBy: string;
  exitRule: string;
  groupId: string;
  id: string;
  isHeld: boolean;
  isInLatestList: boolean;
  lot: Lot;
  noticeLink: string;
  pipelineColumn: PipelineColumn;
  propertyRecordLink: string;
  purchaseStructure: PurchaseStructure | null;
  recordReading: RecordReading;
  shareMode: ShareMode;
  updatedAt: string;
};

export type OpportunityRepository = {
  addVersion: (opportunityId: string, version: LotVersion) => Promise<void>;
  changeArchive: (change: ArchiveChange) => Promise<void>;
  create: (opportunity: Opportunity, createdBy: string) => Promise<void>;
  find: (opportunityId: string) => Promise<Opportunity | null>;
  findBySource: (
    groupId: string,
    source: LotSource,
    sourceIdentifier: string,
  ) => Promise<Opportunity | null>;
  forGroup: (groupId: string) => Promise<readonly Opportunity[]>;
  forSourceIdentifiers: (
    groupId: string,
    sourceIdentifiers: readonly string[],
  ) => Promise<readonly Opportunity[]>;
  latestVersions: (opportunityIds: readonly string[]) => Promise<ReadonlyMap<string, LotVersion>>;
  saveRecordReading: (
    opportunityId: string,
    reading: RecordReading,
    updatedAt: string,
  ) => Promise<void>;
  settleCards: (cards: readonly SettledCard[]) => Promise<void>;
  update: (opportunity: Opportunity) => Promise<void>;
  versions: (opportunityId: string) => Promise<readonly LotVersion[]>;
  versionsForGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly LotVersion[]>>;
};

export type PeopleRepository = {
  find: (personId: string) => Promise<Person | null>;
  findByEmail: (email: string) => Promise<Person | null>;
  markNotification: (personId: string, activityNumber: number, isRead: boolean) => Promise<void>;
  markNotificationsRead: (personId: string, readAt: string) => Promise<void>;
  notificationStates: (personId: string) => Promise<ReadonlyMap<number, boolean>>;
  notificationsReadAt: (personId: string) => Promise<string | null>;
  save: (person: Person, createdAt: string) => Promise<void>;
};

export type Person = {
  displayName: string;
  email: string;
  id: string;
};

export type PhotoFile = {
  content: Uint8Array;
  contentType: string;
};

export type PhotoSource = {
  download: (link: string) => Promise<PhotoFile | null>;
};

export type PlaceLookup = {
  address: (postalCode: string) => Promise<PostalAddress | null>;
  cities: (state: string) => Promise<readonly string[]>;
};

export type Ports = {
  activities: ActivityRepository;
  bids: BidRepository;
  checklists: ChecklistRepository;
  clock: Clock;
  comparables: ComparableRepository;
  deals: DealRepository;
  debts: DebtRepository;
  groups: GroupRepository;
  identifiers: IdentifierSource;
  importFiles: ImportFileRepository;
  imports: ImportRepository;
  invitations: InvitationRepository;
  listProbe: ListProbe;
  listSearches: ListSearchRepository;
  listingPages: ListingPages;
  lotFields: LotFieldRepository;
  notifier: Notifier;
  opportunities: OpportunityRepository;
  people: PeopleRepository;
  photos: PhotoSource;
  places: PlaceLookup;
  reviews: ReviewRepository;
  saleTerms: SaleTermsRepository;
  scenarios: ScenarioRepository;
  votes: VoteRepository;
};

export type PurchaseGroup = {
  assumptions: GroupAssumptions;
  id: string;
  name: string;
  savedSearch: SavedSearch;
};

export type ReviewRepository = {
  add: (opportunityId: string, review: StoredReview) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly StoredReview[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly StoredReview[]>;
};

type RoleHolder = {
  role: GroupRole;
};

export type SaleTermsRepository = {
  checked: (opportunityId: string) => Promise<CheckedSaleTerms | null>;
  checkedForGroup: (groupId: string) => Promise<ReadonlyMap<string, CheckedSaleTerms>>;
  find: (opportunityId: string) => Promise<SaleTerms | null>;
  history: (opportunityId: string) => Promise<readonly SaleTermsVersion[]>;
  save: (
    opportunityId: string,
    terms: SaleTerms,
    updatedBy: string,
    updatedAt: string,
  ) => Promise<void>;
};

export type SaleTermsVersion = {
  authorName: string;
  createdAt: string;
  terms: SaleTerms;
};

export type ScenarioRepository = {
  find: (opportunityId: string) => Promise<StoredScenario | null>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, StoredScenario>>;
  save: (
    opportunityId: string,
    scenario: StoredScenario,
    updatedBy: string,
    updatedAt: string,
  ) => Promise<void>;
};

export type SettledCard = {
  activities: readonly Activity[];
  id: string;
  pipelineColumn: PipelineColumn;
  updatedAt: string;
};

export type StoredCostLine = CostLine & Identified;

export type StoredComparable = {
  comparable: Comparable;
  createdAt: string;
  createdBy: string;
  id: string;
};

export type StoredDebt = {
  createdAt: string;
  createdBy: string;
  debt: Debt;
  id: string;
};

type StoredFieldRecord = {
  createdAt: string;
  createdBy: string;
  evidence: Evidence;
  field: LotField;
  value: LotFieldValue;
};

export type StoredListSearch = {
  createdAt: string;
  groupId: string;
  id: string;
  personId: string;
  search: ListSearch;
};

export type StoredReview = {
  authorName: string;
  createdAt: string;
  createdBy: string;
  id: string;
  review: ProfessionalReview;
};

export type StoredScenario = {
  costLines: readonly StoredCostLine[];
  monthsToSale: number | null;
  plannedBidInCents: number | null;
  salePriceEvidence: Evidence;
  salePriceInCents: number | null;
  targetProfitInCents: number;
};

export type StoredVote = {
  amountInCents: number | null;
  choice: VoteChoice;
  createdAt: string;
  personId: string;
  rule: DecisionRule;
  subject: DecisionSubject;
};

export type VersionRecord = {
  opportunityId: string;
  version: LotVersion;
};

export type VoteRepository = {
  add: (opportunityId: string, vote: StoredVote) => Promise<void>;
  history: (opportunityId: string, subject: DecisionSubject) => Promise<readonly StoredVote[]>;
  historyForGroup: (
    groupId: string,
    subject: DecisionSubject,
  ) => Promise<ReadonlyMap<string, readonly StoredVote[]>>;
  latest: (opportunityId: string, subject: DecisionSubject) => Promise<readonly StoredVote[]>;
  latestForGroup: (
    groupId: string,
    subject: DecisionSubject,
  ) => Promise<ReadonlyMap<string, readonly StoredVote[]>>;
};
