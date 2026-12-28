import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type { AccessEmailsView } from '#source/contract/api';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { jsonResponse } from '#source/adapters/http/responses';
import { route } from '#source/adapters/http/router';
import { accessEmails, allowEmail, blockEmail } from '#source/application/access-emails';
import { endpoints } from '#source/contract/endpoints';
import { parseMemberRequest } from '#source/contract/requests';

export const accessRoutes = [
  route(endpoints.accessEmails, list),
  route(endpoints.allowEmail, allow),
  route(endpoints.blockEmail, block),
] as const satisfies ReadonlyArray<Route<ApiHandler>>;

async function list(context: ApiContext): Promise<Response> {
  const view: AccessEmailsView = await accessEmails(context.ports, context.actor);
  return jsonResponse(view);
}

async function allow(context: ApiContext): Promise<Response> {
  const { email } = parseMemberRequest(await jsonValue(context.request));
  const view: AccessEmailsView = await allowEmail(context.ports, context.actor, email);
  return jsonResponse(view);
}

async function block(context: ApiContext): Promise<Response> {
  const { email } = parseMemberRequest(await jsonValue(context.request));
  const view: AccessEmailsView = await blockEmail(context.ports, context.actor, email);
  return jsonResponse(view);
}
