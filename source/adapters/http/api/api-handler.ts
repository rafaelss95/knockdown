import type { ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type { Ports } from '#source/application/ports';
import type { ApiError } from '#source/contract/api';
import { groupRoutes } from '#source/adapters/http/api/group-routes';
import { importFileRoutes } from '#source/adapters/http/api/import-file-routes';
import { lotRoutes } from '#source/adapters/http/api/lot-routes';
import { personRoutes } from '#source/adapters/http/api/person-routes';
import { placeRoutes } from '#source/adapters/http/api/place-routes';
import { HttpResponseStatus, jsonResponse } from '#source/adapters/http/responses';
import { matchRoute } from '#source/adapters/http/router';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireGroup, requireOpportunity } from '#source/application/access';
import { signIn } from '#source/application/people';
import { readCachedPorts } from '#source/application/read-cache';
import { ValidationError } from '#source/application/validation-error';
import { ApiProblem } from '#source/contract/api-problem';
import { HttpMethod } from '#source/contract/endpoints';
import { memberNamed } from '#source/domain/enum-member';

const routes: readonly Route<ApiHandler>[] = [
  groupRoutes(),
  importFileRoutes(),
  lotRoutes(),
  personRoutes(),
  placeRoutes(),
].flat();

export function apiRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

export async function handleApiRequest(
  request: Request,
  url: URL,
  email: string | null,
  ports: Ports,
): Promise<Response> {
  if (email == null) {
    return problemResponse(HttpResponseStatus.UNAUTHORIZED, [ApiProblem.SIGNED_OUT]);
  }
  const method = memberNamed(Object.values(HttpMethod), request.method);
  if (method === HttpMethod.POST && request.headers.get('Origin') !== url.origin) {
    return problemResponse(HttpResponseStatus.FORBIDDEN, [ApiProblem.CROSS_ORIGIN]);
  }
  const match = matchRoute(routes, method, url.pathname);
  if (match == null) {
    return problemResponse(HttpResponseStatus.MISSING, [ApiProblem.MISSING]);
  }
  try {
    const cachedPorts = readCachedPorts(ports);
    const { opportunityId } = match.parameters;
    const [actor] = await Promise.all([
      signIn(cachedPorts, email),
      opportunityId == null ? null : cachedPorts.opportunities.find(opportunityId),
    ]);
    await requireScope(cachedPorts, actor.id, match.parameters);
    return await match.handler({
      actor,
      parameters: match.parameters,
      ports: cachedPorts,
      request,
      url,
    });
  } catch (error) {
    if (error instanceof AbsentResourceError) {
      return problemResponse(HttpResponseStatus.MISSING, [ApiProblem.MISSING]);
    }
    if (error instanceof ValidationError) {
      return problemResponse(HttpResponseStatus.BAD_REQUEST, error.problems);
    }
    console.error(error);
    return problemResponse(HttpResponseStatus.SERVER_ERROR, [ApiProblem.FAILED]);
  }
}

async function requireScope(
  ports: Ports,
  personId: string,
  parameters: Readonly<Record<string, string>>,
): Promise<void> {
  const { groupId, opportunityId } = parameters;
  if (groupId != null) {
    await requireGroup(ports, personId, groupId);
  }
  if (opportunityId != null) {
    await requireOpportunity(ports, personId, opportunityId);
  }
}

export function outOfServiceResponse(): Response {
  return problemResponse(HttpResponseStatus.OUT_OF_SERVICE, [ApiProblem.FAILED]);
}

function problemResponse(
  responseStatus: HttpResponseStatus,
  problems: readonly string[],
): Response {
  const body: ApiError = { problems };
  return jsonResponse(body, responseStatus);
}
