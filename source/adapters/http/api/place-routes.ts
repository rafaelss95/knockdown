import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type { CitiesView, PostalAddressView } from '#source/contract/api';
import { parameter } from '#source/adapters/http/api/api-context';
import { jsonResponse } from '#source/adapters/http/responses';
import { route } from '#source/adapters/http/router';
import { postalAddress, stateCities } from '#source/application/places';
import { endpoints } from '#source/contract/endpoints';

export const placeRoutes = [
  route(endpoints.postalCode, address),
  route(endpoints.cities, cities),
] as const satisfies ReadonlyArray<Route<ApiHandler>>;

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
