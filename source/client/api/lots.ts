import type {
  CostLineRequest,
  LotPageView,
  ScenarioRequest,
  SimulationView,
  VoteRequest,
} from "#source/contract/api.ts";
import { getJson, postJson } from "#source/client/api/transport.ts";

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
