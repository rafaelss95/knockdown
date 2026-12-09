import type { LotPageView, VoteRequest } from "#source/contract/api.ts";
import { postJson } from "#source/client/api/transport.ts";

function lotApiPath(opportunityId: string): string {
  return `/api/opportunities/${opportunityId}`;
}

export async function castVote(opportunityId: string, request: VoteRequest): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/votes`, request);
}

export async function undoMove(opportunityId: string): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/move/undo`, {});
}
