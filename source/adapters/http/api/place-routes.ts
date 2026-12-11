import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context.ts';
import type { Route } from '#source/adapters/http/router.ts';
import type { CitiesView, PostalAddressView } from '#source/contract/api.ts';
import { parameter } from '#source/adapters/http/api/api-context.ts';
import { jsonResponse } from '#source/adapters/http/responses.ts';
import { HttpMethod } from '#source/adapters/http/router.ts';
import { postalAddress, stateCities } from '#source/application/places.ts';

const routes: readonly Route<ApiHandler>[] = [
  { handler: address, method: HttpMethod.GET, pattern: '/api/postal-codes/:postalCode' },
  { handler: cities, method: HttpMethod.GET, pattern: '/api/states/:state/cities' },
];

export function placeRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function address(context: ApiContext): Promise<Response> {
  const view: PostalAddressView = {
    address: await postalAddress(context.ports, parameter(context, 'postalCode')),
  };
  return jsonResponse(view);
}

async function cities(context: ApiContext): Promise<Response> {
  const view: CitiesView = {
    cities: await stateCities(context.ports, parameter(context, 'state')),
  };
  return jsonResponse(view);
}
