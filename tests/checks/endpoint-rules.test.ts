import { join } from 'node:path';
import { expect, test } from 'vitest';
import { endpointProblems } from '#source/checks/endpoint-rules.ts';

const source = join('/repo', 'source');

test('keeps API paths in the endpoint table', () => {
  const endpoints = join(source, 'contract', 'endpoints.ts');
  expect(endpointProblems(endpoints, "groups: get()('/api/groups'),")).toEqual([]);
  const screen = join(source, 'client', 'features', 'lots', 'lots-screen.tsx');
  expect(endpointProblems(screen, 'const path = `/api/groups/` + groupId;')).toEqual([
    `${screen} writes an API path, which belongs in source/contract/endpoints.ts`,
  ]);
  expect(endpointProblems(screen, "const prefixes = ['/api/'];")).toEqual([]);
  expect(endpointProblems(join('/repo', 'tests', 'api.test.ts'), "get('/api/groups')")).toEqual([]);
  expect(endpointProblems(join(source, 'client', 'notes.md'), "'/api/groups'")).toEqual([]);
});

test('sends client calls through the transport', () => {
  const transport = join(source, 'client', 'api', 'transport.ts');
  expect(endpointProblems(transport, 'await fetch(path, options);')).toEqual([]);
  const panel = join(source, 'client', 'design-system', 'panel.tsx');
  expect(endpointProblems(panel, 'await fetch(path);')).toEqual([
    `${panel} calls fetch instead of callApi`,
  ]);
  const adapter = join(source, 'adapters', 'places', 'cities.ts');
  expect(endpointProblems(adapter, 'fetch(url, options)')).toEqual([]);
});

test('builds the Worker routes from the endpoints', () => {
  const routes = join(source, 'adapters', 'http', 'api', 'lot-routes.ts');
  expect(endpointProblems(routes, 'route(endpoints.lot, lot)')).toEqual([]);
  expect(endpointProblems(routes, "{ handler: lot, method: 'GET', pattern: '/x' }")).toEqual([
    `${routes} writes a route pattern instead of building it from an endpoint`,
  ]);
});
