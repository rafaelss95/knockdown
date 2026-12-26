import { expect, test } from 'vitest';
import type { Database } from '#source/adapters/database/database';
import type { ApiClient } from '#tests/support/api-client';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { endpoints, HttpMethod } from '#source/contract/endpoints';
import { GroupSettingsProblem } from '#source/domain/group';
import { apiClient, groupWithHouse, joinGroup } from '#tests/support/api-client';
import { testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const OUTSIDER_EMAIL = 'outsider@example.test';
const PARTNER_EMAIL = 'partner@example.test';
const UNKNOWN_IDENTIFIER = 'unknown';
const SCOPED_PATH_PATTERN = /:(?:groupId|opportunityId)/u;
const adminRequests = [
  { body: { name: 'Novo nome' }, path: 'name' },
  { body: { email: 'friend@example.test' }, path: 'invitations' },
  { body: {}, path: 'assumptions' },
  { body: { role: 'admin' }, path: 'members/:personId/role' },
  { body: {}, path: 'members/:personId/remove' },
  { body: { rule: 'everyone', subject: 'enter-auction' }, path: 'rules' },
] as const;

test('answers not found to a person outside the group on every group and lot endpoint, and changes nothing', async () => {
  const database = sqliteDatabase();
  const ports = testPorts(database);
  const { groupId, opportunityId } = await groupWithHouse(ports);
  const outsider = apiClient(ports, OUTSIDER_EMAIL);
  await outsider.get('/api/groups');
  const before = await snapshotOf(database);
  const answered: string[] = [];
  const hidden: string[] = [];
  const scoped = Object.values(endpoints).filter((endpoint) =>
    SCOPED_PATH_PATTERN.test(endpoint.path),
  );
  for (const endpoint of scoped) {
    const path = endpoint.path
      .replace(':groupId', groupId)
      .replace(':opportunityId', opportunityId)
      .replaceAll(/:\w+/gu, UNKNOWN_IDENTIFIER);
    const response = await requested(outsider, endpoint.method, path);
    answered.push(`${endpoint.method} ${endpoint.path} ${String(response.status)}`);
    hidden.push(`${endpoint.method} ${endpoint.path} ${String(HttpResponseStatus.MISSING)}`);
  }
  expect(answered).toStrictEqual(hidden);
  await expect(snapshotOf(database)).resolves.toStrictEqual(before);
});

test('refuses the admin settings to a partner', async () => {
  const ports = testPorts();
  const { groupId } = await groupWithHouse(ports);
  const groupPath = `/api/groups/${groupId}`;
  await joinGroup(ports, groupPath, PARTNER_EMAIL);
  const partner = apiClient(ports, PARTNER_EMAIL);
  const [owner] = await ports.groups.members(groupId);
  for (const request of adminRequests) {
    const response = await partner.post(
      `${groupPath}/${request.path.replace(':personId', required(owner?.id))}`,
      request.body,
    );
    const body: unknown = await response.json();
    expect({ body, path: request.path }).toStrictEqual({
      body: { problems: [GroupSettingsProblem.ADMIN_ONLY] },
      path: request.path,
    });
  }
});

function requested(client: ApiClient, method: HttpMethod, path: string): Promise<Response> {
  switch (method) {
    case HttpMethod.GET:
      return client.get(path);
    case HttpMethod.POST:
      return client.post(path, {});
  }
}

async function snapshotOf(database: Database): Promise<string> {
  const { results: tables } = await database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .all();
  const rows: string[] = [];
  for (const table of tables) {
    const { results } = await database.prepare(`SELECT * FROM ${String(table.name)}`).all();
    rows.push(JSON.stringify(results));
  }
  return rows.join('\n');
}
