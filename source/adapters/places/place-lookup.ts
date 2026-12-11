import type { PlaceLookup } from '#source/application/ports.ts';
import { loadCities } from '#source/adapters/places/cities.ts';
import { lookUpPostalCode } from '#source/adapters/places/postal-codes.ts';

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
