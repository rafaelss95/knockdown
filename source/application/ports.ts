import type { ActivityKind } from '#source/domain/activity';
import type { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import type { Comparable } from '#source/domain/comparable';
import type { CostLine } from '#source/domain/cost-line';
import type { Debt } from '#source/domain/debt';
import type { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { GroupRole, MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group';
import type { InvitationDeliveryStatus, InvitationResponseStatus } from '#source/domain/invitation';
import type { ListSearch } from '#source/domain/list-search';
import type { Lot, LotField, LotFieldValue, LotSource, SavedSearch } from '#source/domain/lot';
import type { FieldVersion } from '#source/domain/lot-evidence';
import type { PipelineColumn } from '#source/domain/pipeline';
import type { PostalAddress } from '#source/domain/place';
import type { RecordReading } from '#source/domain/record-reading';
import type { ProfessionalReview } from '#source/domain/review';
import type { SaleTerms } from '#source/domain/sale-terms';
import type { Verdict } from '#source/domain/verdict';

export type Activity = {
  readonly createdAt: string;
  readonly createdBy: string | null;
  readonly detail: ActivityDetail;
  readonly groupId: string;
  readonly isAutomatic: boolean;
  readonly kind: ActivityKind;
  readonly opportunityId: string | null;
};

export type ActivityDetail = Readonly<Record<string, number | string>>;

export type AuditStamp = { readonly at: string; readonly by: string | null };

type LoggedActivity = Activity & ActivityNumber;

type ActivityNumber = { readonly activityNumber: number };

type ActivityPage = { readonly beforeNumber: number | null; readonly limit: number };

export type ActivityRepository = {
  readonly add: (activity: Activity) => Promise<void>;
  readonly byOthers: (
    groupIds: readonly string[],
    kinds: readonly ActivityKind[],
    personId: string,
    page: ActivityPage,
  ) => Promise<readonly LoggedActivity[]>;
  readonly feed: (
    groupId: string,
    kinds: readonly ActivityKind[],
    limit: number,
  ) => Promise<readonly Activity[]>;
  readonly forOpportunity: (opportunityId: string) => Promise<readonly Activity[]>;
  readonly latest: (opportunityId: string, kind: ActivityKind) => Promise<Activity | null>;
  readonly latestForGroup: (
    groupId: string,
    kind: ActivityKind,
  ) => Promise<ReadonlyMap<string, Activity>>;
  readonly recent: (groupId: string, limit: number) => Promise<readonly Activity[]>;
};

type ArchiveChange = {
  readonly activities: readonly Activity[];
  readonly archive: LotArchive | null;
  readonly opportunityIds: readonly string[];
  readonly stamp: AuditStamp;
};

export type Bid = {
  readonly amountInCents: number;
  readonly ceilingInCents: number | null;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly depositInCents: number | null;
  readonly id: string;
  readonly opportunityId: string;
  readonly paymentMethod: PaymentMethod | null;
  readonly profitInCents: number | null;
  readonly progressStatus: BidProgressStatus;
  readonly stageNumber: number | null;
  readonly updatedAt: string;
};

export type BidRepository = {
  readonly add: (bid: Bid) => Promise<void>;
  readonly forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly Bid[]>>;
  readonly forOpportunity: (opportunityId: string) => Promise<readonly Bid[]>;
  readonly remove: (bidId: string, stamp: AuditStamp) => Promise<void>;
  readonly update: (bid: Bid, stamp: AuditStamp) => Promise<void>;
  readonly updateProgressStatus: (
    bidId: string,
    progressStatus: BidProgressStatus,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type CheckedSaleTerms = { readonly checkedAt: string; readonly terms: SaleTerms };

export type ChecklistRepository = {
  readonly answers: (opportunityId: string) => Promise<readonly ChecklistAnswer[]>;
  readonly answersForGroup: (
    groupId: string,
  ) => Promise<ReadonlyMap<string, readonly ChecklistAnswer[]>>;
  readonly save: (
    opportunityId: string,
    answer: ChecklistAnswer,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type CityPrice = {
  readonly city: string;
  readonly neighborhood: string;
  readonly pricePerSquareMeterInCents: number;
  readonly state: string;
};

export type Clock = () => string;

export type DealMember = {
  readonly displayName: string;
  readonly joinOrder: number;
  readonly maximumContributionInCents: number | null;
  readonly personId: string;
  readonly role: MemberRole;
  readonly typedShareInBasisPoints: number | null;
};

export type DealRepository = {
  readonly members: (opportunityId: string) => Promise<readonly DealMember[]>;
  readonly membersForGroup: (
    groupId: string,
  ) => Promise<ReadonlyMap<string, readonly DealMember[]>>;
  readonly remove: (opportunityId: string, personId: string, stamp: AuditStamp) => Promise<void>;
  readonly save: (opportunityId: string, member: DealMember, stamp: AuditStamp) => Promise<void>;
};

export type ComparableRepository = {
  readonly add: (opportunityId: string, comparable: StoredComparable) => Promise<void>;
  readonly forOpportunity: (opportunityId: string) => Promise<readonly StoredComparable[]>;
  readonly remove: (
    opportunityId: string,
    comparableId: string,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type DebtRepository = {
  readonly add: (opportunityId: string, debt: StoredDebt) => Promise<void>;
  readonly forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly StoredDebt[]>>;
  readonly forOpportunity: (opportunityId: string) => Promise<readonly StoredDebt[]>;
  readonly remove: (opportunityId: string, debtId: string, stamp: AuditStamp) => Promise<void>;
};

export type Digest = {
  readonly auctions: readonly DigestAuction[];
  readonly belowTargetCount: number;
  readonly worthwhile: readonly DigestLot[];
};

export type DigestAuction = {
  readonly address: string;
  readonly bidInCents: number | null;
  readonly opportunityId: string;
  readonly startsAt: string | null;
  readonly startsOn: string;
  readonly verdict: Verdict;
};

export type DigestLot = {
  readonly address: string;
  readonly bidInCents: number | null;
  readonly city: string | null;
  readonly laterStageNumber: number | null;
  readonly maximumBidInCents: number | null;
  readonly opportunityId: string;
  readonly returnOnTotalCostInBasisPoints: number | null;
};

export type DigestMail = {
  readonly digest: Digest;
  readonly groupName: string;
  readonly recipients: readonly string[];
};

export type GroupAssumptions = {
  readonly appraisalShareInBasisPoints: number | null;
  readonly auctioneerCommissionInBasisPoints: number | null;
  readonly brokerageInBasisPoints: number | null;
  readonly cityPrices: readonly CityPrice[];
  readonly condominiumFeePerMonthInCents: number | null;
  readonly deedAndRegistrationInCents: number | null;
  readonly documentsInCents: number | null;
  readonly evictionFeesInCents: number | null;
  readonly evictionInCents: number | null;
  readonly incomeTaxInBasisPoints: number | null;
  readonly legalAdvisoryInBasisPoints: number | null;
  readonly monthsToSale: number | null;
  readonly municipalPropertyTaxPerMonthInCents: number | null;
  readonly propertyTransferTaxInBasisPoints: number | null;
  readonly renovationInCents: number | null;
  readonly renovationPerSquareMeterInCents: number | null;
  readonly targetReturnInBasisPoints: number | null;
};

export type GroupMember = Person & RoleHolder;

export type GroupRepository = {
  readonly addMember: (
    groupId: string,
    personId: string,
    role: GroupRole,
    stamp: AuditStamp,
  ) => Promise<void>;
  readonly all: () => Promise<readonly PurchaseGroup[]>;
  readonly create: (group: PurchaseGroup, stamp: AuditStamp) => Promise<void>;
  readonly find: (groupId: string) => Promise<PurchaseGroup | null>;
  readonly forPerson: (personId: string) => Promise<readonly PurchaseGroup[]>;
  readonly members: (groupId: string) => Promise<readonly GroupMember[]>;
  readonly removeMember: (groupId: string, personId: string, stamp: AuditStamp) => Promise<void>;
  readonly rename: (groupId: string, name: string, stamp: AuditStamp) => Promise<void>;
  readonly rules: (groupId: string) => Promise<readonly GroupRule[]>;
  readonly saveAssumptions: (
    groupId: string,
    assumptions: GroupAssumptions,
    stamp: AuditStamp,
  ) => Promise<void>;
  readonly saveRule: (groupId: string, rule: GroupRule, stamp: AuditStamp) => Promise<void>;
  readonly saveSearch: (groupId: string, search: SavedSearch, stamp: AuditStamp) => Promise<void>;
  readonly setRole: (
    groupId: string,
    personId: string,
    role: GroupRole,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type GroupRule = { readonly rule: DecisionRule; readonly subject: DecisionSubject };

type Identified = { readonly id: string };

export type IdentifierSource = () => string;

export type ImportChanges = {
  readonly activities: readonly Activity[];
  readonly createdOpportunities: readonly Opportunity[];
  readonly listingChanges: readonly ListingChange[];
  readonly versions: readonly VersionRecord[];
};

export type ImportFile = {
  readonly content: Uint8Array<ArrayBuffer>;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly fileName: string;
  readonly groupId: string;
  readonly id: string;
};

export type ImportFileRepository = {
  readonly find: (groupId: string, fileId: string, since: string) => Promise<ImportFile | null>;
  readonly idsFor: (groupId: string, since: string) => Promise<readonly string[]>;
  readonly removeBefore: (cutoff: string, stamp: AuditStamp) => Promise<void>;
  readonly save: (file: ImportFile) => Promise<void>;
};

export type ImportRepository = { readonly save: (changes: ImportChanges) => Promise<void> };

export type Invitation = {
  readonly createdAt: string;
  readonly delivery: InvitationDeliveryStatus;
  readonly email: string;
  readonly groupId: string;
  readonly id: string;
  readonly invitedBy: string;
  readonly responseStatus: InvitationResponseStatus;
};

export type InvitationMail = {
  readonly groupName: string;
  readonly inviterName: string;
  readonly recipient: string;
};

export type InvitationRepository = {
  readonly add: (invitation: Invitation) => Promise<void>;
  readonly answer: (
    invitationId: string,
    responseStatus: InvitationResponseStatus,
    stamp: AuditStamp,
  ) => Promise<void>;
  readonly find: (invitationId: string) => Promise<Invitation | null>;
  readonly markDelivery: (
    invitationId: string,
    delivery: InvitationDeliveryStatus,
    stamp: AuditStamp,
  ) => Promise<void>;
  readonly pendingForEmail: (email: string) => Promise<readonly Invitation[]>;
  readonly pendingForGroup: (groupId: string) => Promise<readonly Invitation[]>;
};

export type ListCheck = { readonly httpStatus: number; readonly isAvailable: boolean };

export type ListingChange = {
  readonly id: string;
  readonly isInLatestList: boolean;
  readonly lot: Lot;
  readonly updatedAt: string;
  readonly updatedBy: string | null;
};

export type ListProbe = { readonly check: (state: string) => Promise<ListCheck> };

export type ListingPages = { readonly text: (link: string) => Promise<string | null> };

export type ListSearchRepository = {
  readonly forPerson: (groupId: string, personId: string) => Promise<readonly StoredListSearch[]>;
  readonly remove: (
    groupId: string,
    personId: string,
    searchId: string,
    stamp: AuditStamp,
  ) => Promise<void>;
  readonly save: (search: StoredListSearch) => Promise<void>;
};

type LotArchive = { readonly archivedAt: string; readonly archivedBy: string };

export type LotFieldRepository = {
  readonly add: (opportunityId: string, record: StoredFieldRecord) => Promise<void>;
  readonly forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly FieldVersion[]>>;
  readonly forOpportunities: (
    opportunityIds: readonly string[],
  ) => Promise<ReadonlyMap<string, readonly FieldVersion[]>>;
  readonly forOpportunity: (opportunityId: string) => Promise<readonly FieldVersion[]>;
};

export type LotVersion = {
  readonly authorName: string;
  readonly changedFields: readonly LotField[];
  readonly createdAt: string;
  readonly createdBy: string;
  readonly lot: Lot;
  readonly origin: string;
};

export type Notifier = {
  readonly sendDigest: (mail: DigestMail) => Promise<number>;
  readonly sendInvitation: (mail: InvitationMail) => Promise<InvitationDeliveryStatus>;
};

export type Opportunity = {
  readonly archive: LotArchive | null;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly exitRule: string;
  readonly groupId: string;
  readonly id: string;
  readonly isHeld: boolean;
  readonly isInLatestList: boolean;
  readonly lot: Lot;
  readonly noticeLink: string;
  readonly pipelineColumn: PipelineColumn;
  readonly propertyRecordLink: string;
  readonly purchaseStructure: PurchaseStructure | null;
  readonly recordReading: RecordReading;
  readonly shareMode: ShareMode;
  readonly updatedAt: string;
};

export type OpportunityRepository = {
  readonly addVersion: (opportunityId: string, version: LotVersion) => Promise<void>;
  readonly changeArchive: (change: ArchiveChange) => Promise<void>;
  readonly create: (opportunity: Opportunity, createdBy: string) => Promise<void>;
  readonly find: (opportunityId: string) => Promise<Opportunity | null>;
  readonly findBySource: (
    groupId: string,
    source: LotSource,
    sourceIdentifier: string,
  ) => Promise<Opportunity | null>;
  readonly forGroup: (groupId: string) => Promise<readonly Opportunity[]>;
  readonly forSourceIdentifiers: (
    groupId: string,
    sourceIdentifiers: readonly string[],
  ) => Promise<readonly Opportunity[]>;
  readonly latestVersions: (
    opportunityIds: readonly string[],
  ) => Promise<ReadonlyMap<string, LotVersion>>;
  readonly saveRecordReading: (
    opportunityId: string,
    reading: RecordReading,
    stamp: AuditStamp,
  ) => Promise<void>;
  readonly settleCards: (cards: readonly SettledCard[]) => Promise<void>;
  readonly update: (opportunity: Opportunity, stamp: AuditStamp) => Promise<void>;
  readonly versions: (opportunityId: string) => Promise<readonly LotVersion[]>;
  readonly versionsForGroup: (
    groupId: string,
  ) => Promise<ReadonlyMap<string, readonly LotVersion[]>>;
};

export type PeopleRepository = {
  readonly find: (personId: string) => Promise<Person | null>;
  readonly findByEmail: (email: string) => Promise<Person | null>;
  readonly markNotification: (
    personId: string,
    activityNumber: number,
    isRead: boolean,
    stamp: AuditStamp,
  ) => Promise<void>;
  readonly markNotificationsRead: (personId: string, stamp: AuditStamp) => Promise<void>;
  readonly notificationStates: (personId: string) => Promise<ReadonlyMap<number, boolean>>;
  readonly notificationsReadAt: (personId: string) => Promise<string | null>;
  readonly save: (person: Person, stamp: AuditStamp) => Promise<void>;
};

export type Person = { readonly displayName: string; readonly email: string; readonly id: string };

export type PlaceLookup = {
  readonly address: (postalCode: string) => Promise<PostalAddress | null>;
  readonly cities: (state: string) => Promise<readonly string[]>;
};

export type Ports = {
  readonly activities: ActivityRepository;
  readonly bids: BidRepository;
  readonly checklists: ChecklistRepository;
  readonly clock: Clock;
  readonly comparables: ComparableRepository;
  readonly deals: DealRepository;
  readonly debts: DebtRepository;
  readonly groups: GroupRepository;
  readonly identifiers: IdentifierSource;
  readonly importFiles: ImportFileRepository;
  readonly imports: ImportRepository;
  readonly invitations: InvitationRepository;
  readonly listProbe: ListProbe;
  readonly listSearches: ListSearchRepository;
  readonly listingPages: ListingPages;
  readonly lotFields: LotFieldRepository;
  readonly notifier: Notifier;
  readonly opportunities: OpportunityRepository;
  readonly people: PeopleRepository;
  readonly places: PlaceLookup;
  readonly reviews: ReviewRepository;
  readonly saleTerms: SaleTermsRepository;
  readonly scenarios: ScenarioRepository;
  readonly votes: VoteRepository;
};

export type PurchaseGroup = {
  readonly assumptions: GroupAssumptions;
  readonly id: string;
  readonly name: string;
  readonly savedSearch: SavedSearch;
};

export type ReviewRepository = {
  readonly add: (opportunityId: string, review: StoredReview) => Promise<void>;
  readonly forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly StoredReview[]>>;
  readonly forOpportunity: (opportunityId: string) => Promise<readonly StoredReview[]>;
};

type RoleHolder = { readonly role: GroupRole };

export type SaleTermsRepository = {
  readonly checked: (opportunityId: string) => Promise<CheckedSaleTerms | null>;
  readonly checkedForGroup: (groupId: string) => Promise<ReadonlyMap<string, CheckedSaleTerms>>;
  readonly find: (opportunityId: string) => Promise<SaleTerms | null>;
  readonly history: (opportunityId: string) => Promise<readonly SaleTermsVersion[]>;
  readonly save: (opportunityId: string, terms: SaleTerms, stamp: AuditStamp) => Promise<void>;
};

export type SaleTermsVersion = {
  readonly authorName: string;
  readonly createdAt: string;
  readonly terms: SaleTerms;
};

export type ScenarioRepository = {
  readonly find: (opportunityId: string) => Promise<StoredScenario | null>;
  readonly forGroup: (groupId: string) => Promise<ReadonlyMap<string, StoredScenario>>;
  readonly save: (
    opportunityId: string,
    scenario: StoredScenario,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type SettledCard = {
  readonly activities: readonly Activity[];
  readonly id: string;
  readonly pipelineColumn: PipelineColumn;
  readonly updatedAt: string;
};

export type StoredCostLine = CostLine & Identified;

export type StoredComparable = {
  readonly comparable: Comparable;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly id: string;
};

export type StoredDebt = {
  readonly createdAt: string;
  readonly createdBy: string;
  readonly debt: Debt;
  readonly id: string;
};

type StoredFieldRecord = {
  readonly createdAt: string;
  readonly createdBy: string;
  readonly evidence: Evidence;
  readonly field: LotField;
  readonly value: LotFieldValue;
};

export type StoredListSearch = {
  readonly createdAt: string;
  readonly groupId: string;
  readonly id: string;
  readonly personId: string;
  readonly search: ListSearch;
};

export type StoredReview = {
  readonly authorName: string;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly id: string;
  readonly review: ProfessionalReview;
};

export type StoredScenario = {
  readonly costLines: readonly StoredCostLine[];
  readonly monthsToSale: number | null;
  readonly plannedBidInCents: number | null;
  readonly salePriceEvidence: Evidence;
  readonly salePriceInCents: number | null;
  readonly targetProfitInCents: number;
};

export type StoredVote = {
  readonly amountInCents: number | null;
  readonly choice: VoteChoice;
  readonly createdAt: string;
  readonly personId: string;
  readonly rule: DecisionRule;
  readonly subject: DecisionSubject;
};

export type VersionRecord = { readonly opportunityId: string; readonly version: LotVersion };

export type VoteRepository = {
  readonly add: (opportunityId: string, vote: StoredVote) => Promise<void>;
  readonly history: (
    opportunityId: string,
    subject: DecisionSubject,
  ) => Promise<readonly StoredVote[]>;
  readonly historyForGroup: (
    groupId: string,
    subject: DecisionSubject,
  ) => Promise<ReadonlyMap<string, readonly StoredVote[]>>;
  readonly latest: (
    opportunityId: string,
    subject: DecisionSubject,
  ) => Promise<readonly StoredVote[]>;
  readonly latestForGroup: (
    groupId: string,
    subject: DecisionSubject,
  ) => Promise<ReadonlyMap<string, readonly StoredVote[]>>;
};
