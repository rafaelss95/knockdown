import { expect, test } from 'vitest';
import { loadCities, lookUpPostalCode } from '#source/client/api/places';
import { serveLocalWorker } from '#tests/client/local-worker';
import { SAMPLE_CITY } from '#tests/support/fake';
import { testPorts } from '#tests/support/ports';

test('asks the API for the postal code and the cities and gives up quietly when it fails', async () => {
  serveLocalWorker({
    ...testPorts(),
    places: {
      address: () =>
        Promise.resolve({ city: SAMPLE_CITY, neighborhood: '', state: 'TO', street: 'Rua A' }),
      cities: () => Promise.resolve([SAMPLE_CITY]),
    },
  });
  await expect(lookUpPostalCode('49000000')).resolves.toMatchObject({ city: SAMPLE_CITY });
  await expect(loadCities('TO')).resolves.toStrictEqual([SAMPLE_CITY]);
  await expect(lookUpPostalCode('4900')).resolves.toBeNull();
  await expect(loadCities('XX')).resolves.toStrictEqual([]);
});
