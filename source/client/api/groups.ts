import type { CreatedGroup, GroupsView, NewGroupRequest } from "#source/contract/api.ts";
import { getJson, postJson } from "#source/client/api/transport.ts";

const GROUPS_PATH = "/api/groups";

export async function loadGroups(): Promise<GroupsView> {
  return getJson<GroupsView>(GROUPS_PATH);
}

export async function createGroup(request: NewGroupRequest): Promise<CreatedGroup> {
  return postJson<CreatedGroup>(GROUPS_PATH, request);
}
