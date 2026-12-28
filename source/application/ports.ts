import type { AccessEmailRepository } from '#source/application/access-email-repository';
import type { AuditStamp } from '#source/application/audit-stamp';
import type {
  Activity,
  Bid,
  DealMember,
  Digest,
  GroupAssumptions,
  GroupRule,
  LotArchive,
  LotVersion,
  Opportunity,
  Person,
  PurchaseGroup,
  RoleHolder,
  StoredCostLine,
  StoredDebt,
  StoredInputs,
  StoredReview,
  StoredScenario,
} from '#source/application/stored-records';
import type { ActivityKind } from '#source/domain/activity';
import type { BidProgressStatus } from '#source/domain/bid';
import type { Comparable } from '#source/domain/comparable';
import type { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { Evidence } from '#source/domain/evidence';
import type { FunnelColumn } from '#source/domain/funnel';
import type { GroupRole } from '#source/domain/group';
import type { InvitationDeliveryStatus, InvitationResponseStatus } from '#source/domain/invitation';
import type { ListSearch } from '#source/domain/list-search';
import type { Lot, LotField, LotFieldValue, SavedSearch } from '#source/domain/lot';
import type { FieldVersion } from '#source/domain/lot-evidence';
import type { PricedLot } from '#source/domain/neighborhood';
import type { PostalAddress } from '#source/domain/place';
import type { RecordReading } from '#source/domain/record-reading';
import type { SaleTerms } from '#source/domain/sale-terms';

type AccountRemoval = {
  activities: ReadonlyArray<Activity>;
  keptName: string;
  personId: string;
  removedGroupIds: ReadonlyArray<string>;
};

type ActivityNumber = { activityNumber: number };

type ActivityPage = { beforeNumber: number | null; limit: number };

export type ActivityRepository = {
  add: (activity: Activity) => Promise<void>;
  byOthers: (
    groupIds: ReadonlyArray<string>,
    kinds: ReadonlyArray<ActivityKind>,
    personId: string,
    page: ActivityPage,
  ) => Promise<ReadonlyArray<LoggedActivity>>;
  feed: (
    groupId: string,
    kinds: ReadonlyArray<ActivityKind>,
    limit: number,
  ) => Promise<ReadonlyArray<Activity>>;
  forOpportunity: (opportunityId: string) => Promise<ReadonlyArray<Activity>>;
  latest: (opportunityId: string, kind: ActivityKind) => Promise<Activity | null>;
  latestForGroup: (groupId: string, kind: ActivityKind) => Promise<ReadonlyMap<string, Activity>>;
};

type ArchiveChange = {
  activities: ReadonlyArray<Activity>;
  archive: LotArchive | null;
  opportunityIds: ReadonlyArray<string>;
  stamp: AuditStamp;
};

export type BidRepository = {
  add: (opportunityId: string, bid: Bid) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, ReadonlyArray<Bid>>>;
  forOpportunity: (opportunityId: string) => Promise<ReadonlyArray<Bid>>;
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
  answers: (opportunityId: string) => Promise<ReadonlyArray<ChecklistAnswer>>;
  answersForGroup: (
    groupId: string,
  ) => Promise<ReadonlyMap<string, ReadonlyArray<ChecklistAnswer>>>;
  save: (opportunityId: string, answer: ChecklistAnswer, stamp: AuditStamp) => Promise<void>;
};

export type Clock = () => string;

export type ComparableRepository = {
  add: (opportunityId: string, comparable: StoredComparable, stamp: AuditStamp) => Promise<void>;
  forOpportunity: (opportunityId: string) => Promise<ReadonlyArray<StoredComparable>>;
  remove: (opportunityId: string, comparableId: string, stamp: AuditStamp) => Promise<void>;
};

export type DealRepository = {
  members: (opportunityId: string) => Promise<ReadonlyArray<DealMember>>;
  membersForGroup: (groupId: string) => Promise<ReadonlyMap<string, ReadonlyArray<DealMember>>>;
  save: (
    opportunityId: string,
    members: ReadonlyArray<DealMember>,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type DebtRepository = {
  add: (opportunityId: string, debt: StoredDebt, stamp: AuditStamp) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, ReadonlyArray<StoredDebt>>>;
  forOpportunity: (opportunityId: string) => Promise<ReadonlyArray<StoredDebt>>;
  remove: (opportunityId: string, debtId: string, stamp: AuditStamp) => Promise<void>;
};

export type DigestMail = { digest: Digest; groupName: string; recipients: ReadonlyArray<string> };

export type GroupMember = Person & RoleHolder;

export type GroupRepository = {
  addMember: (
    groupId: string,
    personId: string,
    role: GroupRole,
    stamp: AuditStamp,
  ) => Promise<void>;
  all: () => Promise<ReadonlyArray<PurchaseGroup>>;
  create: (group: PurchaseGroup, stamp: AuditStamp) => Promise<void>;
  everyone: (groupId: string) => Promise<ReadonlyArray<Person>>;
  fellowMembers: (personId: string) => Promise<ReadonlyMap<string, ReadonlyArray<GroupMember>>>;
  find: (groupId: string) => Promise<PurchaseGroup | null>;
  forPerson: (personId: string) => Promise<ReadonlyArray<PurchaseGroup>>;
  members: (groupId: string) => Promise<ReadonlyArray<GroupMember>>;
  removeMember: (groupId: string, personId: string, stamp: AuditStamp) => Promise<void>;
  rename: (groupId: string, name: string, stamp: AuditStamp) => Promise<void>;
  rules: (groupId: string) => Promise<ReadonlyArray<GroupRule>>;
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
  activities: ReadonlyArray<Activity>;
  createdOpportunities: ReadonlyArray<Opportunity>;
  listingChanges: ReadonlyArray<ListingChange>;
  versions: ReadonlyArray<VersionRecord>;
};

export type ImportFile = { content: Uint8Array<ArrayBuffer>; fileName: string };

export type ImportFileRepository = {
  find: (groupId: string, fileId: string, since: string) => Promise<ImportFile | null>;
  idsFor: (groupId: string, since: string) => Promise<ReadonlyArray<string>>;
  removeBefore: (cutoff: string, stamp: AuditStamp) => Promise<void>;
  save: (groupId: string, fileId: string, file: ImportFile, stamp: AuditStamp) => Promise<void>;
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
  pendingForEmail: (email: string) => Promise<ReadonlyArray<Invitation>>;
  pendingForGroup: (groupId: string) => Promise<ReadonlyArray<Invitation>>;
};

export type ListCheck = { httpStatus: number; isAvailable: boolean };

export type ListProbe = { check: (state: string) => Promise<ListCheck> };

export type ListSearchRepository = {
  forPerson: (groupId: string, personId: string) => Promise<ReadonlyArray<StoredListSearch>>;
  remove: (groupId: string, personId: string, searchId: string, stamp: AuditStamp) => Promise<void>;
  save: (
    groupId: string,
    personId: string,
    search: StoredListSearch,
    stamp: AuditStamp,
  ) => Promise<void>;
};

export type ListingChange = {
  id: string;
  isInLatestList: boolean;
  lot: Lot;
  updatedAt: string;
  updatedBy: string | null;
};

export type ListingPages = { text: (link: string) => Promise<string | null> };

export type LoggedActivity = Activity & ActivityNumber;

export type LotFieldRepository = {
  add: (opportunityId: string, record: StoredFieldRecord) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, ReadonlyArray<FieldVersion>>>;
  forOpportunities: (
    opportunityIds: ReadonlyArray<string>,
  ) => Promise<ReadonlyMap<string, ReadonlyArray<FieldVersion>>>;
  forOpportunity: (opportunityId: string) => Promise<ReadonlyArray<FieldVersion>>;
};

export type MovedCard = {
  activity: Activity;
  funnelColumn: FunnelColumn;
  id: string;
  isHeld: boolean;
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
  forGroup: (groupId: string) => Promise<ReadonlyArray<Opportunity>>;
  forSourceIdentifiers: (
    groupId: string,
    sourceIdentifiers: ReadonlyArray<string>,
  ) => Promise<ReadonlyArray<Opportunity>>;
  identified: (opportunityIds: ReadonlyArray<string>) => Promise<ReadonlyArray<Opportunity>>;
  latestVersions: (
    opportunityIds: ReadonlyArray<string>,
  ) => Promise<ReadonlyMap<string, LotVersion>>;
  moveCards: (cards: ReadonlyArray<MovedCard>, stamp: AuditStamp) => Promise<void>;
  pricedLots: (groupId: string) => Promise<ReadonlyArray<PricedLot>>;
  saveRecordReading: (
    opportunityId: string,
    reading: RecordReading,
    stamp: AuditStamp,
  ) => Promise<void>;
  settleCards: (cards: ReadonlyArray<SettledCard>) => Promise<void>;
  update: (opportunity: Opportunity, stamp: AuditStamp) => Promise<void>;
  versions: (opportunityId: string) => Promise<ReadonlyArray<LotVersion>>;
  versionsOfRecordedLots: (
    groupId: string,
  ) => Promise<ReadonlyMap<string, ReadonlyArray<LotVersion>>>;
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
  named: (personIds: ReadonlyArray<string>) => Promise<ReadonlyArray<Person>>;
  notificationStates: (personId: string) => Promise<ReadonlyMap<number, boolean>>;
  notificationsReadAt: (personId: string) => Promise<string | null>;
  save: (person: Person, stamp: AuditStamp) => Promise<void>;
};

export type PlaceLookup = {
  address: (postalCode: string) => Promise<PostalAddress | null>;
  cities: (state: string) => Promise<ReadonlyArray<string>>;
};

export type Ports = {
  accessAdministrators: ReadonlyArray<string>;
  accessEmails: AccessEmailRepository;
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
  add: (opportunityId: string, review: StoredReview, stamp: AuditStamp) => Promise<void>;
  forGroup: (groupId: string) => Promise<ReadonlyMap<string, ReadonlyArray<StoredReview>>>;
  forOpportunity: (opportunityId: string) => Promise<ReadonlyArray<StoredReview>>;
};

export type SaleTermsRepository = {
  checked: (opportunityId: string) => Promise<CheckedSaleTerms | null>;
  checkedForGroup: (groupId: string) => Promise<ReadonlyMap<string, CheckedSaleTerms>>;
  history: (opportunityId: string) => Promise<ReadonlyArray<SaleTermsVersion>>;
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

export type SettledCard = {
  activities: ReadonlyArray<Activity>;
  funnelColumn: FunnelColumn;
  id: string;
  updatedAt: string;
};

export type StoredComparable = { comparable: Comparable; id: string };

type StoredFieldRecord = {
  createdAt: string;
  createdBy: string;
  evidence: Evidence;
  field: LotField;
  value: LotFieldValue;
};

export type StoredListSearch = { id: string; search: ListSearch };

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
  history: (opportunityId: string, subject: DecisionSubject) => Promise<ReadonlyArray<StoredVote>>;
  historyForGroup: (
    groupId: string,
    subject: DecisionSubject,
  ) => Promise<ReadonlyMap<string, ReadonlyArray<StoredVote>>>;
  latest: (opportunityId: string, subject: DecisionSubject) => Promise<ReadonlyArray<StoredVote>>;
  latestForGroup: (
    groupId: string,
    subject: DecisionSubject,
  ) => Promise<ReadonlyMap<string, ReadonlyArray<StoredVote>>>;
};
