import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type { StoredListSearch } from '#source/application/ports';
import type {
  BidsView,
  CreatedGroup,
  CreatedLot,
  GroupLotsView,
  GroupsView,
  ImportHistoryView,
  ImportResultView,
  ListingReadingView,
  ListSearchesView,
  NeighborhoodsView,
  FunnelView,
  SelectionResultView,
  SettingsView,
  SettleView,
} from '#source/contract/api';
import { readCaixaRows } from '#source/adapters/caixa/caixa-list';
import { parameter } from '#source/adapters/http/api/api-context';
import { boundedText } from '#source/adapters/http/api/bounded-body';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { finishedListFromJson, listPartFrom, partResult } from '#source/adapters/http/list-parts';
import { HttpResponseStatus, jsonResponse } from '#source/adapters/http/responses';
import { route } from '#source/adapters/http/router';
import { isGroupAdmin, requireGroup } from '#source/application/access';
import { groupBids } from '#source/application/bids';
import { buildDigest, todaySummary } from '#source/application/digest';
import { archivedLotCount, discardNotes } from '#source/application/discard-notes';
import { settleTriage } from '#source/application/funnel-automation';
import { moveLots } from '#source/application/funnel-moves';
import { importHistory } from '#source/application/import-history';
import {
  cancelInvitation,
  groupInvitations,
  inviteMember,
  myInvitations,
  resendInvitation,
} from '#source/application/invitations';
import {
  filterOpportunities,
  isListed,
  listRanges,
  pageOf,
  sortedLots,
  withKnownSpellings,
} from '#source/application/list-filter';
import { finishListImport, importListPart } from '#source/application/list-import';
import {
  listSearchesOf,
  removeListSearch,
  saveListSearch,
} from '#source/application/list-searches';
import { funnelLot, listedLot } from '#source/application/listed-lots';
import { readListing } from '#source/application/listing-readings';
import { archiveLots, restoreLots } from '#source/application/lot-archive';
import { assumedLotCount } from '#source/application/lot-records';
import { createOpportunity, listOpportunities } from '#source/application/opportunities';
import {
  changeMemberRole,
  createGroup,
  groupsOf,
  removeMember,
  renameGroup,
  saveAssumptions,
  saveDecisionRule,
  saveSearch,
  showGroup,
} from '#source/application/people';
import { groupPilotMetrics } from '#source/application/pilot';
import { groupNeighborhoods } from '#source/application/places';
import { groupDecisions } from '#source/application/votes';
import { endpoints } from '#source/contract/endpoints';
import { listFilterFrom, pageNumberFrom } from '#source/contract/list-query';
import { bodyOf } from '#source/contract/request-body';
import {
  parseAssumptionsRequest,
  parseLotMoveRequest,
  parseListingReadingRequest,
  parseListSearchRequest,
  parseLotSelectionRequest,
  parseMemberRequest,
  parseNewGroupRequest,
  parseNewLotRequest,
  parseRoleRequest,
  parseRuleRequest,
  parseSearchRequest,
} from '#source/contract/requests';
import { calendarDateOf } from '#source/domain/calendar';
import { LotSource, PropertyKind } from '#source/domain/lot';
import { LotStatus, lotStatuses } from '#source/domain/lot-status';
import { knownPlaces } from '#source/domain/neighborhood';

const MAXIMUM_PART_BYTE_COUNT = 2_000_000;
const routes: readonly Route<ApiHandler>[] = [
  route(endpoints.groups, groups),
  route(endpoints.createGroup, newGroup),
  route(endpoints.groupLots, groupLots),
  route(endpoints.funnel, funnel),
  route(endpoints.bids, bids),
  route(endpoints.settings, settings),
  route(endpoints.inviteMember, invite),
  route(endpoints.cancelInvitation, cancelInvite),
  route(endpoints.resendInvitation, resendInvite),
  route(endpoints.saveSearch, search),
  route(endpoints.archiveLots, archive),
  route(endpoints.restoreLots, restore),
  route(endpoints.moveLots, move),
  route(endpoints.listSearches, listSearches),
  route(endpoints.neighborhoods, neighborhoods),
  route(endpoints.readListing, listingReading),
  route(endpoints.saveListSearch, newListSearch),
  route(endpoints.removeListSearch, listSearchRemoval),
  route(endpoints.changeRole, role),
  route(endpoints.removeMember, removal),
  route(endpoints.renameGroup, rename),
  route(endpoints.saveRule, rule),
  route(endpoints.saveAssumptions, assumptions),
  route(endpoints.createLot, newLot),
  route(endpoints.settleFunnel, settle),
  route(endpoints.sendListPart, importPart),
  route(endpoints.finishImport, finishImport),
  route(endpoints.importHistory, imports),
];

export function groupRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function groups(context: ApiContext): Promise<Response> {
  const [invitations, joinedGroups] = await Promise.all([
    myInvitations(context.ports, context.actor),
    groupsOf(context.ports, context.actor),
  ]);
  const view: GroupsView = {
    groups: joinedGroups,
    pendingInvitationCount: invitations.length,
    person: context.actor,
  };
  return jsonResponse(view);
}

async function newGroup(context: ApiContext): Promise<Response> {
  const request = parseNewGroupRequest(await jsonValue(context.request));
  const view: CreatedGroup = {
    group: await createGroup(context.ports, context.actor, request.name),
  };
  return jsonResponse(view, HttpResponseStatus.CREATED);
}

async function groupLots(context: ApiContext): Promise<Response> {
  const groupId = parameter(context, 'groupId');
  const filter = listFilterFrom(context.url.searchParams);
  const shownLotStatuses = lotStatuses.filter(
    (status: LotStatus) => status === LotStatus.ACTIVE || isListed(status, filter.statuses),
  );
  const [archivedCount, group, isAdmin, items] = await Promise.all([
    archivedLotCount(context.ports, context.actor, groupId),
    requireGroup(context.ports, context.actor.id, groupId),
    isGroupAdmin(context.ports, context.actor.id, groupId),
    listOpportunities(context.ports, context.actor, groupId, shownLotStatuses),
  ]);
  const activeItems = items.filter((item) => item.archive == null);
  const matches = sortedLots(filterOpportunities(items, filter), filter.order);
  const page = pageOf(matches, pageNumberFrom(context.url.searchParams));
  const places = knownPlaces(items.map((item) => item.opportunity.lot));
  const view: GroupLotsView = {
    archivedCount,
    digest: todaySummary(buildDigest(activeItems, calendarDateOf(context.ports.clock()))),
    group,
    isAdmin,
    list: {
      filter: withKnownSpellings(filter, places),
      matchCount: matches.length,
      page: { ...page, items: page.items.map((item) => listedLot(item)) },
      places,
      ranges: listRanges(activeItems),
      totalCount: activeItems.length,
    },
  };
  return jsonResponse(view);
}

async function funnel(context: ApiContext): Promise<Response> {
  const groupId = parameter(context, 'groupId');
  const [discards, group, isAdmin, items] = await Promise.all([
    discardNotes(context.ports, context.actor, groupId),
    requireGroup(context.ports, context.actor.id, groupId),
    isGroupAdmin(context.ports, context.actor.id, groupId),
    listOpportunities(context.ports, context.actor, groupId),
  ]);
  const view: FunnelView = {
    discards,
    group,
    isAdmin,
    items: items.map((item) => funnelLot(item)),
  };
  return jsonResponse(view);
}

async function bids(context: ApiContext): Promise<Response> {
  const view: BidsView = {
    bids: await groupBids(context.ports, context.actor, parameter(context, 'groupId')),
  };
  return jsonResponse(view);
}

async function settings(context: ApiContext): Promise<Response> {
  return jsonResponse(await settingsView(context));
}

async function invite(context: ApiContext): Promise<Response> {
  const request = parseMemberRequest(await jsonValue(context.request));
  await inviteMember(context.ports, context.actor, parameter(context, 'groupId'), request.email);
  return jsonResponse(await settingsView(context));
}

async function resendInvite(context: ApiContext): Promise<Response> {
  await resendInvitation(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'invitationId'),
  );
  return jsonResponse(await settingsView(context));
}

async function cancelInvite(context: ApiContext): Promise<Response> {
  await cancelInvitation(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'invitationId'),
  );
  return jsonResponse(await settingsView(context));
}

async function search(context: ApiContext): Promise<Response> {
  const request = parseSearchRequest(await jsonValue(context.request));
  await saveSearch(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
}

async function role(context: ApiContext): Promise<Response> {
  const request = parseRoleRequest(await jsonValue(context.request));
  await changeMemberRole(context.ports, context.actor, parameter(context, 'groupId'), {
    personId: parameter(context, 'personId'),
    role: request.role,
  });
  return jsonResponse(await settingsView(context));
}

async function removal(context: ApiContext): Promise<Response> {
  await removeMember(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'personId'),
  );
  return jsonResponse(await settingsView(context));
}

async function rename(context: ApiContext): Promise<Response> {
  const request = parseNewGroupRequest(await jsonValue(context.request));
  await renameGroup(context.ports, context.actor, parameter(context, 'groupId'), request.name);
  return jsonResponse(await settingsView(context));
}

async function rule(context: ApiContext): Promise<Response> {
  const request = parseRuleRequest(await jsonValue(context.request));
  await saveDecisionRule(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
}

async function assumptions(context: ApiContext): Promise<Response> {
  const request = parseAssumptionsRequest(await jsonValue(context.request));
  await saveAssumptions(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
}

async function settle(context: ApiContext): Promise<Response> {
  const view: SettleView = {
    moved: await settleTriage(context.ports, context.actor, parameter(context, 'groupId')),
  };
  return jsonResponse(view);
}

async function newLot(context: ApiContext): Promise<Response> {
  const request = parseNewLotRequest(await jsonValue(context.request));
  const view: CreatedLot = {
    opportunity: await createOpportunity(
      context.ports,
      context.actor,
      parameter(context, 'groupId'),
      {
        address: request.address,
        appraisalValueInCents: request.appraisalValueInCents,
        bathroomCount: request.bathroomCount,
        bedroomCount: request.bedroomCount,
        city: request.city.length === 0 ? null : request.city,
        description: request.description,
        discountInBasisPoints: null,
        floorNumber: request.floorNumber,
        hasElevator: null,
        kind: request.kind ?? PropertyKind.UNIDENTIFIED,
        link: request.link,
        neighborhood: request.neighborhood,
        parkingSpaceCount: request.parkingSpaceCount,
        photoLink: null,
        priceInCents: request.priceInCents,
        privateAreaInSquareDecimeters: request.privateAreaInSquareDecimeters,
        recordNumber: request.recordNumber,
        saleType: request.saleType,
        source: LotSource.MANUAL,
        sourceIdentifier: context.ports.identifiers(),
        state: request.state,
        totalAreaInSquareDecimeters: request.totalAreaInSquareDecimeters,
      },
      { noticeLink: '', propertyRecordLink: '' },
    ),
  };
  return jsonResponse(view, HttpResponseStatus.CREATED);
}

async function imports(context: ApiContext): Promise<Response> {
  const view: ImportHistoryView = await importHistory(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
  );
  return jsonResponse(view);
}

async function importPart(context: ApiContext): Promise<Response> {
  const part = listPartFrom(await boundedText(context.request, MAXIMUM_PART_BYTE_COUNT));
  const list = readCaixaRows(part.head, part.lines, part.firstLineNumber);
  const summary = await importListPart(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    list.lots,
    part.origin,
  );
  return jsonResponse(partResult(list, summary));
}

async function finishImport(context: ApiContext): Promise<Response> {
  const { rejectedRows, report } = finishedListFromJson(bodyOf(await jsonValue(context.request)));
  const view: ImportResultView = {
    rejectedRows,
    summary: await finishListImport(
      context.ports,
      context.actor,
      parameter(context, 'groupId'),
      report,
    ),
  };
  return jsonResponse(view);
}

async function settingsView(context: ApiContext): Promise<SettingsView> {
  const groupId = parameter(context, 'groupId');
  const [lotCount, decisions, details, invitations, isAdmin, metrics] = await Promise.all([
    assumedLotCount(context.ports, groupId),
    groupDecisions(context.ports, groupId),
    showGroup(context.ports, context.actor, groupId),
    groupInvitations(context.ports, groupId),
    isGroupAdmin(context.ports, context.actor.id, groupId),
    groupPilotMetrics(context.ports, context.actor, groupId),
  ]);
  return { assumedLotCount: lotCount, decisions, details, invitations, isAdmin, metrics };
}

async function listingReading(context: ApiContext): Promise<Response> {
  const view: ListingReadingView = await readListing(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parseListingReadingRequest(await jsonValue(context.request)),
  );
  return jsonResponse(view);
}

async function archive(context: ApiContext): Promise<Response> {
  const request = parseLotSelectionRequest(await jsonValue(context.request));
  const view: SelectionResultView = await archiveLots(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    request.opportunityIds,
  );
  return jsonResponse(view);
}

async function restore(context: ApiContext): Promise<Response> {
  const request = parseLotSelectionRequest(await jsonValue(context.request));
  const view: SelectionResultView = await restoreLots(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    request.opportunityIds,
  );
  return jsonResponse(view);
}

async function move(context: ApiContext): Promise<Response> {
  const request = parseLotMoveRequest(await jsonValue(context.request));
  const view: SelectionResultView = await moveLots(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    request,
  );
  return jsonResponse(view);
}

async function listSearches(context: ApiContext): Promise<Response> {
  const stored = await listSearchesOf(context.ports, context.actor, parameter(context, 'groupId'));
  return jsonResponse(listSearchesView(stored));
}

async function neighborhoods(context: ApiContext): Promise<Response> {
  const view: NeighborhoodsView = {
    neighborhoods: await groupNeighborhoods(
      context.ports,
      context.actor,
      parameter(context, 'groupId'),
      { city: parameter(context, 'city'), state: parameter(context, 'state') },
    ),
  };
  return jsonResponse(view);
}

async function newListSearch(context: ApiContext): Promise<Response> {
  const request = parseListSearchRequest(await jsonValue(context.request));
  const stored = await saveListSearch(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    request,
  );
  return jsonResponse(listSearchesView(stored));
}

async function listSearchRemoval(context: ApiContext): Promise<Response> {
  const stored = await removeListSearch(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'searchId'),
  );
  return jsonResponse(listSearchesView(stored));
}

function listSearchesView(stored: readonly StoredListSearch[]): ListSearchesView {
  return {
    searches: stored.map((entry) => ({
      id: entry.id,
      name: entry.search.name,
      query: entry.search.query,
    })),
  };
}
