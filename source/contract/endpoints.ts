import type { GenericSchema } from 'valibot';
import type { AnswerSchemas } from '#source/contract/answer-schemas';
import type {
  AccessEmailsView,
  AccountDeletionRequest,
  AccountDeletionView,
  AssumptionsRequest,
  BidRequest,
  BidProgressStatusRequest,
  BidsView,
  ChecklistRequest,
  CitiesView,
  LotMoveRequest,
  ComparableRequest,
  CostLineRequest,
  CreatedGroup,
  CreatedLot,
  DealMemberRequest,
  DealTermsRequest,
  DebtRequest,
  DisplayNameRequest,
  DocumentsRequest,
  DossierView,
  FieldRequest,
  GroupLotsView,
  GroupSimulationRequest,
  GroupSimulationView,
  GroupsView,
  ImportFinishRequest,
  ImportHistoryView,
  ImportPartRequest,
  ImportPartView,
  ImportResultView,
  KeptImportFileView,
  ListingReadingRequest,
  ListingReadingView,
  ListSearchesView,
  ListSearchRequest,
  LotPageView,
  LotSelectionRequest,
  MemberRequest,
  MoveRequest,
  NeighborhoodsView,
  NewGroupRequest,
  NewLotRequest,
  NotificationsView,
  PersonView,
  FunnelView,
  PostalAddressView,
  RecordReadingRequest,
  ReviewRequest,
  RuleRequest,
  SaleTermsRequest,
  ScenarioRequest,
  SearchRequest,
  SelectionResultView,
  SettingsView,
  SettleView,
  ShareModeRequest,
  SimulationView,
  VoteRequest,
  RoleRequest,
  InvitationsView,
  JoinedGroupView,
} from '#source/contract/api';
import type { requestParsers } from '#source/contract/request-parsers';
import type { EmptyRequest, FileRequest } from '#source/contract/requests';

const PATH_PARAMETER_PATTERN = /:(\w+)/gu;

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
}

export const LIVE_NOTIFICATIONS_PATH = '/api/notifications/live';
export const endpoints = {
  acceptInvitation: post<EmptyRequest, JoinedGroupView>(
    (schemas) => schemas.acceptedInvitationSchema,
  )('/api/invitations/:invitationId/accept', (parsers) => parsers.parseEmptyRequest),
  accessEmails: get<AccessEmailsView>((schemas) => schemas.accessEmailListSchema)(
    '/api/access-emails',
  ),
  accountDeletion: get<AccountDeletionView>((schemas) => schemas.accountDeletionViewSchema)(
    '/api/me/deletion',
  ),
  addCostLine: post<CostLineRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/cost-lines',
    (parsers) => parsers.parseCostLineRequest,
  ),
  adoptComparablePrice: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/comparables/sale-price',
    (parsers) => parsers.parseEmptyRequest,
  ),
  allowEmail: post<MemberRequest, AccessEmailsView>((schemas) => schemas.accessEmailListSchema)(
    '/api/access-emails',
    (parsers) => parsers.parseMemberRequest,
  ),
  answerChecklist: post<ChecklistRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/checklist',
    (parsers) => parsers.parseChecklistRequest,
  ),
  archiveLots: post<LotSelectionRequest, SelectionResultView>(
    (schemas) => schemas.selectionResultSchema,
  )('/api/groups/:groupId/archive', (parsers) => parsers.parseLotSelectionRequest),
  bids: get<BidsView>((schemas) => schemas.bidsViewSchema)('/api/groups/:groupId/bids'),
  blockEmail: post<MemberRequest, AccessEmailsView>((schemas) => schemas.accessEmailListSchema)(
    '/api/access-emails/remove',
    (parsers) => parsers.parseMemberRequest,
  ),
  cancelInvitation: post<EmptyRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/invitations/:invitationId/cancel',
    (parsers) => parsers.parseEmptyRequest,
  ),
  castVote: post<VoteRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/votes',
    (parsers) => parsers.parseVoteRequest,
  ),
  changeBidProgressStatus: post<BidProgressStatusRequest, LotPageView>(
    (schemas) => schemas.lotViewSchema,
  )(
    '/api/opportunities/:opportunityId/bids/:bidId/progress-status',
    (parsers) => parsers.parseBidProgressStatusRequest,
  ),
  changeRole: post<RoleRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/members/:personId/role',
    (parsers) => parsers.parseRoleRequest,
  ),
  chooseShareMode: post<ShareModeRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/share-mode',
    (parsers) => parsers.parseShareModeRequest,
  ),
  cities: get<CitiesView>((schemas) => schemas.citiesViewSchema)('/api/states/:state/cities'),
  costsCsv: get<FileAnswer>(null)('/api/opportunities/:opportunityId/costs.csv'),
  createGroup: post<NewGroupRequest, CreatedGroup>((schemas) => schemas.createdGroupSchema)(
    '/api/groups',
    (parsers) => parsers.parseNewGroupRequest,
  ),
  createLot: post<NewLotRequest, CreatedLot>((schemas) => schemas.createdLotSchema)(
    '/api/groups/:groupId/opportunities',
    (parsers) => parsers.parseNewLotRequest,
  ),
  declineInvitation: post<EmptyRequest, InvitationsView>(
    (schemas) => schemas.invitationsViewSchema,
  )('/api/invitations/:invitationId/decline', (parsers) => parsers.parseEmptyRequest),
  deleteAccount: post<AccountDeletionRequest, AccountDeletionView>(
    (schemas) => schemas.accountDeletionViewSchema,
  )('/api/me/delete', (parsers) => parsers.parseAccountDeletionRequest),
  dossier: get<DossierView>((schemas) => schemas.dossierViewSchema)(
    '/api/opportunities/:opportunityId/dossier',
  ),
  editBid: post<BidRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/bids/:bidId',
    (parsers) => parsers.parseBidRequest,
  ),
  editCostLine: post<CostLineRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/cost-lines/:lineId',
    (parsers) => parsers.parseCostLineRequest,
  ),
  editLot: post<NewLotRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/lot',
    (parsers) => parsers.parseNewLotRequest,
  ),
  finishImport: post<ImportFinishRequest, ImportResultView>(
    (schemas) => schemas.importResultViewSchema,
  )('/api/groups/:groupId/import/finish', null),
  funnel: get<FunnelView>((schemas) => schemas.funnelViewSchema)('/api/groups/:groupId/funnel'),
  groupLots: get<GroupLotsView>((schemas) => schemas.groupLotsViewSchema)('/api/groups/:groupId'),
  groups: get<GroupsView>((schemas) => schemas.groupsViewSchema)('/api/groups'),
  importFile: get<FileAnswer>(null)('/api/groups/:groupId/import-files/:fileId'),
  importHistory: get<ImportHistoryView>((schemas) => schemas.importHistorySchema)(
    '/api/groups/:groupId/import',
  ),
  inviteMember: post<MemberRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/invitations',
    (parsers) => parsers.parseMemberRequest,
  ),
  joinDeal: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/join',
    (parsers) => parsers.parseEmptyRequest,
  ),
  keepImportFile: post<FileRequest, KeptImportFileView>(
    (schemas) => schemas.keptImportFileViewSchema,
  )('/api/groups/:groupId/import-files', (parsers) => parsers.parseFileRequest),
  listSearches: get<ListSearchesView>((schemas) => schemas.listSearchesViewSchema)(
    '/api/groups/:groupId/searches',
  ),
  lot: get<LotPageView>((schemas) => schemas.lotViewSchema)('/api/opportunities/:opportunityId'),
  moveCard: post<MoveRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/move',
    (parsers) => parsers.parseMoveRequest,
  ),
  moveLots: post<LotMoveRequest, SelectionResultView>((schemas) => schemas.selectionResultSchema)(
    '/api/groups/:groupId/move',
    (parsers) => parsers.parseLotMoveRequest,
  ),
  myInvitations: get<InvitationsView>((schemas) => schemas.invitationsViewSchema)(
    '/api/invitations',
  ),
  neighborhoods: get<NeighborhoodsView>((schemas) => schemas.neighborhoodsViewSchema)(
    '/api/groups/:groupId/neighborhoods/:state/:city',
  ),
  notifications: get<NotificationsView>((schemas) => schemas.notificationListSchema)(
    '/api/notifications',
  ),
  placeBid: post<BidRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/bids',
    (parsers) => parsers.parseBidRequest,
  ),
  postalCode: get<PostalAddressView>((schemas) => schemas.postalAddressViewSchema)(
    '/api/postal-codes/:postalCode',
  ),
  readListing: post<ListingReadingRequest, ListingReadingView>(
    (schemas) => schemas.listingReadingSchema,
  )('/api/groups/:groupId/listing-readings', (parsers) => parsers.parseListingReadingRequest),
  readNotification: post<EmptyRequest, NotificationsView>(
    (schemas) => schemas.notificationListSchema,
  )('/api/notifications/:activityNumber/read', (parsers) => parsers.parseEmptyRequest),
  readNotifications: post<EmptyRequest, NotificationsView>(
    (schemas) => schemas.notificationListSchema,
  )('/api/notifications/read', (parsers) => parsers.parseEmptyRequest),
  recordComparable: post<ComparableRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/comparables',
    (parsers) => parsers.parseComparableRequest,
  ),
  recordDebt: post<DebtRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/debts',
    (parsers) => parsers.parseDebtRequest,
  ),
  recordField: post<FieldRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/fields',
    (parsers) => parsers.parseFieldRequest,
  ),
  recordReview: post<ReviewRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/reviews',
    (parsers) => parsers.parseReviewRequest,
  ),
  removeComparable: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/comparables/:comparableId/remove',
    (parsers) => parsers.parseEmptyRequest,
  ),
  removeCostLine: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/cost-lines/:lineId/remove',
    (parsers) => parsers.parseEmptyRequest,
  ),
  removeDebt: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/debts/:debtId/remove',
    (parsers) => parsers.parseEmptyRequest,
  ),
  removeListSearch: post<EmptyRequest, ListSearchesView>(
    (schemas) => schemas.listSearchesViewSchema,
  )('/api/groups/:groupId/searches/:searchId/remove', (parsers) => parsers.parseEmptyRequest),
  removeMember: post<EmptyRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/members/:personId/remove',
    (parsers) => parsers.parseEmptyRequest,
  ),
  renameGroup: post<NewGroupRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/name',
    (parsers) => parsers.parseNewGroupRequest,
  ),
  renameMe: post<DisplayNameRequest, PersonView>((schemas) => schemas.personViewSchema)(
    '/api/me/name',
    (parsers) => parsers.parseDisplayNameRequest,
  ),
  resendInvitation: post<EmptyRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/invitations/:invitationId/resend',
    (parsers) => parsers.parseEmptyRequest,
  ),
  restoreLots: post<LotSelectionRequest, SelectionResultView>(
    (schemas) => schemas.selectionResultSchema,
  )('/api/groups/:groupId/restore', (parsers) => parsers.parseLotSelectionRequest),
  resumeMoves: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/move/resume',
    (parsers) => parsers.parseEmptyRequest,
  ),
  saveAssumptions: post<AssumptionsRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/assumptions',
    (parsers) => parsers.parseAssumptionsRequest,
  ),
  saveDealTerms: post<DealTermsRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/terms',
    (parsers) => parsers.parseDealTermsRequest,
  ),
  saveDocuments: post<DocumentsRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/documents',
    (parsers) => parsers.parseDocumentsRequest,
  ),
  saveListSearch: post<ListSearchRequest, ListSearchesView>(
    (schemas) => schemas.listSearchesViewSchema,
  )('/api/groups/:groupId/searches', (parsers) => parsers.parseListSearchRequest),
  saveRecordReading: post<RecordReadingRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/record-reading',
    (parsers) => parsers.parseRecordReadingRequest,
  ),
  saveRule: post<RuleRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/rules',
    (parsers) => parsers.parseRuleRequest,
  ),
  saveSaleTerms: post<SaleTermsRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/sale-terms',
    (parsers) => parsers.parseSaleTermsRequest,
  ),
  saveScenario: post<ScenarioRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/scenario',
    (parsers) => parsers.parseScenarioRequest,
  ),
  saveSearch: post<SearchRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/search',
    (parsers) => parsers.parseSearchRequest,
  ),
  sendListPart: post<ImportPartRequest, ImportPartView>((schemas) => schemas.importPartViewSchema)(
    '/api/groups/:groupId/import/parts',
    null,
  ),
  settings: get<SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/settings',
  ),
  settleFunnel: post<EmptyRequest, SettleView>((schemas) => schemas.settleViewSchema)(
    '/api/groups/:groupId/settle',
    (parsers) => parsers.parseEmptyRequest,
  ),
  simulateBid: get<SimulationView>((schemas) => schemas.simulationViewSchema)(
    '/api/opportunities/:opportunityId/simulation',
  ),
  simulateGroup: post<GroupSimulationRequest, GroupSimulationView>(
    (schemas) => schemas.simulatedGroupSchema,
  )(
    '/api/opportunities/:opportunityId/group-simulation',
    (parsers) => parsers.parseGroupSimulationRequest,
  ),
  undoBid: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/bids/:bidId/undo',
    (parsers) => parsers.parseEmptyRequest,
  ),
  undoMove: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/move/undo',
    (parsers) => parsers.parseEmptyRequest,
  ),
  unreadNotification: post<EmptyRequest, NotificationsView>(
    (schemas) => schemas.notificationListSchema,
  )('/api/notifications/:activityNumber/unread', (parsers) => parsers.parseEmptyRequest),
  updateDealMember: post<DealMemberRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/members/:personId',
    (parsers) => parsers.parseDealMemberRequest,
  ),
} as const;

export function pathOf<T extends string>(
  endpoint: Endpoint<unknown, unknown, T>,
  parameters: PathParameters<T>,
): string {
  const values: Readonly<Record<string, string>> = parameters;
  return endpoint.path.replaceAll(PATH_PARAMETER_PATTERN, (_match, name: string) =>
    encodeURIComponent(values[name] ?? ''),
  );
}

function get<T>(answer: AnswerPick<T> | null): PathStep<null, T> {
  return (path) => ({ answer, method: HttpMethod.GET, path, request: null });
}

function post<Body, Answer>(
  answer: AnswerPick<Answer>,
): <T extends string>(path: T, request: RequestPick<Body> | null) => Endpoint<Body, Answer, T> {
  return (path, request) => ({ answer, method: HttpMethod.POST, path, request });
}

export type AnswerPick<T> = (schemas: AnswerSchemas) => AnswerSchema<T>;

export type AnswerSchema<T> = GenericSchema<unknown, T>;

export type Endpoint<Body, Answer, Path extends string> = {
  answer: AnswerPick<Answer> | null;
  method: HttpMethod;
  path: Path;
  request: RequestPick<Body> | null;
};

export type FileAnswer = Blob;

type PathParameterName<T extends string> = T extends `${string}:${infer Name}/${infer Rest}`
  ? Name | PathParameterName<`/${Rest}`>
  : T extends `${string}:${infer Name}`
    ? Name
    : never;

export type PathParameters<T extends string> = Readonly<Record<PathParameterName<T>, string>>;

type PathStep<Body, Answer> = <T extends string>(path: T) => Endpoint<Body, Answer, T>;

type RequestParser<T> = (value: unknown) => T;

export type RequestPick<T> = (parsers: typeof requestParsers) => RequestParser<T>;
