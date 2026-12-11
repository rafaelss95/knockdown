import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context.ts';
import type { Route } from '#source/adapters/http/router.ts';
import type { InvitationsView, JoinedGroupView, PersonView } from '#source/contract/api.ts';
import { parameter } from '#source/adapters/http/api/api-context.ts';
import { jsonValue } from '#source/adapters/http/api/json-body.ts';
import { jsonResponse } from '#source/adapters/http/responses.ts';
import { route } from '#source/adapters/http/router.ts';
import {
  acceptInvitation,
  declineInvitation,
  myInvitations,
} from '#source/application/invitations.ts';
import { renamePerson } from '#source/application/people.ts';
import { endpoints } from '#source/contract/endpoints.ts';
import { parseDisplayNameRequest } from '#source/contract/requests.ts';

const routes: readonly Route<ApiHandler>[] = [
  route(endpoints.acceptInvitation, accept),
  route(endpoints.declineInvitation, decline),
  route(endpoints.myInvitations, invitations),
  route(endpoints.renameMe, rename),
];

export function personRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function rename(context: ApiContext): Promise<Response> {
  const request = parseDisplayNameRequest(await jsonValue(context.request));
  const view: PersonView = {
    person: await renamePerson(context.ports, context.actor, request.displayName),
  };
  return jsonResponse(view);
}

async function invitations(context: ApiContext): Promise<Response> {
  const view: InvitationsView = {
    invitations: await myInvitations(context.ports, context.actor),
  };
  return jsonResponse(view);
}

async function accept(context: ApiContext): Promise<Response> {
  const view: JoinedGroupView = await acceptInvitation(
    context.ports,
    context.actor,
    parameter(context, 'invitationId'),
  );
  return jsonResponse(view);
}

async function decline(context: ApiContext): Promise<Response> {
  await declineInvitation(context.ports, context.actor, parameter(context, 'invitationId'));
  const view: InvitationsView = {
    invitations: await myInvitations(context.ports, context.actor),
  };
  return jsonResponse(view);
}
