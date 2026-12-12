import type { GenericSchema } from 'valibot';
import type { AnswerSchemas } from '#source/contract/answer-schemas';
import type {
  AssumptionsRequest,
  BidRequest,
  BidProgressStatusRequest,
  BidsView,
  ChecklistRequest,
  CitiesView,
  ClassifyRequest,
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
import type { EmptyRequest, FileRequest } from '#source/contract/requests';
import {
  parseAssumptionsRequest,
  parseBidRequest,
  parseBidProgressStatusRequest,
  parseChecklistRequest,
  parseClassifyRequest,
  parseComparableRequest,
  parseCostLineRequest,
  parseDealMemberRequest,
  parseDealTermsRequest,
  parseDebtRequest,
  parseDisplayNameRequest,
  parseDocumentsRequest,
  parseEmptyRequest,
  parseFieldRequest,
  parseFileRequest,
  parseGroupSimulationRequest,
  parseListingReadingRequest,
  parseListSearchRequest,
  parseLotSelectionRequest,
  parseMemberRequest,
  parseMoveRequest,
  parseNewGroupRequest,
  parseNewLotRequest,
  parseRecordReadingRequest,
  parseReviewRequest,
  parseRoleRequest,
  parseRuleRequest,
  parseSaleTermsRequest,
  parseScenarioRequest,
  parseSearchRequest,
  parseShareModeRequest,
  parseVoteRequest,
} from '#source/contract/requests';

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
}

export const LIVE_NOTIFICATIONS_PATH = '/api/notifications/live';
export const endpoints = {
  acceptInvitation: post<EmptyRequest, JoinedGroupView>(
    (schemas) => schemas.acceptedInvitationSchema,
  )('/api/invitations/:invitationId/accept', parseEmptyRequest),
  addCostLine: post<CostLineRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/cost-lines',
    parseCostLineRequest,
  ),
  adoptComparablePrice: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/comparables/sale-price',
    parseEmptyRequest,
  ),
  answerChecklist: post<ChecklistRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/checklist',
    parseChecklistRequest,
  ),
  archiveLots: post<LotSelectionRequest, SelectionResultView>(
    (schemas) => schemas.selectionResultSchema,
  )('/api/groups/:groupId/archive', parseLotSelectionRequest),
  bids: get<BidsView>((schemas) => schemas.bidsViewSchema)('/api/groups/:groupId/bids'),
  cancelInvitation: post<EmptyRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/invitations/:invitationId/cancel',
    parseEmptyRequest,
  ),
  castVote: post<VoteRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/votes',
    parseVoteRequest,
  ),
  changeBidProgressStatus: post<BidProgressStatusRequest, LotPageView>(
    (schemas) => schemas.lotViewSchema,
  )('/api/opportunities/:opportunityId/bids/:bidId/progress-status', parseBidProgressStatusRequest),
  changeRole: post<RoleRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/members/:personId/role',
    parseRoleRequest,
  ),
  chooseShareMode: post<ShareModeRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/share-mode',
    parseShareModeRequest,
  ),
  cities: get<CitiesView>((schemas) => schemas.citiesViewSchema)('/api/states/:state/cities'),
  classifyLots: post<ClassifyRequest, SelectionResultView>(
    (schemas) => schemas.selectionResultSchema,
  )('/api/groups/:groupId/classify', parseClassifyRequest),
  costsCsv: get<FileAnswer>(null)('/api/opportunities/:opportunityId/costs.csv'),
  createGroup: post<NewGroupRequest, CreatedGroup>((schemas) => schemas.createdGroupSchema)(
    '/api/groups',
    parseNewGroupRequest,
  ),
  createLot: post<NewLotRequest, CreatedLot>((schemas) => schemas.createdLotSchema)(
    '/api/groups/:groupId/opportunities',
    parseNewLotRequest,
  ),
  declineInvitation: post<EmptyRequest, InvitationsView>(
    (schemas) => schemas.invitationsViewSchema,
  )('/api/invitations/:invitationId/decline', parseEmptyRequest),
  dossier: get<DossierView>((schemas) => schemas.dossierViewSchema)(
    '/api/opportunities/:opportunityId/dossier',
  ),
  editBid: post<BidRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/bids/:bidId',
    parseBidRequest,
  ),
  editCostLine: post<CostLineRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/cost-lines/:lineId',
    parseCostLineRequest,
  ),
  editLot: post<NewLotRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/lot',
    parseNewLotRequest,
  ),
  finishImport: post<ImportFinishRequest, ImportResultView>(
    (schemas) => schemas.importResultViewSchema,
  )('/api/groups/:groupId/import/finish', null),
  funnel: get<FunnelView>((schemas) => schemas.funnelViewSchema)('/api/groups/:groupId/funnel'),
  groupLots: get<GroupLotsView>((schemas) => schemas.groupLotsViewSchema)('/api/groups/:groupId'),
  groups: get<GroupsView>((schemas) => schemas.groupsViewSchema)('/api/groups'),
  importFile: get<FileAnswer>(null)('/api/groups/:groupId/import-files/:fileId'),
  inviteMember: post<MemberRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/invitations',
    parseMemberRequest,
  ),
  joinDeal: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/join',
    parseEmptyRequest,
  ),
  keepImportFile: post<FileRequest, KeptImportFileView>(
    (schemas) => schemas.keptImportFileViewSchema,
  )('/api/groups/:groupId/import-files', parseFileRequest),
  listSearches: get<ListSearchesView>((schemas) => schemas.listSearchesViewSchema)(
    '/api/groups/:groupId/searches',
  ),
  lot: get<LotPageView>((schemas) => schemas.lotViewSchema)('/api/opportunities/:opportunityId'),
  moveCard: post<MoveRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/move',
    parseMoveRequest,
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
    parseBidRequest,
  ),
  postalCode: get<PostalAddressView>((schemas) => schemas.postalAddressViewSchema)(
    '/api/postal-codes/:postalCode',
  ),
  readListing: post<ListingReadingRequest, ListingReadingView>(
    (schemas) => schemas.listingReadingSchema,
  )('/api/groups/:groupId/listing-readings', parseListingReadingRequest),
  readNotification: post<EmptyRequest, NotificationsView>(
    (schemas) => schemas.notificationListSchema,
  )('/api/notifications/:activityNumber/read', parseEmptyRequest),
  readNotifications: post<EmptyRequest, NotificationsView>(
    (schemas) => schemas.notificationListSchema,
  )('/api/notifications/read', parseEmptyRequest),
  recordComparable: post<ComparableRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/comparables',
    parseComparableRequest,
  ),
  recordDebt: post<DebtRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/debts',
    parseDebtRequest,
  ),
  recordField: post<FieldRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/fields',
    parseFieldRequest,
  ),
  recordReview: post<ReviewRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/reviews',
    parseReviewRequest,
  ),
  removeComparable: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/comparables/:comparableId/remove',
    parseEmptyRequest,
  ),
  removeCostLine: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/cost-lines/:lineId/remove',
    parseEmptyRequest,
  ),
  removeDebt: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/debts/:debtId/remove',
    parseEmptyRequest,
  ),
  removeListSearch: post<EmptyRequest, ListSearchesView>(
    (schemas) => schemas.listSearchesViewSchema,
  )('/api/groups/:groupId/searches/:searchId/remove', parseEmptyRequest),
  removeMember: post<EmptyRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/members/:personId/remove',
    parseEmptyRequest,
  ),
  renameGroup: post<NewGroupRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/name',
    parseNewGroupRequest,
  ),
  renameMe: post<DisplayNameRequest, PersonView>((schemas) => schemas.personViewSchema)(
    '/api/me/name',
    parseDisplayNameRequest,
  ),
  resendInvitation: post<EmptyRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/invitations/:invitationId/resend',
    parseEmptyRequest,
  ),
  restoreLots: post<LotSelectionRequest, SelectionResultView>(
    (schemas) => schemas.selectionResultSchema,
  )('/api/groups/:groupId/restore', parseLotSelectionRequest),
  resumeMoves: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/move/resume',
    parseEmptyRequest,
  ),
  saveAssumptions: post<AssumptionsRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/assumptions',
    parseAssumptionsRequest,
  ),
  saveDealTerms: post<DealTermsRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/terms',
    parseDealTermsRequest,
  ),
  saveDocuments: post<DocumentsRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/documents',
    parseDocumentsRequest,
  ),
  saveListSearch: post<ListSearchRequest, ListSearchesView>(
    (schemas) => schemas.listSearchesViewSchema,
  )('/api/groups/:groupId/searches', parseListSearchRequest),
  saveRecordReading: post<RecordReadingRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/record-reading',
    parseRecordReadingRequest,
  ),
  saveRule: post<RuleRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/rules',
    parseRuleRequest,
  ),
  saveSaleTerms: post<SaleTermsRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/sale-terms',
    parseSaleTermsRequest,
  ),
  saveScenario: post<ScenarioRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/scenario',
    parseScenarioRequest,
  ),
  saveSearch: post<SearchRequest, SettingsView>((schemas) => schemas.settingsViewSchema)(
    '/api/groups/:groupId/search',
    parseSearchRequest,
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
    parseEmptyRequest,
  ),
  simulateBid: get<SimulationView>((schemas) => schemas.simulationViewSchema)(
    '/api/opportunities/:opportunityId/simulation',
  ),
  simulateGroup: post<GroupSimulationRequest, GroupSimulationView>(
    (schemas) => schemas.simulatedGroupSchema,
  )('/api/opportunities/:opportunityId/group-simulation', parseGroupSimulationRequest),
  undoBid: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/bids/:bidId/undo',
    parseEmptyRequest,
  ),
  undoMove: post<EmptyRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/move/undo',
    parseEmptyRequest,
  ),
  unreadNotification: post<EmptyRequest, NotificationsView>(
    (schemas) => schemas.notificationListSchema,
  )('/api/notifications/:activityNumber/unread', parseEmptyRequest),
  updateDealMember: post<DealMemberRequest, LotPageView>((schemas) => schemas.lotViewSchema)(
    '/api/opportunities/:opportunityId/deal/members/:personId',
    parseDealMemberRequest,
  ),
} as const;

export function pathOf<Path extends string>(
  endpoint: Endpoint<unknown, unknown, Path>,
  parameters: PathParameters<Path>,
): string {
  const values: Readonly<Record<string, string>> = parameters;
  return endpoint.path.replaceAll(/:(\w+)/gu, (_match, name: string) =>
    encodeURIComponent(values[name] ?? ''),
  );
}

export function allEndpoints(): readonly Endpoint<unknown, unknown, string>[] {
  return Object.values(endpoints);
}

function get<Answer>(
  answer: AnswerPick<Answer> | null,
): <Path extends string>(path: Path) => Endpoint<null, Answer, Path> {
  return (path) => ({ answer, method: HttpMethod.GET, parse: null, path });
}

function post<Body, Answer>(
  answer: AnswerPick<Answer>,
): <Path extends string>(
  path: Path,
  parse: RequestParser<Body> | null,
) => Endpoint<Body, Answer, Path> {
  return (path, parse) => ({ answer, method: HttpMethod.POST, parse, path });
}

export type AnswerPick<Answer> = (schemas: AnswerSchemas) => AnswerSchema<Answer>;

export type AnswerSchema<Answer> = GenericSchema<unknown, Answer>;

export type Endpoint<Body, Answer, Path extends string> = {
  answer: AnswerPick<Answer> | null;
  carried?: Carried<Answer, Body>;
  method: HttpMethod;
  parse: RequestParser<Body> | null;
  path: Path;
};

type RequestParser<Body> = (value: unknown) => Body;

export type FileAnswer = Blob;

export type PathParameters<Path extends string> = Readonly<Record<PathParameterName<Path>, string>>;

type PathParameterName<Path extends string> = Path extends `${string}:${infer Name}/${infer Rest}`
  ? Name | PathParameterName<`/${Rest}`>
  : Path extends `${string}:${infer Name}`
    ? Name
    : never;

type Carried<Answer, Body> = { answer: Answer; body: Body };
