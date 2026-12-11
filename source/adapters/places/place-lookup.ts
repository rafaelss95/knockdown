import type { PlaceLookup } from '#source/application/ports';
import { loadCities } from '#source/adapters/places/cities';
import { lookUpPostalCode } from '#source/adapters/places/postal-codes';

export function placeLookup(fetcher: typeof fetch): PlaceLookup {
  return {
    address: async (postalCode) =>
      lookUpPostalCode(postalCode, async (url, options) => fetcher(url, options)),
    cities: async (state) => loadCities(state, async (url, options) => fetcher(url, options)),
  };
}

export function unreachablePlaces(): PlaceLookup {
  return { address: async () => null, cities: async () => [] };
}
