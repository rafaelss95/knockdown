import type {
  ArchivedLotsView,
  AssumptionsRequest,
  BidRequest,
  BidStatusRequest,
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
  PipelineView,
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
  parseBidStatusRequest,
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
  acceptInvitation: post<EmptyRequest, JoinedGroupView>()(
    '/api/invitations/:invitationId/accept',
    parseEmptyRequest,
  ),
  addCostLine: post<CostLineRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/cost-lines',
    parseCostLineRequest,
  ),
  adoptComparablePrice: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/comparables/sale-price',
    parseEmptyRequest,
  ),
  answerChecklist: post<ChecklistRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/checklist',
    parseChecklistRequest,
  ),
  archiveLots: post<LotSelectionRequest, SelectionResultView>()(
    '/api/groups/:groupId/archive',
    parseLotSelectionRequest,
  ),
  archivedLots: get<ArchivedLotsView>()('/api/groups/:groupId/archived'),
  bids: get<BidsView>()('/api/groups/:groupId/bids'),
  cancelInvitation: post<EmptyRequest, SettingsView>()(
    '/api/groups/:groupId/invitations/:invitationId/cancel',
    parseEmptyRequest,
  ),
  castVote: post<VoteRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/votes',
    parseVoteRequest,
  ),
  changeBidStatus: post<BidStatusRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/bids/:bidId/status',
    parseBidStatusRequest,
  ),
  changeRole: post<RoleRequest, SettingsView>()(
    '/api/groups/:groupId/members/:personId/role',
    parseRoleRequest,
  ),
  chooseShareMode: post<ShareModeRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/deal/share-mode',
    parseShareModeRequest,
  ),
  cities: get<CitiesView>()('/api/states/:state/cities'),
  classifyLots: post<ClassifyRequest, SelectionResultView>()(
    '/api/groups/:groupId/classify',
    parseClassifyRequest,
  ),
  costsCsv: get<FileAnswer>()('/api/opportunities/:opportunityId/costs.csv'),
  createGroup: post<NewGroupRequest, CreatedGroup>()('/api/groups', parseNewGroupRequest),
  createLot: post<NewLotRequest, CreatedLot>()(
    '/api/groups/:groupId/opportunities',
    parseNewLotRequest,
  ),
  declineInvitation: post<EmptyRequest, InvitationsView>()(
    '/api/invitations/:invitationId/decline',
    parseEmptyRequest,
  ),
  dossier: get<DossierView>()('/api/opportunities/:opportunityId/dossier'),
  editBid: post<BidRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/bids/:bidId',
    parseBidRequest,
  ),
  editCostLine: post<CostLineRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/cost-lines/:lineId',
    parseCostLineRequest,
  ),
  editLot: post<NewLotRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/lot',
    parseNewLotRequest,
  ),
  finishImport: post<ImportFinishRequest, ImportResultView>()(
    '/api/groups/:groupId/import/finish',
    null,
  ),
  groupLots: get<GroupLotsView>()('/api/groups/:groupId'),
  groups: get<GroupsView>()('/api/groups'),
  importFile: get<FileAnswer>()('/api/groups/:groupId/import-files/:fileId'),
  inviteMember: post<MemberRequest, SettingsView>()(
    '/api/groups/:groupId/invitations',
    parseMemberRequest,
  ),
  joinDeal: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/deal/join',
    parseEmptyRequest,
  ),
  keepImportFile: post<FileRequest, KeptImportFileView>()(
    '/api/groups/:groupId/import-files',
    parseFileRequest,
  ),
  listSearches: get<ListSearchesView>()('/api/groups/:groupId/searches'),
  lot: get<LotPageView>()('/api/opportunities/:opportunityId'),
  lotPhoto: get<FileAnswer>()('/api/opportunities/:opportunityId/photos/:index'),
  moveCard: post<MoveRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/move',
    parseMoveRequest,
  ),
  myInvitations: get<InvitationsView>()('/api/invitations'),
  neighborhoods: get<NeighborhoodsView>()('/api/groups/:groupId/neighborhoods/:state/:city'),
  notifications: get<NotificationsView>()('/api/notifications'),
  pipeline: get<PipelineView>()('/api/groups/:groupId/pipeline'),
  placeBid: post<BidRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/bids',
    parseBidRequest,
  ),
  postalCode: get<PostalAddressView>()('/api/postal-codes/:postalCode'),
  readListing: post<ListingReadingRequest, ListingReadingView>()(
    '/api/groups/:groupId/listing-readings',
    parseListingReadingRequest,
  ),
  readNotification: post<EmptyRequest, NotificationsView>()(
    '/api/notifications/:activityNumber/read',
    parseEmptyRequest,
  ),
  readNotifications: post<EmptyRequest, NotificationsView>()(
    '/api/notifications/read',
    parseEmptyRequest,
  ),
  recordComparable: post<ComparableRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/comparables',
    parseComparableRequest,
  ),
  recordDebt: post<DebtRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/debts',
    parseDebtRequest,
  ),
  recordField: post<FieldRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/fields',
    parseFieldRequest,
  ),
  recordReview: post<ReviewRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/reviews',
    parseReviewRequest,
  ),
  removeComparable: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/comparables/:comparableId/remove',
    parseEmptyRequest,
  ),
  removeCostLine: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/cost-lines/:lineId/remove',
    parseEmptyRequest,
  ),
  removeDebt: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/debts/:debtId/remove',
    parseEmptyRequest,
  ),
  removeListSearch: post<EmptyRequest, ListSearchesView>()(
    '/api/groups/:groupId/searches/:searchId/remove',
    parseEmptyRequest,
  ),
  removeMember: post<EmptyRequest, SettingsView>()(
    '/api/groups/:groupId/members/:personId/remove',
    parseEmptyRequest,
  ),
  renameGroup: post<NewGroupRequest, SettingsView>()(
    '/api/groups/:groupId/name',
    parseNewGroupRequest,
  ),
  renameMe: post<DisplayNameRequest, PersonView>()('/api/me/name', parseDisplayNameRequest),
  resendInvitation: post<EmptyRequest, SettingsView>()(
    '/api/groups/:groupId/invitations/:invitationId/resend',
    parseEmptyRequest,
  ),
  restoreLot: post<EmptyRequest, ArchivedLotsView>()(
    '/api/opportunities/:opportunityId/restore',
    parseEmptyRequest,
  ),
  resumeMoves: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/move/resume',
    parseEmptyRequest,
  ),
  saveAssumptions: post<AssumptionsRequest, SettingsView>()(
    '/api/groups/:groupId/assumptions',
    parseAssumptionsRequest,
  ),
  saveDealTerms: post<DealTermsRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/deal/terms',
    parseDealTermsRequest,
  ),
  saveDocuments: post<DocumentsRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/documents',
    parseDocumentsRequest,
  ),
  saveListSearch: post<ListSearchRequest, ListSearchesView>()(
    '/api/groups/:groupId/searches',
    parseListSearchRequest,
  ),
  saveRecordReading: post<RecordReadingRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/record-reading',
    parseRecordReadingRequest,
  ),
  saveRule: post<RuleRequest, SettingsView>()('/api/groups/:groupId/rules', parseRuleRequest),
  saveSaleTerms: post<SaleTermsRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/sale-terms',
    parseSaleTermsRequest,
  ),
  saveScenario: post<ScenarioRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/scenario',
    parseScenarioRequest,
  ),
  saveSearch: post<SearchRequest, SettingsView>()(
    '/api/groups/:groupId/search',
    parseSearchRequest,
  ),
  sendListPart: post<ImportPartRequest, ImportPartView>()(
    '/api/groups/:groupId/import/parts',
    null,
  ),
  settings: get<SettingsView>()('/api/groups/:groupId/settings'),
  settlePipeline: post<EmptyRequest, SettleView>()(
    '/api/groups/:groupId/settle',
    parseEmptyRequest,
  ),
  simulateBid: get<SimulationView>()('/api/opportunities/:opportunityId/simulation'),
  simulateGroup: post<GroupSimulationRequest, GroupSimulationView>()(
    '/api/opportunities/:opportunityId/group-simulation',
    parseGroupSimulationRequest,
  ),
  undoBid: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/bids/:bidId/undo',
    parseEmptyRequest,
  ),
  undoMove: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/move/undo',
    parseEmptyRequest,
  ),
  unreadNotification: post<EmptyRequest, NotificationsView>()(
    '/api/notifications/:activityNumber/unread',
    parseEmptyRequest,
  ),
  updateDealMember: post<DealMemberRequest, LotPageView>()(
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

function get<Answer>(): <Path extends string>(path: Path) => Endpoint<null, Answer, Path> {
  return (path) => ({ method: HttpMethod.GET, parse: null, path });
}

function post<Body, Answer>(): <Path extends string>(
  path: Path,
  parse: RequestParser<Body> | null,
) => Endpoint<Body, Answer, Path> {
  return (path, parse) => ({ method: HttpMethod.POST, parse, path });
}

export type Endpoint<Body, Answer, Path extends string> = {
  carried?: Carried<Answer, Body>;
  method: HttpMethod;
  parse: RequestParser<Body> | null;
  path: Path;
};

type RequestParser<Body> = (value: unknown) => Body;

export type FileAnswer = Blob;

export type PathParameters<Path extends string> =
  Path extends `${string}:${infer Name}/${infer Rest}`
    ? Readonly<Record<Name, string>> & PathParameters<`/${Rest}`>
    : Path extends `${string}:${infer Name}`
      ? Readonly<Record<Name, string>>
      : EmptyParameters;

type EmptyParameters = Readonly<Record<never, never>>;

type Carried<Answer, Body> = {
  answer: Answer;
  body: Body;
};
