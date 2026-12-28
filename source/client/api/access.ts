import type { AccessEmailsView, MemberRequest } from '#source/contract/api';
import { callApi } from '#source/client/api/transport';
import { endpoints } from '#source/contract/endpoints';

export function allowEmail(request: MemberRequest): Promise<AccessEmailsView> {
  return callApi(endpoints.allowEmail, { body: request, parameters: {} });
}

export function blockEmail(request: MemberRequest): Promise<AccessEmailsView> {
  return callApi(endpoints.blockEmail, { body: request, parameters: {} });
}

export function loadAccessEmails(): Promise<AccessEmailsView> {
  return callApi(endpoints.accessEmails, { body: null, parameters: {} });
}
