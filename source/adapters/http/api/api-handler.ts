import type { ApiHandler } from '#source/adapters/http/api/api-context.ts';
import type { Route } from '#source/adapters/http/router.ts';
import type { Ports } from '#source/application/ports.ts';
import type { ApiError } from '#source/contract/api.ts';
import { groupRoutes } from '#source/adapters/http/api/group-routes.ts';
import { importFileRoutes } from '#source/adapters/http/api/import-file-routes.ts';
import { lotRoutes } from '#source/adapters/http/api/lot-routes.ts';
import { personRoutes } from '#source/adapters/http/api/person-routes.ts';
import { placeRoutes } from '#source/adapters/http/api/place-routes.ts';
import { HttpStatus, jsonResponse } from '#source/adapters/http/responses.ts';
import { matchRoute } from '#source/adapters/http/router.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import { signIn } from '#source/application/people.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { ApiProblem } from '#source/contract/api.ts';
import { HttpMethod } from '#source/contract/endpoints.ts';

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
    return problemResponse(HttpStatus.UNAUTHORIZED, [ApiProblem.SIGNED_OUT]);
  }
  if (request.method === HttpMethod.POST && request.headers.get('Origin') !== url.origin) {
    return problemResponse(HttpStatus.FORBIDDEN, [ApiProblem.CROSS_ORIGIN]);
  }
  const match = matchRoute(routes, request.method, url.pathname);
  if (match == null) {
    return problemResponse(HttpStatus.MISSING, [ApiProblem.MISSING]);
  }
  try {
    const actor = await signIn(ports, email);
    return await match.handler({ actor, parameters: match.parameters, ports, request, url });
  } catch (error) {
    if (error instanceof AbsentResourceError) {
      return problemResponse(HttpStatus.MISSING, [ApiProblem.MISSING]);
    }
    if (error instanceof ValidationError) {
      return problemResponse(HttpStatus.BAD_REQUEST, error.problems);
    }
    console.error(error);
    return problemResponse(HttpStatus.SERVER_ERROR, [ApiProblem.FAILED]);
  }
}

function problemResponse(status: HttpStatus, problems: readonly string[]): Response {
  const body: ApiError = { problems };
  return jsonResponse(body, status);
}
