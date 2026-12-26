import { expect, test } from 'vitest';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { ApiProblem } from '#source/contract/api-problem';
import { apiClient, groupWithHouse } from '#tests/support/api-client';
import { testPorts } from '#tests/support/ports';

const OVERSIZED_LENGTH = 2_000_001;

test('refuses a request body past its size before it reads the whole body', async () => {
  const ports = testPorts();
  const { opportunityId } = await groupWithHouse(ports);
  const client = apiClient(ports);
  const response = await client.post(`/api/opportunities/${opportunityId}/lot`, {
    note: 'a'.repeat(OVERSIZED_LENGTH),
  });
  expect(response.status).toBe(HttpResponseStatus.BAD_REQUEST);
  await expect(response.json()).resolves.toStrictEqual({ problems: ['request-body'] });
});

test('answers a malformed path with a JSON not found', async () => {
  const response = await apiClient(testPorts()).get('/api/opportunities/%E0');
  expect(response.status).toBe(HttpResponseStatus.MISSING);
  await expect(response.json()).resolves.toStrictEqual({ problems: [ApiProblem.MISSING] });
});
