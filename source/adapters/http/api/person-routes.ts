import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context.ts';
import type { Route } from '#source/adapters/http/router.ts';
import type { DisplayNameRequest, PersonView } from '#source/contract/api.ts';
import { bodyText, jsonBody } from '#source/adapters/http/api/json-body.ts';
import { jsonResponse } from '#source/adapters/http/responses.ts';
import { route } from '#source/adapters/http/router.ts';
import { renamePerson } from '#source/application/people.ts';
import { endpoints } from '#source/contract/endpoints.ts';

const routes: readonly Route<ApiHandler>[] = [route(endpoints.renameMe, rename)];

export function personRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function rename(context: ApiContext): Promise<Response> {
  const body = await jsonBody(context.request);
  const request: DisplayNameRequest = { displayName: bodyText(body, 'displayName') };
  const view: PersonView = {
    person: await renamePerson(context.ports, context.actor, request.displayName),
  };
  return jsonResponse(view);
}
