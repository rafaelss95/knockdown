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
} from '#source/contract/api.ts';
import { getJson, postJson } from '#source/client/api/transport.ts';

function lotApiPath(opportunityId: string): string {
  return `/api/opportunities/${opportunityId}`;
}

export async function castVote(opportunityId: string, request: VoteRequest): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/votes`, request);
}

export async function undoMove(opportunityId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/move/undo`, {});
}

export async function loadLot(opportunityId: string): Promise<LotPageView> {
  return getJson<LotPageView>(lotApiPath(opportunityId));
}

export async function simulateBid(
  opportunityId: string,
  bidInCents: number,
): Promise<SimulationView> {
  return getJson<SimulationView>(
    `${lotApiPath(opportunityId)}/simulation?bid=${String(bidInCents)}`,
  );
}

export async function saveScenario(
  opportunityId: string,
  request: ScenarioRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/scenario`, request);
}

export async function saveCostLine(
  opportunityId: string,
  lineId: string | null,
  request: CostLineRequest,
): Promise<LotPageView> {
  const path = `${lotApiPath(opportunityId)}/cost-lines`;
  return postJson<LotPageView>(lineId == null ? path : `${path}/${lineId}`, request);
}

export async function removeCostLine(opportunityId: string, lineId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/cost-lines/${lineId}/remove`, {});
}

export async function resumeMoves(opportunityId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/move/resume`, {});
}

export function costsCsvPath(opportunityId: string): string {
  return `${lotApiPath(opportunityId)}/costs.csv`;
}

export async function recordField(
  opportunityId: string,
  request: FieldRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/fields`, request);
}

export async function recordComparable(
  opportunityId: string,
  request: ComparableRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/comparables`, request);
}

export async function removeComparable(
  opportunityId: string,
  comparableId: string,
): Promise<LotPageView> {
  return postJson<LotPageView>(
    `${lotApiPath(opportunityId)}/comparables/${comparableId}/remove`,
    {},
  );
}

export async function adoptComparablePrice(opportunityId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/comparables/sale-price`, {});
}

export async function saveRecordReading(
  opportunityId: string,
  request: RecordReadingRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/record-reading`, request);
}

export async function saveSaleTerms(
  opportunityId: string,
  request: SaleTermsRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/sale-terms`, request);
}

export async function saveDocuments(
  opportunityId: string,
  request: DocumentsRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/documents`, request);
}

export async function answerChecklist(
  opportunityId: string,
  request: ChecklistRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/checklist`, request);
}

export async function recordDebt(
  opportunityId: string,
  request: DebtRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/debts`, request);
}

export async function removeDebt(opportunityId: string, debtId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/debts/${debtId}/remove`, {});
}

export async function recordReview(
  opportunityId: string,
  request: ReviewRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/reviews`, request);
}

export async function loadLotAtBid(
  opportunityId: string,
  bidInCents: number,
): Promise<LotPageView> {
  return getJson<LotPageView>(`${lotApiPath(opportunityId)}?bid=${String(bidInCents)}`);
}

export async function joinDeal(opportunityId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/deal/join`, {});
}

export async function updateDealMember(
  opportunityId: string,
  personId: string,
  request: DealMemberRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/deal/members/${personId}`, request);
}

export async function chooseShareMode(
  opportunityId: string,
  request: ShareModeRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/deal/share-mode`, request);
}

export async function saveDealTerms(
  opportunityId: string,
  request: DealTermsRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/deal/terms`, request);
}

export async function placeBid(opportunityId: string, request: BidRequest): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/bids`, request);
}

export async function changeBidStatus(
  opportunityId: string,
  bidId: string,
  request: BidStatusRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/bids/${bidId}/status`, request);
}

export async function editBid(
  opportunityId: string,
  bidId: string,
  request: BidRequest,
): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/bids/${bidId}`, request);
}

export async function undoBid(opportunityId: string, bidId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/bids/${bidId}/undo`, {});
}

export async function moveCard(opportunityId: string, request: MoveRequest): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/move`, request);
}

export async function loadDossier(opportunityId: string): Promise<DossierView> {
  return getJson<DossierView>(`${lotApiPath(opportunityId)}/dossier`);
}

export async function simulateGroup(
  opportunityId: string,
  request: GroupSimulationRequest,
): Promise<GroupSimulationView> {
  return postJson<GroupSimulationView>(`${lotApiPath(opportunityId)}/group-simulation`, request);
}
