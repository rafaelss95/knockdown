import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type {
  InvitationsView,
  JoinedGroupView,
  NotificationsView,
  PersonView,
} from '#source/contract/api';
import { parameter } from '#source/adapters/http/api/api-context';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { jsonResponse } from '#source/adapters/http/responses';
import { route } from '#source/adapters/http/router';
import {
  acceptInvitation,
  declineInvitation,
  myInvitations,
} from '#source/application/invitations';
import { notifications, readNotifications } from '#source/application/notifications';
import { renamePerson } from '#source/application/people';
import { endpoints } from '#source/contract/endpoints';
import { parseDisplayNameRequest } from '#source/contract/requests';

const routes: readonly Route<ApiHandler>[] = [
  route(endpoints.acceptInvitation, accept),
  route(endpoints.declineInvitation, decline),
  route(endpoints.myInvitations, invitations),
  route(endpoints.notifications, notificationList),
  route(endpoints.readNotifications, read),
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

async function notificationList(context: ApiContext): Promise<Response> {
  const view: NotificationsView = await notifications(context.ports, context.actor);
  return jsonResponse(view);
}

async function read(context: ApiContext): Promise<Response> {
  const view: NotificationsView = await readNotifications(context.ports, context.actor);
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
