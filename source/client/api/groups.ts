import type {
  BidsView,
  BoardView,
  CreatedGroup,
  GroupLotsView,
  GroupsView,
  NewGroupRequest,
} from "#source/contract/api.ts";
import { getJson, postJson } from "#source/client/api/transport.ts";

const GROUPS_PATH = "/api/groups";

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
