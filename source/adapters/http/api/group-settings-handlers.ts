import type { ApiContext } from '#source/adapters/http/api/api-context';
import type { SettingsView } from '#source/contract/api';
import { parameter } from '#source/adapters/http/api/api-context';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { jsonResponse } from '#source/adapters/http/responses';
import { isGroupAdmin } from '#source/application/access';
import {
  cancelInvitation,
  groupInvitations,
  inviteMember,
  resendInvitation,
} from '#source/application/invitations';
import { assumedLotCount } from '#source/application/lot-records';
import {
  changeMemberRole,
  removeMember,
  renameGroup,
  saveAssumptions,
  saveDecisionRule,
  saveSearch,
  showGroup,
} from '#source/application/people';
import { groupPilotMetrics } from '#source/application/pilot';
import { groupDecisions } from '#source/application/votes';
import {
  parseAssumptionsRequest,
  parseMemberRequest,
  parseNewGroupRequest,
  parseRoleRequest,
  parseRuleRequest,
  parseSearchRequest,
} from '#source/contract/requests';

export async function settings(context: ApiContext): Promise<Response> {
  return jsonResponse(await settingsView(context));
}

export async function invite(context: ApiContext): Promise<Response> {
  const request = parseMemberRequest(await jsonValue(context.request));
  await inviteMember(context.ports, context.actor, parameter(context, 'groupId'), request.email);
  return jsonResponse(await settingsView(context));
}

export async function resendInvite(context: ApiContext): Promise<Response> {
  await resendInvitation(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'invitationId'),
  );
  return jsonResponse(await settingsView(context));
}

export async function cancelInvite(context: ApiContext): Promise<Response> {
  await cancelInvitation(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'invitationId'),
  );
  return jsonResponse(await settingsView(context));
}

export async function search(context: ApiContext): Promise<Response> {
  const request = parseSearchRequest(await jsonValue(context.request));
  await saveSearch(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
}

export async function role(context: ApiContext): Promise<Response> {
  const request = parseRoleRequest(await jsonValue(context.request));
  await changeMemberRole(context.ports, context.actor, parameter(context, 'groupId'), {
    personId: parameter(context, 'personId'),
    role: request.role,
  });
  return jsonResponse(await settingsView(context));
}

export async function removal(context: ApiContext): Promise<Response> {
  await removeMember(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'personId'),
  );
  return jsonResponse(await settingsView(context));
}

export async function rename(context: ApiContext): Promise<Response> {
  const request = parseNewGroupRequest(await jsonValue(context.request));
  await renameGroup(context.ports, context.actor, parameter(context, 'groupId'), request.name);
  return jsonResponse(await settingsView(context));
}

export async function rule(context: ApiContext): Promise<Response> {
  const request = parseRuleRequest(await jsonValue(context.request));
  await saveDecisionRule(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
}

export async function assumptions(context: ApiContext): Promise<Response> {
  const request = parseAssumptionsRequest(await jsonValue(context.request));
  await saveAssumptions(context.ports, context.actor, parameter(context, 'groupId'), request);
  return jsonResponse(await settingsView(context));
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
