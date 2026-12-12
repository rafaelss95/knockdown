import type { PostalAddress } from '#source/domain/place';
import { callApi } from '#source/client/api/transport';
import { endpoints } from '#source/contract/endpoints';

export async function lookUpPostalCode(digits: string): Promise<PostalAddress | null> {
  try {
    const view = await callApi(endpoints.postalCode, {
      body: null,
      parameters: { postalCode: digits },
    });
    return view.address;
  } catch {
    return null;
  }
}

export async function loadCities(state: string): Promise<readonly string[]> {
  try {
    const view = await callApi(endpoints.cities, { body: null, parameters: { state } });
    return view.cities;
  } catch {
    return [];
  }
}

export async function loadNeighborhoods(
  groupId: string,
  place: NeighborhoodPlace,
): Promise<readonly string[]> {
  try {
    const view = await callApi(endpoints.neighborhoods, {
      body: null,
      parameters: { city: place.city, groupId, state: place.state },
    });
    return view.neighborhoods;
  } catch {
    return [];
  }
}

type NeighborhoodPlace = { readonly city: string; readonly state: string };
