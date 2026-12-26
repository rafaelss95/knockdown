import type {
  AccountDeletionRequest,
  AccountDeletionView,
  DisplayNameRequest,
  NotificationsView,
  PersonView,
} from '#source/contract/api';
import { callApi } from '#source/client/api/transport';
import { endpoints } from '#source/contract/endpoints';
import { notificationQuery } from '#source/contract/notification-query';

export function deleteAccount(request: AccountDeletionRequest): Promise<AccountDeletionView> {
  return callApi(endpoints.deleteAccount, { body: request, parameters: {} });
}

export function loadAccountDeletion(): Promise<AccountDeletionView> {
  return callApi(endpoints.accountDeletion, { body: null, parameters: {} });
}

export function renameMe(request: DisplayNameRequest): Promise<PersonView> {
  return callApi(endpoints.renameMe, { body: request, parameters: {} });
}

export function loadNotifications(beforeNumber: number | null = null): Promise<NotificationsView> {
  return callApi(endpoints.notifications, {
    body: null,
    parameters: {},
    query: beforeNumber == null ? undefined : notificationQuery(beforeNumber),
  });
}

export function readNotification(activityNumber: number): Promise<NotificationsView> {
  return callApi(endpoints.readNotification, {
    body: {},
    parameters: { activityNumber: String(activityNumber) },
  });
}

export function unreadNotification(activityNumber: number): Promise<NotificationsView> {
  return callApi(endpoints.unreadNotification, {
    body: {},
    parameters: { activityNumber: String(activityNumber) },
  });
}

export function readNotifications(): Promise<NotificationsView> {
  return callApi(endpoints.readNotifications, { body: {}, parameters: {} });
}
