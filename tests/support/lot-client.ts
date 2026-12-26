import { expect } from 'vitest';
import type { Ports } from '#source/application/ports';
import type { ApiClient } from '#tests/support/api-client';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { apiErrorSchema } from '#source/contract/api';
import { apiClient, jsonBody, newGroupPath, newHouse } from '#tests/support/api-client';
import { testPorts } from '#tests/support/ports';

export async function newLotPath(client: ApiClient, groupPath: string): Promise<string> {
  return `/api/opportunities/${await newHouse(client, groupPath)}`;
}

export async function lotClient(ports: Ports = testPorts()): Promise<LotClient> {
  const client = apiClient(ports);
  return { client, lotPath: await newLotPath(client, await newGroupPath(client)) };
}

export async function problemsOf(pending: Promise<Response>): Promise<ReadonlyArray<string>> {
  const response = await pending;
  expect(response.status).toBe(HttpResponseStatus.BAD_REQUEST);
  const body = await jsonBody(apiErrorSchema, response);
  return body.problems;
}

type LotClient = { client: ApiClient; lotPath: string };
