import type { PostalAddress } from '#source/domain/place.ts';
import { callApi } from '#source/client/api/transport.ts';
import { endpoints } from '#source/contract/endpoints.ts';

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
