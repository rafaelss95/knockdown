import type { PlaceLookup } from '#source/application/ports';
import { loadCities } from '#source/adapters/places/cities';
import { lookUpPostalCode } from '#source/adapters/places/postal-codes';

export function placeLookup(fetcher: typeof fetch): PlaceLookup {
  return {
    address: async (postalCode) => lookUpPostalCode(postalCode, fetcher),
    cities: async (state) => loadCities(state, fetcher),
  };
}
