import type { BidRequest, DossierView, LotPageView } from "#source/contract/api.ts";
import { getJson, postJson } from "#source/client/api/transport.ts";

function lotApiPath(opportunityId: string): string {
  return `/api/opportunities/${opportunityId}`;
}

export async function loadLot(opportunityId: string): Promise<LotPageView> {
  return getJson<LotPageView>(lotApiPath(opportunityId));
}

export async function loadLotAtBid(
  opportunityId: string,
  bidInCents: number,
): Promise<LotPageView> {
  return getJson<LotPageView>(`${lotApiPath(opportunityId)}?bid=${String(bidInCents)}`);
}

export async function placeBid(opportunityId: string, request: BidRequest): Promise<LotPageView> {
  return postJson<LotPageView>(`${lotApiPath(opportunityId)}/bids`, request);
}

export async function loadDossier(opportunityId: string): Promise<DossierView> {
  return getJson<DossierView>(`${lotApiPath(opportunityId)}/dossier`);
}
