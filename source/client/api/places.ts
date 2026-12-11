import type { CitiesView, PostalAddressView } from '#source/contract/api.ts';
import type { PostalAddress } from '#source/domain/place.ts';
import { getJson } from '#source/client/api/transport.ts';

export async function lookUpPostalCode(digits: string): Promise<PostalAddress | null> {
  try {
    const view = await getJson<PostalAddressView>(`/api/postal-codes/${digits}`);
    return view.address;
  } catch {
    return null;
  }
}

export async function loadCities(state: string): Promise<readonly string[]> {
  try {
    const view = await getJson<CitiesView>(`/api/states/${state}/cities`);
    return view.cities;
  } catch {
    return [];
  }
}
