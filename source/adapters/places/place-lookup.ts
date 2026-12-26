import type { PlaceLookup } from '#source/application/ports';
import { loadCities } from '#source/adapters/places/cities';
import { lookUpPostalCode } from '#source/adapters/places/postal-codes';

export function placeLookup(fetcher: typeof fetch): PlaceLookup {
  return {
    address: (postalCode) => lookUpPostalCode(postalCode, fetcher),
    cities: (state) => loadCities(state, fetcher),
  };
}
