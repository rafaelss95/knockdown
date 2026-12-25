import type {
  AssumptionsRequest,
  BidsView,
  FunnelView,
  CreatedGroup,
  CreatedLot,
  GroupLotsView,
  GroupsView,
  ImportFinishRequest,
  ImportHistoryView,
  ImportPartRequest,
  ImportPartView,
  ImportResultView,
  KeptImportFileView,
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
  LotMoveRequest,
  SelectionResultView,
  InvitationsView,
  JoinedGroupView,
} from '#source/contract/api';
import type { GroupRole } from '#source/domain/group';
import { callApi, linkOf, startRead } from '#source/client/api/transport';
import { noop } from '#source/client/design-system/noop';
import { endpoints } from '#source/contract/endpoints';
import { withActiveDefault } from '#source/contract/list-query';

export async function loadGroups(): Promise<GroupsView> {
  return callApi(endpoints.groups, { body: null, parameters: {} });
}

export function startGroups(): void {
  startRead(endpoints.groups, { body: null, parameters: {} });
}

export function startGroupLots(groupId: string, query: URLSearchParams): void {
  startRead(endpoints.groupLots, {
    body: null,
    parameters: { groupId },
    query: withActiveDefault(query),
  });
}

export function startFunnel(groupId: string): void {
  startRead(endpoints.funnel, { body: null, parameters: { groupId } });
}

export async function createGroup(request: NewGroupRequest): Promise<CreatedGroup> {
  return callApi(endpoints.createGroup, { body: request, parameters: {} });
}

export async function loadGroupLots(
  groupId: string,
  query: URLSearchParams,
): Promise<GroupLotsView> {
  return callApi(endpoints.groupLots, {
    body: null,
    parameters: { groupId },
    query: withActiveDefault(query),
  });
}

export async function loadFunnel(groupId: string): Promise<FunnelView> {
  return callApi(endpoints.funnel, { body: null, parameters: { groupId } });
}

export async function loadImportHistory(groupId: string): Promise<ImportHistoryView> {
  return callApi(endpoints.importHistory, { body: null, parameters: { groupId } });
}

export async function loadBids(groupId: string): Promise<BidsView> {
  return callApi(endpoints.bids, { body: null, parameters: { groupId } });
}

export async function readListing(
  groupId: string,
  request: ListingReadingRequest,
): Promise<ListingReadingView> {
  return callApi(endpoints.readListing, { body: request, parameters: { groupId } });
}

export async function loadListSearches(groupId: string): Promise<ListSearchesView> {
  return callApi(endpoints.listSearches, { body: null, parameters: { groupId } });
}

export async function saveListSearch(
  groupId: string,
  request: ListSearchRequest,
): Promise<ListSearchesView> {
  return callApi(endpoints.saveListSearch, { body: request, parameters: { groupId } });
}

export async function removeListSearch(
  groupId: string,
  searchId: string,
): Promise<ListSearchesView> {
  return callApi(endpoints.removeListSearch, { body: {}, parameters: { groupId, searchId } });
}

export async function loadSettings(groupId: string): Promise<SettingsView> {
  return callApi(endpoints.settings, { body: null, parameters: { groupId } });
}

export async function inviteMember(groupId: string, request: MemberRequest): Promise<SettingsView> {
  return callApi(endpoints.inviteMember, { body: request, parameters: { groupId } });
}

export async function cancelInvitation(
  groupId: string,
  invitationId: string,
): Promise<SettingsView> {
  return callApi(endpoints.cancelInvitation, { body: {}, parameters: { groupId, invitationId } });
}

export async function resendInvitation(
  groupId: string,
  invitationId: string,
): Promise<SettingsView> {
  return callApi(endpoints.resendInvitation, { body: {}, parameters: { groupId, invitationId } });
}

export async function loadInvitations(): Promise<InvitationsView> {
  return callApi(endpoints.myInvitations, { body: null, parameters: {} });
}

export async function acceptInvitation(invitationId: string): Promise<JoinedGroupView> {
  return callApi(endpoints.acceptInvitation, { body: {}, parameters: { invitationId } });
}

export async function declineInvitation(invitationId: string): Promise<InvitationsView> {
  return callApi(endpoints.declineInvitation, { body: {}, parameters: { invitationId } });
}

export async function saveAssumptions(
  groupId: string,
  request: AssumptionsRequest,
): Promise<SettingsView> {
  return callApi(endpoints.saveAssumptions, { body: request, parameters: { groupId } });
}

export async function saveRule(groupId: string, request: RuleRequest): Promise<SettingsView> {
  return callApi(endpoints.saveRule, { body: request, parameters: { groupId } });
}

export async function saveSearch(groupId: string, request: SearchRequest): Promise<SettingsView> {
  return callApi(endpoints.saveSearch, { body: request, parameters: { groupId } });
}

export async function sendListPart(
  groupId: string,
  request: ImportPartRequest,
): Promise<ImportPartView> {
  return callApi(endpoints.sendListPart, { body: request, parameters: { groupId } });
}

export async function keepImportFile(
  groupId: string,
  fileName: string,
  compressed: Uint8Array<ArrayBuffer>,
): Promise<KeptImportFileView> {
  return callApi(endpoints.keepImportFile, {
    body: compressed,
    parameters: { groupId },
    query: new URLSearchParams({ name: fileName }),
  });
}

export function importFilePath(groupId: string, fileId: string): string {
  return linkOf(endpoints.importFile, { fileId, groupId });
}

export async function finishListImport(
  groupId: string,
  request: ImportFinishRequest,
): Promise<ImportResultView> {
  return callApi(endpoints.finishImport, { body: request, parameters: { groupId } });
}

export async function settleFunnel(groupId: string): Promise<void> {
  await callApi(endpoints.settleFunnel, { body: {}, parameters: { groupId } }).catch(noop);
}

export async function createLot(groupId: string, request: NewLotRequest): Promise<CreatedLot> {
  return callApi(endpoints.createLot, { body: request, parameters: { groupId } });
}

export async function changeRole(
  groupId: string,
  personId: string,
  role: GroupRole,
): Promise<SettingsView> {
  return callApi(endpoints.changeRole, { body: { role }, parameters: { groupId, personId } });
}

export async function removeMember(groupId: string, personId: string): Promise<SettingsView> {
  return callApi(endpoints.removeMember, { body: {}, parameters: { groupId, personId } });
}

export async function renameGroup(
  groupId: string,
  request: NewGroupRequest,
): Promise<SettingsView> {
  return callApi(endpoints.renameGroup, { body: request, parameters: { groupId } });
}

export async function archiveLots(
  groupId: string,
  opportunityIds: readonly string[],
): Promise<SelectionResultView> {
  return callApi(endpoints.archiveLots, { body: { opportunityIds }, parameters: { groupId } });
}

export async function moveLots(
  groupId: string,
  request: LotMoveRequest,
): Promise<SelectionResultView> {
  return callApi(endpoints.moveLots, { body: request, parameters: { groupId } });
}

export async function restoreLots(
  groupId: string,
  opportunityIds: readonly string[],
): Promise<SelectionResultView> {
  return callApi(endpoints.restoreLots, { body: { opportunityIds }, parameters: { groupId } });
}
