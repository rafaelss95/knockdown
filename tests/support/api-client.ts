import type { Ports } from '#source/application/ports.ts';
import type { CreatedGroup } from '#source/contract/api.ts';
import {
  developmentAuthentication,
  refuseEveryone,
} from '#source/adapters/access/authentication.ts';
import { handleRequest } from '#source/adapters/http/application-handler.ts';

const ORIGIN = 'http://localhost';
const OWNER_EMAIL = 'owner@example.test';

export function apiClient(ports: Ports, email: string | null = OWNER_EMAIL): ApiClient {
  const dependencies = {
    authenticate: email == null ? refuseEveryone() : developmentAuthentication(email),
    ports,
  };
  return {
    get: async (path) => handleRequest(new Request(`${ORIGIN}${path}`), dependencies),
    post: async (path, body, origin = ORIGIN) =>
      handleRequest(
        new Request(`${ORIGIN}${path}`, {
          body: typeof body === 'string' ? body : JSON.stringify(body),
          headers: { 'Content-Type': 'application/json', Origin: origin },
          method: 'POST',
        }),
        dependencies,
      ),
  };
}

export async function jsonOf<T>(pending: Promise<Response>): Promise<T> {
  const response = await pending;
  const body: T = await response.json();
  return body;
}

export async function newGroupPath(client: ApiClient): Promise<string> {
  const created = await jsonOf<CreatedGroup>(client.post('/api/groups', { name: 'Partners' }));
  return `/api/groups/${created.group.id}`;
}

export type ApiClient = {
  get: (path: string) => Promise<Response>;
  post: (path: string, body: unknown, origin?: string) => Promise<Response>;
};
