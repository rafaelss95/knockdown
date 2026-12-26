import type {
  BidRequest,
  BidProgressStatusRequest,
  ChecklistRequest,
  ComparableRequest,
  CostLineRequest,
  DealMemberRequest,
  DealTermsRequest,
  DebtRequest,
  DocumentsRequest,
  DossierView,
  FieldRequest,
  GroupSimulationRequest,
  GroupSimulationView,
  LotPageView,
  MoveRequest,
  ReviewRequest,
  RecordReadingRequest,
  SaleTermsRequest,
  ScenarioRequest,
  ShareModeRequest,
  SimulationView,
  VoteRequest,
  NewLotRequest,
} from '#source/contract/api';
import { callApi, linkOf, startRead } from '#source/client/api/transport';
import { endpoints } from '#source/contract/endpoints';

export function castVote(opportunityId: string, request: VoteRequest): Promise<LotPageView> {
  return callApi(endpoints.castVote, { body: request, parameters: { opportunityId } });
}

export function undoMove(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.undoMove, { body: {}, parameters: { opportunityId } });
}

export function editLot(opportunityId: string, request: NewLotRequest): Promise<LotPageView> {
  return callApi(endpoints.editLot, { body: request, parameters: { opportunityId } });
}

export function startLot(opportunityId: string): void {
  startRead(endpoints.lot, { body: null, parameters: { opportunityId } });
}

export function loadLot(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.lot, { body: null, parameters: { opportunityId } });
}

export function simulateBid(opportunityId: string, bidInCents: number): Promise<SimulationView> {
  return callApi(endpoints.simulateBid, {
    body: null,
    parameters: { opportunityId },
    query: new URLSearchParams({ bid: String(bidInCents) }),
  });
}

export function saveScenario(
  opportunityId: string,
  request: ScenarioRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveScenario, { body: request, parameters: { opportunityId } });
}

export function saveCostLine(
  opportunityId: string,
  lineId: string | null,
  request: CostLineRequest,
): Promise<LotPageView> {
  return lineId == null
    ? callApi(endpoints.addCostLine, { body: request, parameters: { opportunityId } })
    : callApi(endpoints.editCostLine, { body: request, parameters: { lineId, opportunityId } });
}

export function removeCostLine(opportunityId: string, lineId: string): Promise<LotPageView> {
  return callApi(endpoints.removeCostLine, { body: {}, parameters: { lineId, opportunityId } });
}

export function resumeMoves(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.resumeMoves, { body: {}, parameters: { opportunityId } });
}

export function costsCsvPath(opportunityId: string): string {
  return linkOf(endpoints.costsCsv, { opportunityId });
}

export function recordField(opportunityId: string, request: FieldRequest): Promise<LotPageView> {
  return callApi(endpoints.recordField, { body: request, parameters: { opportunityId } });
}

export function recordComparable(
  opportunityId: string,
  request: ComparableRequest,
): Promise<LotPageView> {
  return callApi(endpoints.recordComparable, { body: request, parameters: { opportunityId } });
}

export function removeComparable(
  opportunityId: string,
  comparableId: string,
): Promise<LotPageView> {
  return callApi(endpoints.removeComparable, {
    body: {},
    parameters: { comparableId, opportunityId },
  });
}

export function adoptComparablePrice(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.adoptComparablePrice, { body: {}, parameters: { opportunityId } });
}

export function saveRecordReading(
  opportunityId: string,
  request: RecordReadingRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveRecordReading, { body: request, parameters: { opportunityId } });
}

export function saveSaleTerms(
  opportunityId: string,
  request: SaleTermsRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveSaleTerms, { body: request, parameters: { opportunityId } });
}

export function saveDocuments(
  opportunityId: string,
  request: DocumentsRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveDocuments, { body: request, parameters: { opportunityId } });
}

export function answerChecklist(
  opportunityId: string,
  request: ChecklistRequest,
): Promise<LotPageView> {
  return callApi(endpoints.answerChecklist, { body: request, parameters: { opportunityId } });
}

export function recordDebt(opportunityId: string, request: DebtRequest): Promise<LotPageView> {
  return callApi(endpoints.recordDebt, { body: request, parameters: { opportunityId } });
}

export function removeDebt(opportunityId: string, debtId: string): Promise<LotPageView> {
  return callApi(endpoints.removeDebt, { body: {}, parameters: { debtId, opportunityId } });
}

export function recordReview(opportunityId: string, request: ReviewRequest): Promise<LotPageView> {
  return callApi(endpoints.recordReview, { body: request, parameters: { opportunityId } });
}

export function joinDeal(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.joinDeal, { body: {}, parameters: { opportunityId } });
}

export function updateDealMember(
  opportunityId: string,
  personId: string,
  request: DealMemberRequest,
): Promise<LotPageView> {
  return callApi(endpoints.updateDealMember, {
    body: request,
    parameters: { opportunityId, personId },
  });
}

export function chooseShareMode(
  opportunityId: string,
  request: ShareModeRequest,
): Promise<LotPageView> {
  return callApi(endpoints.chooseShareMode, { body: request, parameters: { opportunityId } });
}

export function saveDealTerms(
  opportunityId: string,
  request: DealTermsRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveDealTerms, { body: request, parameters: { opportunityId } });
}

export function placeBid(opportunityId: string, request: BidRequest): Promise<LotPageView> {
  return callApi(endpoints.placeBid, { body: request, parameters: { opportunityId } });
}

export function changeBidProgressStatus(
  opportunityId: string,
  bidId: string,
  request: BidProgressStatusRequest,
): Promise<LotPageView> {
  return callApi(endpoints.changeBidProgressStatus, {
    body: request,
    parameters: { bidId, opportunityId },
  });
}

export function editBid(
  opportunityId: string,
  bidId: string,
  request: BidRequest,
): Promise<LotPageView> {
  return callApi(endpoints.editBid, { body: request, parameters: { bidId, opportunityId } });
}

export function undoBid(opportunityId: string, bidId: string): Promise<LotPageView> {
  return callApi(endpoints.undoBid, { body: {}, parameters: { bidId, opportunityId } });
}

export function moveCard(opportunityId: string, request: MoveRequest): Promise<LotPageView> {
  return callApi(endpoints.moveCard, { body: request, parameters: { opportunityId } });
}

export function loadDossier(opportunityId: string): Promise<DossierView> {
  return callApi(endpoints.dossier, { body: null, parameters: { opportunityId } });
}

export function simulateGroup(
  opportunityId: string,
  request: GroupSimulationRequest,
): Promise<GroupSimulationView> {
  return callApi(endpoints.simulateGroup, { body: request, parameters: { opportunityId } });
}
