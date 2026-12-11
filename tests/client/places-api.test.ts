import { expect, test } from 'vitest';
import { loadCities, lookUpPostalCode } from '#source/client/api/places.ts';
import { serveLocalWorker } from '#tests/client/local-worker.tsx';
import { testPorts } from '#tests/support/ports.ts';

test('asks the API for the CEP and the cities and gives up quietly when it fails', async () => {
  serveLocalWorker({
    ...testPorts(),
    places: {
      address: async () => ({ city: 'Aracaju', neighborhood: '', state: 'SE', street: 'Rua A' }),
      cities: async () => ['Aracaju'],
    },
  });
  await expect(lookUpPostalCode('49000000')).resolves.toMatchObject({ city: 'Aracaju' });
  await expect(loadCities('SE')).resolves.toEqual(['Aracaju']);
  await expect(lookUpPostalCode('4900')).resolves.toBeNull();
  await expect(loadCities('XX')).resolves.toEqual([]);
});
