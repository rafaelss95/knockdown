import type {
  AssumptionsRequest,
  BidRequest,
  BidStatusRequest,
  BidsView,
  PipelineView,
  ChecklistRequest,
  CitiesView,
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
  ListSearchRequest,
  ListSearchesView,
  ListingReadingRequest,
  ListingReadingView,
  LotPageView,
  MemberRequest,
  MoveRequest,
  NewGroupRequest,
  NewLotRequest,
  PersonView,
  PostalAddressView,
  RecordReadingRequest,
  ReviewRequest,
  RuleRequest,
  SaleTermsRequest,
  ScenarioRequest,
  SearchRequest,
  SettingsView,
  SettleView,
  ShareModeRequest,
  SimulationView,
  VoteRequest,
} from '#source/contract/api.ts';

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
}

export const endpoints = {
  addCostLine: post<CostLineRequest, LotPageView>()('/api/opportunities/:opportunityId/cost-lines'),
  addMember: post<MemberRequest, SettingsView>()('/api/groups/:groupId/members'),
  adoptComparablePrice: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/comparables/sale-price',
  ),
  answerChecklist: post<ChecklistRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/checklist',
  ),
  bids: get<BidsView>()('/api/groups/:groupId/bids'),
  castVote: post<VoteRequest, LotPageView>()('/api/opportunities/:opportunityId/votes'),
  changeBidStatus: post<BidStatusRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/bids/:bidId/status',
  ),
  chooseShareMode: post<ShareModeRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/deal/share-mode',
  ),
  cities: get<CitiesView>()('/api/states/:state/cities'),
  costsCsv: get<FileAnswer>()('/api/opportunities/:opportunityId/costs.csv'),
  createGroup: post<NewGroupRequest, CreatedGroup>()('/api/groups'),
  createLot: post<NewLotRequest, CreatedLot>()('/api/groups/:groupId/opportunities'),
  dossier: get<DossierView>()('/api/opportunities/:opportunityId/dossier'),
  editBid: post<BidRequest, LotPageView>()('/api/opportunities/:opportunityId/bids/:bidId'),
  editCostLine: post<CostLineRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/cost-lines/:lineId',
  ),
  finishImport: post<ImportFinishRequest, ImportResultView>()('/api/groups/:groupId/import/finish'),
  groupLots: get<GroupLotsView>()('/api/groups/:groupId'),
  groups: get<GroupsView>()('/api/groups'),
  importFile: get<FileAnswer>()('/api/groups/:groupId/import-files/:fileId'),
  joinDeal: post<EmptyRequest, LotPageView>()('/api/opportunities/:opportunityId/deal/join'),
  keepImportFile: post<FileRequest, KeptImportFileView>()('/api/groups/:groupId/import-files'),
  listSearches: get<ListSearchesView>()('/api/groups/:groupId/searches'),
  lot: get<LotPageView>()('/api/opportunities/:opportunityId'),
  moveCard: post<MoveRequest, LotPageView>()('/api/opportunities/:opportunityId/move'),
  pipeline: get<PipelineView>()('/api/groups/:groupId/pipeline'),
  placeBid: post<BidRequest, LotPageView>()('/api/opportunities/:opportunityId/bids'),
  postalCode: get<PostalAddressView>()('/api/postal-codes/:postalCode'),
  readListing: post<ListingReadingRequest, ListingReadingView>()(
    '/api/groups/:groupId/listing-readings',
  ),
  recordComparable: post<ComparableRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/comparables',
  ),
  recordDebt: post<DebtRequest, LotPageView>()('/api/opportunities/:opportunityId/debts'),
  recordField: post<FieldRequest, LotPageView>()('/api/opportunities/:opportunityId/fields'),
  recordReview: post<ReviewRequest, LotPageView>()('/api/opportunities/:opportunityId/reviews'),
  removeComparable: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/comparables/:comparableId/remove',
  ),
  removeCostLine: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/cost-lines/:lineId/remove',
  ),
  removeDebt: post<EmptyRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/debts/:debtId/remove',
  ),
  removeListSearch: post<EmptyRequest, ListSearchesView>()(
    '/api/groups/:groupId/searches/:searchId/remove',
  ),
  renameMe: post<DisplayNameRequest, PersonView>()('/api/me/name'),
  resumeMoves: post<EmptyRequest, LotPageView>()('/api/opportunities/:opportunityId/move/resume'),
  saveAssumptions: post<AssumptionsRequest, SettingsView>()('/api/groups/:groupId/assumptions'),
  saveDealTerms: post<DealTermsRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/deal/terms',
  ),
  saveDocuments: post<DocumentsRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/documents',
  ),
  saveListSearch: post<ListSearchRequest, ListSearchesView>()('/api/groups/:groupId/searches'),
  saveRecordReading: post<RecordReadingRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/record-reading',
  ),
  saveRule: post<RuleRequest, SettingsView>()('/api/groups/:groupId/rules'),
  saveSaleTerms: post<SaleTermsRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/sale-terms',
  ),
  saveScenario: post<ScenarioRequest, LotPageView>()('/api/opportunities/:opportunityId/scenario'),
  saveSearch: post<SearchRequest, SettingsView>()('/api/groups/:groupId/search'),
  sendListPart: post<ImportPartRequest, ImportPartView>()('/api/groups/:groupId/import/parts'),
  settings: get<SettingsView>()('/api/groups/:groupId/settings'),
  settlePipeline: post<EmptyRequest, SettleView>()('/api/groups/:groupId/settle'),
  simulateBid: get<SimulationView>()('/api/opportunities/:opportunityId/simulation'),
  simulateGroup: post<GroupSimulationRequest, GroupSimulationView>()(
    '/api/opportunities/:opportunityId/group-simulation',
  ),
  undoBid: post<EmptyRequest, LotPageView>()('/api/opportunities/:opportunityId/bids/:bidId/undo'),
  undoMove: post<EmptyRequest, LotPageView>()('/api/opportunities/:opportunityId/move/undo'),
  updateDealMember: post<DealMemberRequest, LotPageView>()(
    '/api/opportunities/:opportunityId/deal/members/:personId',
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
  return (path) => ({ method: HttpMethod.GET, path });
}

function post<Body, Answer>(): <Path extends string>(path: Path) => Endpoint<Body, Answer, Path> {
  return (path) => ({ method: HttpMethod.POST, path });
}

export type Endpoint<Body, Answer, Path extends string> = {
  carried?: Carried<Answer, Body>;
  method: HttpMethod;
  path: Path;
};

export type EmptyRequest = Readonly<Record<string, never>>;

export type FileRequest = Uint8Array<ArrayBuffer>;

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
