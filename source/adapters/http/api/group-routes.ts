import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type { StoredListSearch } from '#source/application/ports';
import type {
  BidsView,
  CreatedGroup,
  CreatedLot,
  GroupLotsView,
  GroupsView,
  ListingReadingView,
  ListSearchesView,
  NeighborhoodsView,
  FunnelView,
  SelectionResultView,
  SettleView,
} from '#source/contract/api';
import { parameter } from '#source/adapters/http/api/api-context';
import {
  assumptions,
  cancelInvite,
  invite,
  removal,
  rename,
  resendInvite,
  role,
  rule,
  search,
  settings,
} from '#source/adapters/http/api/group-settings-handlers';
import { finishImport, importPart, imports } from '#source/adapters/http/api/import-handlers';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { HttpResponseStatus, jsonResponse } from '#source/adapters/http/responses';
import { route } from '#source/adapters/http/router';
import { isGroupAdmin, requireGroup } from '#source/application/access';
import { isAccessAdministrator } from '#source/application/access-emails';
import { groupBids } from '#source/application/bids';
import { buildDigest, todaySummary } from '#source/application/digest';
import { archivedLotCount, discardNotes } from '#source/application/discard-notes';
import { settleTriage } from '#source/application/funnel-automation';
import { moveLots } from '#source/application/funnel-moves';
import { myInvitations } from '#source/application/invitations';
import {
  filterOpportunities,
  isListed,
  listRanges,
  pageOf,
  sortedLots,
  withKnownSpellings,
} from '#source/application/list-filter';
import {
  listSearchesOf,
  removeListSearch,
  saveListSearch,
} from '#source/application/list-searches';
import { funnelLot, listedLot } from '#source/application/listed-lots';
import { readListing } from '#source/application/listing-readings';
import { archiveLots, restoreLots } from '#source/application/lot-archive';
import { createOpportunity, listOpportunities } from '#source/application/opportunities';
import { createGroup, groupsOf } from '#source/application/people';
import { groupNeighborhoods } from '#source/application/places';
import { endpoints } from '#source/contract/endpoints';
import { listFilterFrom, pageNumberFrom } from '#source/contract/list-query';
import {
  parseLotMoveRequest,
  parseListingReadingRequest,
  parseListSearchRequest,
  parseLotSelectionRequest,
  parseNewGroupRequest,
  parseNewLotRequest,
} from '#source/contract/requests';
import { calendarDateOf } from '#source/domain/calendar';
import { LotSource, PropertyKind } from '#source/domain/lot';
import { LotStatus, lotStatuses } from '#source/domain/lot-status';
import { knownPlaces } from '#source/domain/neighborhood';

export const groupRoutes = [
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
] as const satisfies ReadonlyArray<Route<ApiHandler>>;

async function groups(context: ApiContext): Promise<Response> {
  const [invitations, joinedGroups] = await Promise.all([
    myInvitations(context.ports, context.actor),
    groupsOf(context.ports, context.actor),
  ]);
  const view: GroupsView = {
    canManageAccess: isAccessAdministrator(context.ports, context.actor.email),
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
  const today = calendarDateOf(context.ports.clock());
  const view: GroupLotsView = {
    archivedCount,
    digest: todaySummary(buildDigest(activeItems, today)),
    group,
    isAdmin,
    list: {
      filter: withKnownSpellings(filter, places),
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
        ...request,
        city: request.city.length === 0 ? null : request.city,
        discountInBasisPoints: null,
        hasElevator: null,
        kind: request.kind ?? PropertyKind.UNIDENTIFIED,
        photoLink: null,
        source: LotSource.MANUAL,
        sourceIdentifier: context.ports.identifiers(),
      },
    ),
  };
  return jsonResponse(view, HttpResponseStatus.CREATED);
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

function listSearchesView(stored: ReadonlyArray<StoredListSearch>): ListSearchesView {
  return {
    searches: stored.map((entry) => ({
      id: entry.id,
      name: entry.search.name,
      query: entry.search.query,
    })),
  };
}
