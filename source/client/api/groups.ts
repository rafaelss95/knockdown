import type {
  AssumptionsRequest,
  BidsView,
  BoardView,
  CreatedGroup,
  CreatedLot,
  GroupLotsView,
  GroupsView,
  ImportFinishRequest,
  ImportPartRequest,
  ImportPartView,
  ImportResultView,
  ListingReadingRequest,
  ListingReadingView,
  ListSearchesView,
  ListSearchRequest,
  MemberRequest,
  NewGroupRequest,
  NewLotRequest,
  RuleRequest,
  SearchRequest,
  SettingsView,
  SettleView,
} from '#source/contract/api.ts';
import { getJson, postJson } from '#source/client/api/transport.ts';

const GROUPS_PATH = '/api/groups';

export async function loadGroups(): Promise<GroupsView> {
  return getJson<GroupsView>(GROUPS_PATH);
}

export async function createGroup(request: NewGroupRequest): Promise<CreatedGroup> {
  return postJson<CreatedGroup>(GROUPS_PATH, request);
}

export async function loadGroupLots(
  groupId: string,
  query: URLSearchParams,
): Promise<GroupLotsView> {
  const search = query.toString();
  const path = `${GROUPS_PATH}/${groupId}`;
  return getJson<GroupLotsView>(search.length === 0 ? path : `${path}?${search}`);
}

export async function loadBoard(groupId: string): Promise<BoardView> {
  return getJson<BoardView>(`${GROUPS_PATH}/${groupId}/board`);
}

export async function loadBids(groupId: string): Promise<BidsView> {
  return getJson<BidsView>(`${GROUPS_PATH}/${groupId}/bids`);
}

export async function readListing(
  groupId: string,
  request: ListingReadingRequest,
): Promise<ListingReadingView> {
  return postJson<ListingReadingView>(`${GROUPS_PATH}/${groupId}/listing-readings`, request);
}

export async function loadListSearches(groupId: string): Promise<ListSearchesView> {
  return getJson<ListSearchesView>(`${GROUPS_PATH}/${groupId}/searches`);
}

export async function saveListSearch(
  groupId: string,
  request: ListSearchRequest,
): Promise<ListSearchesView> {
  return postJson<ListSearchesView>(`${GROUPS_PATH}/${groupId}/searches`, request);
}

export async function removeListSearch(
  groupId: string,
  searchId: string,
): Promise<ListSearchesView> {
  return postJson<ListSearchesView>(`${GROUPS_PATH}/${groupId}/searches/${searchId}/remove`, {});
}

export async function loadSettings(groupId: string): Promise<SettingsView> {
  return getJson<SettingsView>(`${GROUPS_PATH}/${groupId}/settings`);
}

export async function addMember(groupId: string, request: MemberRequest): Promise<SettingsView> {
  return postJson<SettingsView>(`${GROUPS_PATH}/${groupId}/members`, request);
}

export async function saveAssumptions(
  groupId: string,
  request: AssumptionsRequest,
): Promise<SettingsView> {
  return postJson<SettingsView>(`${GROUPS_PATH}/${groupId}/assumptions`, request);
}

export async function saveRule(groupId: string, request: RuleRequest): Promise<SettingsView> {
  return postJson<SettingsView>(`${GROUPS_PATH}/${groupId}/rules`, request);
}

export async function saveSearch(groupId: string, request: SearchRequest): Promise<SettingsView> {
  return postJson<SettingsView>(`${GROUPS_PATH}/${groupId}/search`, request);
}

export async function sendListPart(
  groupId: string,
  request: ImportPartRequest,
): Promise<ImportPartView> {
  return postJson<ImportPartView>(`${GROUPS_PATH}/${groupId}/import/parts`, request);
}

export async function finishListImport(
  groupId: string,
  request: ImportFinishRequest,
): Promise<ImportResultView> {
  return postJson<ImportResultView>(`${GROUPS_PATH}/${groupId}/import/finish`, request);
}

export async function settleBoard(groupId: string): Promise<boolean> {
  try {
    await postJson<SettleView>(`${GROUPS_PATH}/${groupId}/settle`, {});
    return true;
  } catch {
    return false;
  }
}

export async function createLot(groupId: string, request: NewLotRequest): Promise<CreatedLot> {
  return postJson<CreatedLot>(`${GROUPS_PATH}/${groupId}/opportunities`, request);
}
