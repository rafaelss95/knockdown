import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context.ts';
import type { JsonBody } from '#source/adapters/http/api/json-body.ts';
import type { Route } from '#source/adapters/http/router.ts';
import type { StoredListSearch } from '#source/application/ports.ts';
import type {
  AssumptionsRequest,
  BidsView,
  BoardView,
  CreatedGroup,
  CreatedLot,
  GroupLotsView,
  GroupsView,
  ImportResultView,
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
import { readCaixaRows } from '#source/adapters/caixa/caixa-list.ts';
import { parameter } from '#source/adapters/http/api/api-context.ts';
import {
  bodyEnum,
  bodyEnums,
  bodyInteger,
  bodyObjects,
  bodyText,
  bodyTexts,
  jsonBody,
} from '#source/adapters/http/api/json-body.ts';
import {
  finishedListFromJson,
  listPartFrom,
  partResult,
} from '#source/adapters/http/list-parts.ts';
import { HttpStatus, jsonResponse } from '#source/adapters/http/responses.ts';
import { HttpMethod } from '#source/adapters/http/router.ts';
import { groupBids } from '#source/application/bids.ts';
import { settleTriage } from '#source/application/board-automation.ts';
import { activityFeed } from '#source/application/board-moves.ts';
import { buildDigest } from '#source/application/digest.ts';
import { keptImportFileIds } from '#source/application/import-files.ts';
import {
  filterOpportunities,
  listRanges,
  pageOf,
  sortedLots,
} from '#source/application/list-filter.ts';
import { finishListImport, importListPart } from '#source/application/list-import.ts';
import {
  listSearchesOf,
  removeListSearch,
  saveListSearch,
} from '#source/application/list-searches.ts';
import { readListing } from '#source/application/listing-readings.ts';
import { createOpportunity, listOpportunities } from '#source/application/opportunities.ts';
import {
  addGroupMember,
  createGroup,
  groupsOf,
  saveAssumptions,
  saveDecisionRule,
  saveSearch,
  showGroup,
} from '#source/application/people.ts';
import { groupPilotMetrics } from '#source/application/pilot.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { listFilterFrom, listQuery, pageNumberFrom } from '#source/contract/list-query.ts';
import { calendarDateOf } from '#source/domain/calendar.ts';
import { DecisionRule, DecisionSubject } from '#source/domain/decision.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { isFloorNumber, LotSource, PropertyKind } from '#source/domain/lot.ts';

const ACTIVITY_FEED_LENGTH = 20;
const routes: readonly Route<ApiHandler>[] = [
  { handler: groups, method: HttpMethod.GET, pattern: '/api/groups' },
  { handler: newGroup, method: HttpMethod.POST, pattern: '/api/groups' },
  { handler: groupLots, method: HttpMethod.GET, pattern: '/api/groups/:groupId' },
  { handler: board, method: HttpMethod.GET, pattern: '/api/groups/:groupId/board' },
  { handler: bids, method: HttpMethod.GET, pattern: '/api/groups/:groupId/bids' },
  { handler: settings, method: HttpMethod.GET, pattern: '/api/groups/:groupId/settings' },
  { handler: newMember, method: HttpMethod.POST, pattern: '/api/groups/:groupId/members' },
  { handler: search, method: HttpMethod.POST, pattern: '/api/groups/:groupId/search' },
  { handler: listSearches, method: HttpMethod.GET, pattern: '/api/groups/:groupId/searches' },
  {
    handler: listingReading,
    method: HttpMethod.POST,
    pattern: '/api/groups/:groupId/listing-readings',
  },
  { handler: newListSearch, method: HttpMethod.POST, pattern: '/api/groups/:groupId/searches' },
  {
    handler: listSearchRemoval,
    method: HttpMethod.POST,
    pattern: '/api/groups/:groupId/searches/:searchId/remove',
  },
  { handler: rule, method: HttpMethod.POST, pattern: '/api/groups/:groupId/rules' },
  {
    handler: assumptions,
    method: HttpMethod.POST,
    pattern: '/api/groups/:groupId/assumptions',
  },
  { handler: newLot, method: HttpMethod.POST, pattern: '/api/groups/:groupId/opportunities' },
  { handler: settle, method: HttpMethod.POST, pattern: '/api/groups/:groupId/settle' },
  { handler: importPart, method: HttpMethod.POST, pattern: '/api/groups/:groupId/import/parts' },
  { handler: finishImport, method: HttpMethod.POST, pattern: '/api/groups/:groupId/import/finish' },
];

export function groupRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function groups(context: ApiContext): Promise<Response> {
  const view: GroupsView = {
    groups: await groupsOf(context.ports, context.actor),
    person: context.actor,
  };
  return jsonResponse(view);
}

async function newGroup(context: ApiContext): Promise<Response> {
  const request = newGroupFrom(await jsonBody(context.request));
  const view: CreatedGroup = {
    group: await createGroup(context.ports, context.actor, request.name),
  };
  return jsonResponse(view, HttpStatus.CREATED);
}

async function groupLots(context: ApiContext): Promise<Response> {
  const groupId = parameter(context, 'groupId');
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const items = await listOpportunities(context.ports, context.actor, groupId);
  const filter = listFilterFrom(context.url.searchParams);
  const matches = sortedLots(filterOpportunities(items, filter), filter.order);
  const view: GroupLotsView = {
    digest: buildDigest(items, calendarDateOf(context.ports.clock())),
    feed: await activityFeed(context.ports, context.actor, groupId, ACTIVITY_FEED_LENGTH),
    group,
    importFileIds: await keptImportFileIds(context.ports, groupId),
    list: {
      filter,
      matchCount: matches.length,
      page: pageOf(matches, pageNumberFrom(context.url.searchParams)),
      ranges: listRanges(items),
      totalCount: items.length,
    },
  };
  return jsonResponse(view);
}

async function board(context: ApiContext): Promise<Response> {
  const groupId = parameter(context, 'groupId');
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const view: BoardView = {
    group,
    items: await listOpportunities(context.ports, context.actor, groupId),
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

async function newMember(context: ApiContext): Promise<Response> {
  const request = memberFrom(await jsonBody(context.request));
  await addGroupMember(context.ports, context.actor, parameter(context, 'groupId'), request.email);
  return jsonResponse(await settingsView(context));
}

async function search(context: ApiContext): Promise<Response> {
  const request = searchFrom(await jsonBody(context.request));
  await saveSearch(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
}

async function rule(context: ApiContext): Promise<Response> {
  const request = ruleFrom(await jsonBody(context.request));
  await saveDecisionRule(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
}

async function assumptions(context: ApiContext): Promise<Response> {
  const request = assumptionsFrom(await jsonBody(context.request));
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
  const request = newLotFrom(await jsonBody(context.request));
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
        kind: request.kind ?? PropertyKind.OTHER,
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
  return jsonResponse(view, HttpStatus.CREATED);
}

async function importPart(context: ApiContext): Promise<Response> {
  const part = listPartFrom(await context.request.text());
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
  const { rejectedRows, report } = finishedListFromJson(await jsonBody(context.request));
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
  return {
    details: await showGroup(context.ports, context.actor, groupId),
    metrics: await groupPilotMetrics(context.ports, context.actor, groupId),
  };
}

function assumptionsFrom(body: JsonBody): AssumptionsRequest {
  return {
    appraisalShareInBasisPoints: bodyInteger(body, 'appraisalShareInBasisPoints'),
    auctioneerCommissionInBasisPoints: bodyInteger(body, 'auctioneerCommissionInBasisPoints'),
    brokerageInBasisPoints: bodyInteger(body, 'brokerageInBasisPoints'),
    cityPrices: bodyObjects(body, 'cityPrices').map((price) => ({
      city: bodyText(price, 'city'),
      neighborhood: bodyText(price, 'neighborhood'),
      pricePerSquareMeterInCents: bodyInteger(price, 'pricePerSquareMeterInCents') ?? -1,
      state: bodyText(price, 'state'),
    })),
    condominiumFeePerMonthInCents: bodyInteger(body, 'condominiumFeePerMonthInCents'),
    deedAndRegistrationInCents: bodyInteger(body, 'deedAndRegistrationInCents'),
    documentsInCents: bodyInteger(body, 'documentsInCents'),
    evictionFeesInCents: bodyInteger(body, 'evictionFeesInCents'),
    evictionInCents: bodyInteger(body, 'evictionInCents'),
    incomeTaxInBasisPoints: bodyInteger(body, 'incomeTaxInBasisPoints'),
    legalAdvisoryInBasisPoints: bodyInteger(body, 'legalAdvisoryInBasisPoints'),
    monthsToSale: bodyInteger(body, 'monthsToSale'),
    municipalPropertyTaxPerMonthInCents: bodyInteger(body, 'municipalPropertyTaxPerMonthInCents'),
    propertyTransferTaxInBasisPoints: bodyInteger(body, 'propertyTransferTaxInBasisPoints'),
    renovationInCents: bodyInteger(body, 'renovationInCents'),
    renovationPerSquareMeterInCents: bodyInteger(body, 'renovationPerSquareMeterInCents'),
    targetReturnInBasisPoints: bodyInteger(body, 'targetReturnInBasisPoints'),
  };
}

async function listingReading(context: ApiContext): Promise<Response> {
  const body = await jsonBody(context.request);
  const view: ListingReadingView = await readListing(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    { link: bodyText(body, 'link'), text: bodyText(body, 'text') },
  );
  return jsonResponse(view);
}

async function listSearches(context: ApiContext): Promise<Response> {
  const stored = await listSearchesOf(context.ports, context.actor, parameter(context, 'groupId'));
  return jsonResponse(listSearchesView(stored));
}

async function newListSearch(context: ApiContext): Promise<Response> {
  const request = listSearchFrom(await jsonBody(context.request));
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

function listSearchFrom(body: JsonBody): ListSearchRequest {
  const filter = listFilterFrom(new URLSearchParams(bodyText(body, 'query')));
  return { name: bodyText(body, 'name'), query: listQuery(filter, 1).toString() };
}

function newGroupFrom(body: JsonBody): NewGroupRequest {
  return { name: bodyText(body, 'name') };
}

function memberFrom(body: JsonBody): MemberRequest {
  return { email: bodyText(body, 'email') };
}

function searchFrom(body: JsonBody): SearchRequest {
  return {
    cities: bodyTexts(body, 'cities').filter((city) => city.length > 0),
    kinds: bodyEnums(body, 'kinds', Object.values(PropertyKind)),
    maximumPriceInCents: bodyInteger(body, 'maximumPriceInCents'),
    minimumDiscountInBasisPoints: bodyInteger(body, 'minimumDiscountInBasisPoints'),
    saleTypes: bodyEnums(body, 'saleTypes', Object.values(SaleType)),
    states: bodyTexts(body, 'states').flatMap((state) =>
      state.length === 0 ? [] : [state.toUpperCase()],
    ),
  };
}

function newLotFrom(body: JsonBody): NewLotRequest {
  const state = bodyText(body, 'state').toUpperCase();
  if (!/^[A-Z]{2}$/u.test(state)) {
    throw new ValidationError(['state']);
  }
  const floorNumber = bodyInteger(body, 'floorNumber');
  if (floorNumber != null && !isFloorNumber(floorNumber)) {
    throw new ValidationError(['floor']);
  }
  return {
    address: bodyText(body, 'address'),
    appraisalValueInCents: bodyInteger(body, 'appraisalValueInCents'),
    bathroomCount: bodyInteger(body, 'bathroomCount'),
    bedroomCount: bodyInteger(body, 'bedroomCount'),
    city: bodyText(body, 'city'),
    description: bodyText(body, 'description'),
    floorNumber,
    kind: bodyEnum(body, 'kind', Object.values(PropertyKind)),
    link: bodyText(body, 'link'),
    neighborhood: bodyText(body, 'neighborhood'),
    parkingSpaceCount: bodyInteger(body, 'parkingSpaceCount'),
    priceInCents: bodyInteger(body, 'priceInCents'),
    privateAreaInSquareDecimeters: bodyInteger(body, 'privateAreaInSquareDecimeters'),
    recordNumber: bodyText(body, 'recordNumber').trim(),
    saleType: bodyEnum(body, 'saleType', Object.values(SaleType)),
    state,
    totalAreaInSquareDecimeters: bodyInteger(body, 'totalAreaInSquareDecimeters'),
  };
}

function ruleFrom(body: JsonBody): RuleRequest {
  const subject = bodyEnum(body, 'subject', Object.values(DecisionSubject));
  const decisionRule = bodyEnum(body, 'rule', Object.values(DecisionRule));
  if (subject == null || decisionRule == null) {
    throw new ValidationError(['rule']);
  }
  return { rule: decisionRule, subject };
}
