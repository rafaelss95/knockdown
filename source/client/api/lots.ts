import type {
  BidRequest,
  BidStatusRequest,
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
import { callApi, linkOf } from '#source/client/api/transport';
import { endpoints } from '#source/contract/endpoints';

export async function castVote(opportunityId: string, request: VoteRequest): Promise<LotPageView> {
  return callApi(endpoints.castVote, { body: request, parameters: { opportunityId } });
}

export async function undoMove(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.undoMove, { body: {}, parameters: { opportunityId } });
}

export async function editLot(opportunityId: string, request: NewLotRequest): Promise<LotPageView> {
  return callApi(endpoints.editLot, { body: request, parameters: { opportunityId } });
}

export async function loadLot(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.lot, { body: null, parameters: { opportunityId } });
}

export async function simulateBid(
  opportunityId: string,
  bidInCents: number,
): Promise<SimulationView> {
  return callApi(endpoints.simulateBid, {
    body: null,
    parameters: { opportunityId },
    query: new URLSearchParams({ bid: String(bidInCents) }),
  });
}

export async function saveScenario(
  opportunityId: string,
  request: ScenarioRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveScenario, { body: request, parameters: { opportunityId } });
}

export async function saveCostLine(
  opportunityId: string,
  lineId: string | null,
  request: CostLineRequest,
): Promise<LotPageView> {
  return lineId == null
    ? callApi(endpoints.addCostLine, { body: request, parameters: { opportunityId } })
    : callApi(endpoints.editCostLine, { body: request, parameters: { lineId, opportunityId } });
}

export async function removeCostLine(opportunityId: string, lineId: string): Promise<LotPageView> {
  return callApi(endpoints.removeCostLine, { body: {}, parameters: { lineId, opportunityId } });
}

export async function resumeMoves(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.resumeMoves, { body: {}, parameters: { opportunityId } });
}

export function lotPhotoPath(opportunityId: string, index: number): string {
  return linkOf(endpoints.lotPhoto, { index: String(index), opportunityId });
}

export function firstPhotoPath(opportunity: PhotoOwner): string | null {
  return opportunity.lot.photoLink == null ? null : lotPhotoPath(opportunity.id, 0);
}

export function costsCsvPath(opportunityId: string): string {
  return linkOf(endpoints.costsCsv, { opportunityId });
}

export async function recordField(
  opportunityId: string,
  request: FieldRequest,
): Promise<LotPageView> {
  return callApi(endpoints.recordField, { body: request, parameters: { opportunityId } });
}

export async function recordComparable(
  opportunityId: string,
  request: ComparableRequest,
): Promise<LotPageView> {
  return callApi(endpoints.recordComparable, { body: request, parameters: { opportunityId } });
}

export async function removeComparable(
  opportunityId: string,
  comparableId: string,
): Promise<LotPageView> {
  return callApi(endpoints.removeComparable, {
    body: {},
    parameters: { comparableId, opportunityId },
  });
}

export async function adoptComparablePrice(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.adoptComparablePrice, { body: {}, parameters: { opportunityId } });
}

export async function saveRecordReading(
  opportunityId: string,
  request: RecordReadingRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveRecordReading, { body: request, parameters: { opportunityId } });
}

export async function saveSaleTerms(
  opportunityId: string,
  request: SaleTermsRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveSaleTerms, { body: request, parameters: { opportunityId } });
}

export async function saveDocuments(
  opportunityId: string,
  request: DocumentsRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveDocuments, { body: request, parameters: { opportunityId } });
}

export async function answerChecklist(
  opportunityId: string,
  request: ChecklistRequest,
): Promise<LotPageView> {
  return callApi(endpoints.answerChecklist, { body: request, parameters: { opportunityId } });
}

export async function recordDebt(
  opportunityId: string,
  request: DebtRequest,
): Promise<LotPageView> {
  return callApi(endpoints.recordDebt, { body: request, parameters: { opportunityId } });
}

export async function removeDebt(opportunityId: string, debtId: string): Promise<LotPageView> {
  return callApi(endpoints.removeDebt, { body: {}, parameters: { debtId, opportunityId } });
}

export async function recordReview(
  opportunityId: string,
  request: ReviewRequest,
): Promise<LotPageView> {
  return callApi(endpoints.recordReview, { body: request, parameters: { opportunityId } });
}

export async function loadLotAtBid(
  opportunityId: string,
  bidInCents: number,
): Promise<LotPageView> {
  return callApi(endpoints.lot, {
    body: null,
    parameters: { opportunityId },
    query: new URLSearchParams({ bid: String(bidInCents) }),
  });
}

export async function joinDeal(opportunityId: string): Promise<LotPageView> {
  return callApi(endpoints.joinDeal, { body: {}, parameters: { opportunityId } });
}

export async function updateDealMember(
  opportunityId: string,
  personId: string,
  request: DealMemberRequest,
): Promise<LotPageView> {
  return callApi(endpoints.updateDealMember, {
    body: request,
    parameters: { opportunityId, personId },
  });
}

export async function chooseShareMode(
  opportunityId: string,
  request: ShareModeRequest,
): Promise<LotPageView> {
  return callApi(endpoints.chooseShareMode, { body: request, parameters: { opportunityId } });
}

export async function saveDealTerms(
  opportunityId: string,
  request: DealTermsRequest,
): Promise<LotPageView> {
  return callApi(endpoints.saveDealTerms, { body: request, parameters: { opportunityId } });
}

export async function placeBid(opportunityId: string, request: BidRequest): Promise<LotPageView> {
  return callApi(endpoints.placeBid, { body: request, parameters: { opportunityId } });
}

export async function changeBidStatus(
  opportunityId: string,
  bidId: string,
  request: BidStatusRequest,
): Promise<LotPageView> {
  return callApi(endpoints.changeBidStatus, {
    body: request,
    parameters: { bidId, opportunityId },
  });
}

export async function editBid(
  opportunityId: string,
  bidId: string,
  request: BidRequest,
): Promise<LotPageView> {
  return callApi(endpoints.editBid, { body: request, parameters: { bidId, opportunityId } });
}

export async function undoBid(opportunityId: string, bidId: string): Promise<LotPageView> {
  return callApi(endpoints.undoBid, { body: {}, parameters: { bidId, opportunityId } });
}

export async function moveCard(opportunityId: string, request: MoveRequest): Promise<LotPageView> {
  return callApi(endpoints.moveCard, { body: request, parameters: { opportunityId } });
}

export async function loadDossier(opportunityId: string): Promise<DossierView> {
  return callApi(endpoints.dossier, { body: null, parameters: { opportunityId } });
}

export async function simulateGroup(
  opportunityId: string,
  request: GroupSimulationRequest,
): Promise<GroupSimulationView> {
  return callApi(endpoints.simulateGroup, { body: request, parameters: { opportunityId } });
}

type PhotoLot = {
  photoLink: string | null;
};

type PhotoOwner = {
  id: string;
  lot: PhotoLot;
};
