import type { Ports } from '#source/application/ports';
import type { AnswerSchema } from '#source/contract/endpoints';
import { developmentAuthentication, refuseEveryone } from '#source/adapters/access/authentication';
import { handleRequest } from '#source/adapters/http/application-handler';
import {
  createdGroupSchema,
  createdLotSchema,
  invitationsViewSchema,
} from '#source/contract/answer-schemas';
import { answerFrom } from '#source/contract/answers';
import { sampleCity, sampleGroupName, sampleStreetAddress } from '#tests/support/fake';

const ORIGIN = 'http://localhost';
const OWNER_EMAIL = 'owner@example.test';
const HOUSE_PRICE_IN_CENTS = 9_000_000;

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

export async function jsonOf<T>(answer: AnswerSchema<T>, pending: Promise<Response>): Promise<T> {
  return jsonBody(answer, await pending);
}

export async function jsonBody<T>(answer: AnswerSchema<T>, response: Response): Promise<T> {
  const body: unknown = await response.json();
  return answerFrom(answer, body);
}

export async function newGroupPath(client: ApiClient): Promise<string> {
  const created = await jsonOf(
    createdGroupSchema,
    client.post('/api/groups', { name: sampleGroupName }),
  );
  return `/api/groups/${created.group.id}`;
}

export async function newHouse(client: ApiClient, groupPath: string): Promise<string> {
  const created = await jsonOf(
    createdLotSchema,
    client.post(`${groupPath}/opportunities`, {
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'house',
      priceInCents: HOUSE_PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  return created.opportunity.id;
}

export async function groupWithHouse(ports: Ports): Promise<GroupWithHouse> {
  const client = apiClient(ports);
  const groupPath = await newGroupPath(client);
  return {
    groupId: groupPath.replace('/api/groups/', ''),
    opportunityId: await newHouse(client, groupPath),
  };
}

export async function joinGroup(ports: Ports, groupPath: string, email: string): Promise<void> {
  const owner = apiClient(ports);
  await owner.post(`${groupPath}/invitations`, { email });
  const invitee = apiClient(ports, email);
  const received = await jsonOf(invitationsViewSchema, invitee.get('/api/invitations'));
  for (const invitation of received.invitations) {
    await invitee.post(`/api/invitations/${invitation.id}/accept`, {});
  }
}

export type ApiClient = {
  get: (path: string) => Promise<Response>;
  post: (path: string, body: unknown, origin?: string) => Promise<Response>;
};

export type GroupWithHouse = { groupId: string; opportunityId: string };
