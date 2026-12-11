import type { DisplayNameRequest, NotificationsView, PersonView } from '#source/contract/api';
import { callApi } from '#source/client/api/transport';
import { endpoints } from '#source/contract/endpoints';

export async function renameMe(request: DisplayNameRequest): Promise<PersonView> {
  return callApi(endpoints.renameMe, { body: request, parameters: {} });
}

export async function loadNotifications(): Promise<NotificationsView> {
  return callApi(endpoints.notifications, { body: null, parameters: {} });
}

export async function readNotification(activityNumber: number): Promise<NotificationsView> {
  return callApi(endpoints.readNotification, {
    body: {},
    parameters: { activityNumber: String(activityNumber) },
  });
}

export async function unreadNotification(activityNumber: number): Promise<NotificationsView> {
  return callApi(endpoints.unreadNotification, {
    body: {},
    parameters: { activityNumber: String(activityNumber) },
  });
}

export async function readNotifications(): Promise<NotificationsView> {
  return callApi(endpoints.readNotifications, { body: {}, parameters: {} });
}
