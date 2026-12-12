import type { Dependencies } from '#source/adapters/http/application-handler';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { everyMember, groupMatesOf, personIdOf } from '#source/application/live';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';

const HUB_ORIGIN = 'https://live.knockdown';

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
  const email = await dependencies.authenticate(request);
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

async function announce(hubs: HubNamespace, personIds: readonly string[]): Promise<void> {
  await Promise.all(
    personIds.map(async (personId) =>
      hubs
        .get(hubs.idFromName(personId))
        .fetch(new Request(`${HUB_ORIGIN}/changed`, { method: 'POST' })),
    ),
  );
}

type HubIdentifier = { readonly toString: () => string };

export type HubNamespace = {
  readonly get: (identifier: HubIdentifier) => HubStub;
  readonly idFromName: (name: string) => HubIdentifier;
};

type HubStub = { readonly fetch: (request: Request) => Promise<Response> };
