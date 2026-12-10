import type { DossierView, LotPageView } from "#source/contract/api.ts";
import { getJson } from "#source/client/api/transport.ts";

function lotApiPath(opportunityId: string): string {
  return `/api/opportunities/${opportunityId}`;
}

export async function loadLot(opportunityId: string): Promise<LotPageView> {
  return getJson<LotPageView>(lotApiPath(opportunityId));
}

export async function loadDossier(opportunityId: string): Promise<DossierView> {
  return getJson<DossierView>(`${lotApiPath(opportunityId)}/dossier`);
}
