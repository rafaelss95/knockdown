import type { Dependencies } from '#source/adapters/http/application-handler';
import { AccessKeysFetchError } from '#source/adapters/access/access-keys-fetch-error';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { matchRoute, route } from '#source/adapters/http/router';
import { everyMember, groupMatesOf, personIdOf } from '#source/application/live';
import { endpoints, HttpMethod, LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';
import { memberNamed } from '#source/domain/enum-member';

const HUB_ORIGIN = 'https://live.knockdown';
const quietRoutes = [
  endpoints.allowEmail,
  endpoints.blockEmail,
  endpoints.readListing,
  endpoints.readNotification,
  endpoints.readNotifications,
  endpoints.simulateGroup,
  endpoints.unreadNotification,
].map((endpoint) => route(endpoint, null));

export function isAnnounced(request: Request): boolean {
  const method = memberNamed(Object.values(HttpMethod), request.method);
  return (
    method === HttpMethod.POST &&
    matchRoute(quietRoutes, HttpMethod.POST, new URL(request.url).pathname) == null
  );
}

export function isLiveRequest(request: Request): boolean {
  return new URL(request.url).pathname === LIVE_NOTIFICATIONS_PATH;
}

export async function openLiveSocket(
  request: Request,
  hubs: HubNamespace | undefined,
  dependencies: Dependencies,
): Promise<Response> {
  if (hubs == null || request.headers.get('Upgrade') !== 'websocket') {
    return new Response(null, { status: HttpResponseStatus.MISSING });
  }
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return new Response(null, { status: HttpResponseStatus.FORBIDDEN });
  }
  let email: string | null = null;
  try {
    email = await dependencies.authenticate(request);
  } catch (error) {
    if (error instanceof AccessKeysFetchError) {
      return new Response(null, { status: HttpResponseStatus.OUT_OF_SERVICE });
    }
    throw error;
  }
  const personId = email == null ? null : await personIdOf(dependencies.ports, email);
  if (personId == null) {
    return new Response(null, { status: HttpResponseStatus.UNAUTHORIZED });
  }
  return hubs.get(hubs.idFromName(personId)).fetch(request);
}

export async function announceChange(
  request: Request,
  hubs: HubNamespace | undefined,
  dependencies: Dependencies,
): Promise<void> {
  if (hubs == null) {
    return;
  }
  const email = await dependencies.authenticate(request);
  if (email == null) {
    return;
  }
  await announce(hubs, await groupMatesOf(dependencies.ports, email));
}

export async function announceToEveryone(
  hubs: HubNamespace | undefined,
  dependencies: Dependencies,
): Promise<void> {
  if (hubs == null) {
    return;
  }
  await announce(hubs, await everyMember(dependencies.ports));
}

async function announce(hubs: HubNamespace, personIds: ReadonlyArray<string>): Promise<void> {
  await Promise.all(
    personIds.map((personId) =>
      hubs
        .get(hubs.idFromName(personId))
        .fetch(new Request(`${HUB_ORIGIN}/changed`, { method: 'POST' })),
    ),
  );
}

type HubIdentifier = { toString: () => string };

export type HubNamespace = {
  get: (identifier: HubIdentifier) => HubStub;
  idFromName: (name: string) => HubIdentifier;
};

type HubStub = { fetch: (request: Request) => Promise<Response> };
