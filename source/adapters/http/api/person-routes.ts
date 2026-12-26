import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type {
  AccountDeletionView,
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
import {
  markNotification,
  notifications,
  readNotifications,
} from '#source/application/notifications';
import { accountDeletion, deleteAccount, renamePerson } from '#source/application/people';
import { endpoints } from '#source/contract/endpoints';
import { beforeNumberFrom } from '#source/contract/notification-query';
import { parseAccountDeletionRequest, parseDisplayNameRequest } from '#source/contract/requests';

export const personRoutes = [
  route(endpoints.acceptInvitation, accept),
  route(endpoints.accountDeletion, deletion),
  route(endpoints.declineInvitation, decline),
  route(endpoints.deleteAccount, remove),
  route(endpoints.myInvitations, invitations),
  route(endpoints.notifications, notificationList),
  route(endpoints.readNotification, readOne),
  route(endpoints.readNotifications, read),
  route(endpoints.renameMe, rename),
  route(endpoints.unreadNotification, unreadOne),
] as const satisfies ReadonlyArray<Route<ApiHandler>>;

async function deletion(context: ApiContext): Promise<Response> {
  const view: AccountDeletionView = await accountDeletion(context.ports, context.actor);
  return jsonResponse(view);
}

async function remove(context: ApiContext): Promise<Response> {
  const request = parseAccountDeletionRequest(await jsonValue(context.request));
  const view: AccountDeletionView = await deleteAccount(
    context.ports,
    context.actor,
    request.keptName,
  );
  return jsonResponse(view);
}

async function rename(context: ApiContext): Promise<Response> {
  const request = parseDisplayNameRequest(await jsonValue(context.request));
  const view: PersonView = {
    person: await renamePerson(context.ports, context.actor, request.displayName),
  };
  return jsonResponse(view);
}

async function notificationList(context: ApiContext): Promise<Response> {
  const view: NotificationsView = await notifications(
    context.ports,
    context.actor,
    beforeNumberFrom(context.url.searchParams),
  );
  return jsonResponse(view);
}

async function read(context: ApiContext): Promise<Response> {
  const view: NotificationsView = await readNotifications(context.ports, context.actor);
  return jsonResponse(view);
}

function readOne(context: ApiContext): Promise<Response> {
  return markOne(context, true);
}

function unreadOne(context: ApiContext): Promise<Response> {
  return markOne(context, false);
}

async function markOne(context: ApiContext, isRead: boolean): Promise<Response> {
  const activityNumber = numberOrNull(parameter(context, 'activityNumber')) ?? -1;
  const view: NotificationsView = await markNotification(
    context.ports,
    context.actor,
    Number.isSafeInteger(activityNumber) ? activityNumber : -1,
    isRead,
  );
  return jsonResponse(view);
}

async function invitations(context: ApiContext): Promise<Response> {
  const view: InvitationsView = { invitations: await myInvitations(context.ports, context.actor) };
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
  const view: InvitationsView = { invitations: await myInvitations(context.ports, context.actor) };
  return jsonResponse(view);
}
