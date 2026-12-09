import type { ApiContext, ApiHandler } from "#source/adapters/http/api/api-context.ts";
import type { JsonBody } from "#source/adapters/http/api/json-body.ts";
import type { Route } from "#source/adapters/http/router.ts";
import type {
  BidsView,
  BoardView,
  CreatedGroup,
  GroupLotsView,
  GroupsView,
  MemberRequest,
  NewGroupRequest,
  RuleRequest,
  SearchRequest,
  SettingsView,
} from "#source/contract/api.ts";
import { parameter } from "#source/adapters/http/api/api-context.ts";
import {
  bodyEnum,
  bodyEnums,
  bodyInteger,
  bodyText,
  bodyTexts,
  jsonBody,
} from "#source/adapters/http/api/json-body.ts";
import { listFilterFrom, pageNumberFrom } from "#source/adapters/http/list-query.ts";
import { HttpStatus, jsonResponse } from "#source/adapters/http/responses.ts";
import { HttpMethod } from "#source/adapters/http/router.ts";
import { groupBids } from "#source/application/bids.ts";
import { activityFeed } from "#source/application/board-moves.ts";
import { filterOpportunities, pageOf } from "#source/application/list-filter.ts";
import { listOpportunities } from "#source/application/opportunities.ts";
import {
  addGroupMember,
  createGroup,
  groupsOf,
  saveDecisionRule,
  saveSearch,
  showGroup,
} from "#source/application/people.ts";
import { groupPilotMetrics } from "#source/application/pilot.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { DecisionRule, DecisionSubject } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";

const ACTIVITY_FEED_LENGTH = 20;
const routes: readonly Route<ApiHandler>[] = [
  { handler: groups, method: HttpMethod.GET, pattern: "/api/groups" },
  { handler: newGroup, method: HttpMethod.POST, pattern: "/api/groups" },
  { handler: groupLots, method: HttpMethod.GET, pattern: "/api/groups/:groupId" },
  { handler: board, method: HttpMethod.GET, pattern: "/api/groups/:groupId/board" },
  { handler: bids, method: HttpMethod.GET, pattern: "/api/groups/:groupId/bids" },
  { handler: settings, method: HttpMethod.GET, pattern: "/api/groups/:groupId/settings" },
  { handler: newMember, method: HttpMethod.POST, pattern: "/api/groups/:groupId/members" },
  { handler: search, method: HttpMethod.POST, pattern: "/api/groups/:groupId/search" },
  { handler: rule, method: HttpMethod.POST, pattern: "/api/groups/:groupId/rules" },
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
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const items = await listOpportunities(context.ports, context.actor, groupId);
  const filter = listFilterFrom(context.url);
  const matches = filterOpportunities(items, filter);
  const view: GroupLotsView = {
    feed: await activityFeed(context.ports, context.actor, groupId, ACTIVITY_FEED_LENGTH),
    group,
    list: {
      filter,
      matchCount: matches.length,
      page: pageOf(matches, pageNumberFrom(context.url)),
      totalCount: items.length,
    },
  };
  return jsonResponse(view);
}

async function board(context: ApiContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const view: BoardView = {
    group,
    items: await listOpportunities(context.ports, context.actor, groupId),
  };
  return jsonResponse(view);
}

async function bids(context: ApiContext): Promise<Response> {
  const view: BidsView = {
    bids: await groupBids(context.ports, context.actor, parameter(context, "groupId")),
  };
  return jsonResponse(view);
}

async function settings(context: ApiContext): Promise<Response> {
  return jsonResponse(await settingsView(context));
}

async function newMember(context: ApiContext): Promise<Response> {
  const request = memberFrom(await jsonBody(context.request));
  await addGroupMember(context.ports, context.actor, parameter(context, "groupId"), request.email);
  return jsonResponse(await settingsView(context));
}

async function search(context: ApiContext): Promise<Response> {
  const request = searchFrom(await jsonBody(context.request));
  await saveSearch(context.ports, context.actor, parameter(context, "groupId"), request);
  return jsonResponse(await settingsView(context));
}

async function rule(context: ApiContext): Promise<Response> {
  const request = ruleFrom(await jsonBody(context.request));
  await saveDecisionRule(context.ports, context.actor, parameter(context, "groupId"), request);
  return jsonResponse(await settingsView(context));
}

async function settingsView(context: ApiContext): Promise<SettingsView> {
  const groupId = parameter(context, "groupId");
  return {
    details: await showGroup(context.ports, context.actor, groupId),
    metrics: await groupPilotMetrics(context.ports, context.actor, groupId),
  };
}

function newGroupFrom(body: JsonBody): NewGroupRequest {
  return { name: bodyText(body, "name") };
}

function memberFrom(body: JsonBody): MemberRequest {
  return { email: bodyText(body, "email") };
}

function searchFrom(body: JsonBody): SearchRequest {
  return {
    cities: bodyTexts(body, "cities").filter((city) => city.length > 0),
    kinds: bodyEnums(body, "kinds", Object.values(PropertyKind)),
    maximumPriceInCents: bodyInteger(body, "maximumPriceInCents"),
    minimumDiscountInBasisPoints: bodyInteger(body, "minimumDiscountInBasisPoints"),
    saleTypes: bodyEnums(body, "saleTypes", Object.values(SaleType)),
    states: bodyTexts(body, "states").flatMap((state) =>
      state.length === 0 ? [] : [state.toUpperCase()],
    ),
  };
}

function ruleFrom(body: JsonBody): RuleRequest {
  const subject = bodyEnum(body, "subject", Object.values(DecisionSubject));
  const decisionRule = bodyEnum(body, "rule", Object.values(DecisionRule));
  if (subject == null || decisionRule == null) {
    throw new ValidationError(["rule"]);
  }
  return { rule: decisionRule, subject };
}
