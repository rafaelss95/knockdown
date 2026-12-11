import { expect, test } from 'vitest';
import { apiRoutes } from '#source/adapters/http/api/api-handler.ts';
import { allEndpoints, endpoints, pathOf } from '#source/contract/endpoints.ts';

test('serves every endpoint of the contract and nothing outside it', () => {
  const served = apiRoutes().map((route) => `${route.method} ${route.pattern}`);
  const promised = allEndpoints().map((endpoint) => `${endpoint.method} ${endpoint.path}`);
  expect(served.toSorted()).toEqual(promised.toSorted());
  expect(new Set(promised).size).toBe(promised.length);
});

test('fills the parameters of a path', () => {
  expect(pathOf(endpoints.editBid, { bidId: 'b-1', opportunityId: 'o 1' })).toBe(
    '/api/opportunities/o%201/bids/b-1',
  );
  expect(pathOf(endpoints.groups, {})).toBe('/api/groups');
});
