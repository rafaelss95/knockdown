import { expect, test } from 'vitest';
import { apiRoutes } from '#source/adapters/http/api/api-handler';
import { endpoints } from '#source/contract/endpoints';

test('serves every endpoint of the contract and nothing outside it', () => {
  const served = apiRoutes.map((route) => `${route.method} ${route.pattern}`);
  const promised = Object.values(endpoints).map(
    (endpoint) => `${endpoint.method} ${endpoint.path}`,
  );
  expect(served.toSorted()).toStrictEqual(promised.toSorted());
  expect(new Set(promised).size).toBe(promised.length);
});
