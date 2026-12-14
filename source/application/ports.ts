import type { InferOutput } from 'valibot';
import {
  array,
  boolean,
  enum_,
  intersect,
  nullable,
  number,
  object,
  pipe,
  readonly,
  record,
  string,
  union,
} from 'valibot';
import type { Comparable } from '#source/domain/comparable';
import type { CostLine } from '#source/domain/cost-line';
import type { VoteChoice } from '#source/domain/decision';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { InvitationDeliveryStatus, InvitationResponseStatus } from '#source/domain/invitation';
import type { ListSearch } from '#source/domain/list-search';
import type { Lot, LotFieldValue, LotSource, SavedSearch } from '#source/domain/lot';
import type { FieldVersion } from '#source/domain/lot-evidence';
import type { PostalAddress } from '#source/domain/place';
import type { RecordReading } from '#source/domain/record-reading';
import type { SaleTerms } from '#source/domain/sale-terms';
import { ActivityKind } from '#source/domain/activity';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { costLineSchema } from '#source/domain/cost-line';
import { debtSchema } from '#source/domain/debt';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { evidenceSchema } from '#source/domain/evidence';
import { FunnelColumn } from '#source/domain/funnel';
import { GroupRole, MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group';
import { LotField, lotSchema, savedSearchSchema } from '#source/domain/lot';
import { recordReadingSchema } from '#source/domain/record-reading';
import { professionalReviewSchema } from '#source/domain/review';
import { Verdict } from '#source/domain/verdict';

export const activitySchema = object({
  createdAt: string(),
  createdBy: nullable(string()),
  detail: record(string(), union([string(), number()])),
  groupId: string(),
  isAutomatic: boolean(),
  kind: enum_(ActivityKind),
  opportunityId: nullable(string()),
});
export const storedDebtSchema = object({
  createdAt: string(),
  createdBy: string(),
  debt: debtSchema,
  id: string(),
});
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
  createdAt: string(),
  createdBy: string(),
  id: string(),
  review: professionalReviewSchema,
});
const identifiedSchema = object({ id: string() });
export const storedScenarioSchema = object({
  costLines: pipe(array(intersect([costLineSchema, identifiedSchema])), readonly()),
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
  opportunityId: string(),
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
  changedFields: pipe(array(enum_(LotField)), readonly()),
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
  cityPrices: pipe(array(cityPriceSchema), readonly()),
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
const digestAuctionSchema = object({
  address: string(),
  bidInCents: nullable(number()),
  opportunityId: string(),
  startsAt: nullable(string()),
  startsOn: string(),
  verdict: enum_(Verdict),
});
const digestLotSchema = object({
  address: string(),
  bidInCents: nullable(number()),
  city: nullable(string()),
  laterStageNumber: nullable(number()),
  maximumBidInCents: nullable(number()),
  opportunityId: string(),
  returnOnTotalCostInBasisPoints: nullable(number()),
});
export const digestSchema = object({
  auctions: pipe(array(digestAuctionSchema), readonly()),
  belowTargetCount: number(),
  worthwhile: pipe(array(digestLotSchema), readonly()),
});

type AccountRemoval = {
  activities: readonly Activity[];
  keptName: string;
  personId: string;
  removedGroupIds: readonly string[];
};

export type ActivityDetail = Readonly<Record<string, number | string>>;

export type AuditStamp = { at: string; by: string | null };

export type LoggedActivity = Activity & ActivityNumber;

type ActivityNumber = { activityNumber: number };

type ActivityPage = { beforeNumber: number | null; limit: number };

export type ActivityRepository = {
  add: (activity: Activity) => Promise<void>;
  byOthers: (
    groupIds: readonly string[],
    kinds: readonly ActivityKind[],
    personId: string,
    page: ActivityPage,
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
  stamp: AuditStamp;
};

export type BidRepository = {
  add: (bid: Bid) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly Bid[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly Bid[]>;
  remove: (bidId: string, stamp: AuditStamp) => Promise<void>;
  update: (bid: Bid, stamp: AuditStamp) => Promise<void>;
  updateProgressStatus: (
    bidId: string,
    progressStatus: BidProgressStatus,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type CheckedSaleTerms = { checkedAt: string; terms: SaleTerms };

export type ChecklistRepository = {
  answers: (opportunityId: string) => Promise<readonly ChecklistAnswer[]>;
  answersForGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly ChecklistAnswer[]>>;
  save: (opportunityId: string, answer: ChecklistAnswer, stamp: AuditStamp) => Promise<void>;
};

export type Clock = () => string;

export type DealRepository = {
  members: (opportunityId: string) => Promise<readonly DealMember[]>;
  membersForGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly DealMember[]>>;
  remove: (opportunityId: string, personId: string, stamp: AuditStamp) => Promise<void>;
  save: (opportunityId: string, members: readonly DealMember[], stamp: AuditStamp) => Promise<void>;
};

export type ComparableRepository = {
  add: (opportunityId: string, comparable: StoredComparable) => Promise<void>;
  forOpportunity: (opportunityId: string) => Promise<readonly StoredComparable[]>;
  remove: (opportunityId: string, comparableId: string, stamp: AuditStamp) => Promise<void>;
};

export type DebtRepository = {
  add: (opportunityId: string, debt: StoredDebt) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly StoredDebt[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly StoredDebt[]>;
  remove: (opportunityId: string, debtId: string, stamp: AuditStamp) => Promise<void>;
};

export type DigestMail = { digest: Digest; groupName: string; recipients: readonly string[] };

export type GroupMember = Person & RoleHolder;

export type GroupRepository = {
  addMember: (
    groupId: string,
    personId: string,
    role: GroupRole,
    stamp: AuditStamp,
  ) => Promise<void>;
  all: () => Promise<readonly PurchaseGroup[]>;
  create: (group: PurchaseGroup, stamp: AuditStamp) => Promise<void>;
  everyone: (groupId: string) => Promise<readonly Person[]>;
  fellowMembers: (personId: string) => Promise<ReadonlyMap<string, readonly GroupMember[]>>;
  find: (groupId: string) => Promise<PurchaseGroup | null>;
  forPerson: (personId: string) => Promise<readonly PurchaseGroup[]>;
  members: (groupId: string) => Promise<readonly GroupMember[]>;
  removeMember: (groupId: string, personId: string, stamp: AuditStamp) => Promise<void>;
  rename: (groupId: string, name: string, stamp: AuditStamp) => Promise<void>;
  rules: (groupId: string) => Promise<readonly GroupRule[]>;
  saveAssumptions: (
    groupId: string,
    assumptions: GroupAssumptions,
    stamp: AuditStamp,
  ) => Promise<void>;
  saveRule: (groupId: string, rule: GroupRule, stamp: AuditStamp) => Promise<void>;
  saveSearch: (groupId: string, search: SavedSearch, stamp: AuditStamp) => Promise<void>;
  setRole: (groupId: string, personId: string, role: GroupRole, stamp: AuditStamp) => Promise<void>;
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
  removeBefore: (cutoff: string, stamp: AuditStamp) => Promise<void>;
  save: (file: ImportFile) => Promise<void>;
};

export type ImportRepository = { save: (changes: ImportChanges) => Promise<void> };

export type Invitation = {
  createdAt: string;
  delivery: InvitationDeliveryStatus;
  email: string;
  groupId: string;
  id: string;
  invitedBy: string;
  responseStatus: InvitationResponseStatus;
};

export type InvitationMail = { groupName: string; inviterName: string; recipient: string };

export type InvitationRepository = {
  add: (invitation: Invitation) => Promise<void>;
  answer: (
    invitationId: string,
    responseStatus: InvitationResponseStatus,
    stamp: AuditStamp,
  ) => Promise<void>;
  find: (invitationId: string) => Promise<Invitation | null>;
  markDelivery: (
    invitationId: string,
    delivery: InvitationDeliveryStatus,
    stamp: AuditStamp,
  ) => Promise<void>;
  pendingForEmail: (email: string) => Promise<readonly Invitation[]>;
  pendingForGroup: (groupId: string) => Promise<readonly Invitation[]>;
};

export type ListCheck = { httpStatus: number; isAvailable: boolean };

export type ListingChange = {
  id: string;
  isInLatestList: boolean;
  lot: Lot;
  updatedAt: string;
  updatedBy: string | null;
};

export type ListProbe = { check: (state: string) => Promise<ListCheck> };

export type ListingPages = { text: (link: string) => Promise<string | null> };

export type ListSearchRepository = {
  forPerson: (groupId: string, personId: string) => Promise<readonly StoredListSearch[]>;
  remove: (groupId: string, personId: string, searchId: string, stamp: AuditStamp) => Promise<void>;
  save: (search: StoredListSearch) => Promise<void>;
};

export type LotFieldRepository = {
  add: (opportunityId: string, record: StoredFieldRecord) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly FieldVersion[]>>;
  forOpportunities: (
    opportunityIds: readonly string[],
  ) => Promise<ReadonlyMap<string, readonly FieldVersion[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly FieldVersion[]>;
};

export type Notifier = {
  sendDigest: (mail: DigestMail) => Promise<number>;
  sendInvitation: (mail: InvitationMail) => Promise<InvitationDeliveryStatus>;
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
  moveCards: (cards: readonly MovedCard[], stamp: AuditStamp) => Promise<void>;
  saveRecordReading: (
    opportunityId: string,
    reading: RecordReading,
    stamp: AuditStamp,
  ) => Promise<void>;
  settleCards: (cards: readonly SettledCard[]) => Promise<void>;
  update: (opportunity: Opportunity, stamp: AuditStamp) => Promise<void>;
  versions: (opportunityId: string) => Promise<readonly LotVersion[]>;
  versionsForGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly LotVersion[]>>;
};

export type PeopleRepository = {
  find: (personId: string) => Promise<Person | null>;
  findByEmail: (email: string) => Promise<Person | null>;
  forget: (removal: AccountRemoval, stamp: AuditStamp) => Promise<void>;
  markNotification: (
    personId: string,
    activityNumber: number,
    isRead: boolean,
    stamp: AuditStamp,
  ) => Promise<void>;
  markNotificationsRead: (personId: string, stamp: AuditStamp) => Promise<void>;
  named: (personIds: readonly string[]) => Promise<readonly Person[]>;
  notificationStates: (personId: string) => Promise<ReadonlyMap<number, boolean>>;
  notificationsReadAt: (personId: string) => Promise<string | null>;
  save: (person: Person, stamp: AuditStamp) => Promise<void>;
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
  places: PlaceLookup;
  reviews: ReviewRepository;
  saleTerms: SaleTermsRepository;
  scenarios: ScenarioRepository;
  votes: VoteRepository;
};

export type ReviewRepository = {
  add: (opportunityId: string, review: StoredReview) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, readonly StoredReview[]>>;
  forOpportunity: (opportunityId: string) => Promise<readonly StoredReview[]>;
};

export type SaleTermsRepository = {
  checked: (opportunityId: string) => Promise<CheckedSaleTerms | null>;
  checkedForGroup: (groupId: string) => Promise<ReadonlyMap<string, CheckedSaleTerms>>;
  find: (opportunityId: string) => Promise<SaleTerms | null>;
  history: (opportunityId: string) => Promise<readonly SaleTermsVersion[]>;
  save: (opportunityId: string, terms: SaleTerms, stamp: AuditStamp) => Promise<void>;
};

export type SaleTermsVersion = { authorName: string; createdAt: string; terms: SaleTerms };

export type ScenarioRepository = {
  create: (opportunityId: string, scenario: StoredScenario, stamp: AuditStamp) => Promise<void>;
  find: (opportunityId: string) => Promise<StoredScenario | null>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, StoredScenario>>;
  removeCostLine: (opportunityId: string, costLineId: string, stamp: AuditStamp) => Promise<void>;
  saveCostLine: (opportunityId: string, line: StoredCostLine, stamp: AuditStamp) => Promise<void>;
  saveInputs: (opportunityId: string, inputs: StoredInputs, stamp: AuditStamp) => Promise<void>;
};

export type MovedCard = {
  activity: Activity;
  funnelColumn: FunnelColumn;
  id: string;
  isHeld: boolean;
};

export type SettledCard = {
  activities: readonly Activity[];
  funnelColumn: FunnelColumn;
  id: string;
  updatedAt: string;
};

export type StoredCostLine = CostLine & Identified;

export type StoredComparable = {
  comparable: Comparable;
  createdAt: string;
  createdBy: string;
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

export type StoredVote = {
  amountInCents: number | null;
  choice: VoteChoice;
  createdAt: string;
  personId: string;
  rule: DecisionRule;
  subject: DecisionSubject;
};

export type VersionRecord = { opportunityId: string; version: LotVersion };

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

export type Activity = InferOutput<typeof activitySchema>;

export type Bid = InferOutput<typeof bidSchema>;

export type CityPrice = InferOutput<typeof cityPriceSchema>;

export type DealMember = InferOutput<typeof dealMemberSchema>;

export type Digest = InferOutput<typeof digestSchema>;

export type DigestAuction = InferOutput<typeof digestAuctionSchema>;

export type DigestLot = InferOutput<typeof digestLotSchema>;

export type GroupAssumptions = InferOutput<typeof groupAssumptionsSchema>;

export type GroupRule = InferOutput<typeof groupRuleSchema>;

type Identified = InferOutput<typeof identifiedSchema>;

type LotArchive = InferOutput<typeof lotArchiveSchema>;

export type LotVersion = InferOutput<typeof lotVersionSchema>;

export type Opportunity = InferOutput<typeof opportunitySchema>;

export type Person = InferOutput<typeof personSchema>;

export type PurchaseGroup = InferOutput<typeof purchaseGroupSchema>;

type RoleHolder = InferOutput<typeof roleHolderSchema>;

export type StoredDebt = InferOutput<typeof storedDebtSchema>;

export type StoredReview = InferOutput<typeof storedReviewSchema>;

export type StoredInputs = Omit<StoredScenario, 'costLines'>;

export type StoredScenario = InferOutput<typeof storedScenarioSchema>;
