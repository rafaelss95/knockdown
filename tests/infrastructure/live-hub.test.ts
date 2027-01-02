import { expect, test } from 'vitest';
import type { HubNamespace } from '#source/adapters/http/live-socket';
import type { Environment, HubSocket } from '#source/infrastructure/cloudflare';
import {
  announceChange,
  announceToEveryone,
  isAnnounced,
  openLiveSocket,
} from '#source/adapters/http/live-socket';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { noop } from '#source/client/design-system/noop';
import { dependencies } from '#source/infrastructure/composition';
import { LiveHub } from '#source/infrastructure/live-hub';
import worker from '#source/infrastructure/worker';
import { OTHER_CITY } from '#tests/support/fake';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const LIVE_URL = 'http://localhost/api/notifications/live';
const OWNER_EMAIL = 'owner@example.test';
const socketHeaders = { Origin: 'http://localhost', Upgrade: 'websocket' };
const SWITCHING_STATUS = 200;

function recordingHubs(): RecordingHubs {
  const reached: string[] = [];
  const hubs: HubNamespace = {
    get: (identifier) => ({
      fetch: (): Promise<Response> => {
        reached.push(String(identifier));
        return Promise.resolve(new Response(null, { status: SWITCHING_STATUS }));
      },
    }),
    idFromName: (name) => ({ toString: () => name }),
  };
  return { hubs, reached };
}

async function seededEnvironment(hubs: HubNamespace): Promise<SeededEnvironment> {
  const database = sqliteDatabase();
  const { people } = await groupWithPeople(testPorts(database), [
    OWNER_EMAIL,
    'partner@example.test',
  ]);
  const environment: Environment = {
    AUTHENTICATION_MODE: 'development',
    DATABASE: database,
    DEVELOPMENT_EMAIL: OWNER_EMAIL,
    LIVE: hubs,
  };
  return { environment, personIds: people.map((person) => person.id) };
}

test('tells the other members of the groups when someone changes something', async () => {
  const { hubs, reached } = recordingHubs();
  const { environment, personIds } = await seededEnvironment(hubs);
  const [ownerId, partnerId] = personIds;
  await announceChange(
    new Request('http://localhost/api/groups', { method: 'POST' }),
    hubs,
    dependencies(environment),
  );
  expect(reached).toStrictEqual([partnerId]);
  reached.length = 0;
  await announceToEveryone(hubs, dependencies(environment));
  expect(reached.toSorted(byText)).toStrictEqual([ownerId, partnerId].toSorted(byText));
});

test('opens the live socket of the signed-in person only', async () => {
  const { hubs, reached } = recordingHubs();
  const { environment, personIds } = await seededEnvironment(hubs);
  const built = dependencies(environment);
  const plain = await openLiveSocket(new Request(LIVE_URL), hubs, built);
  expect(plain.status).toBe(HttpResponseStatus.MISSING);
  const upgrade = { headers: socketHeaders };
  const stranger = dependencies({ ...environment, DEVELOPMENT_EMAIL: 'stranger@example.test' });
  const refused = await openLiveSocket(new Request(LIVE_URL, upgrade), hubs, stranger);
  expect(refused.status).toBe(HttpResponseStatus.UNAUTHORIZED);
  const opened = await openLiveSocket(new Request(LIVE_URL, upgrade), hubs, built);
  expect(opened.status).toBe(SWITCHING_STATUS);
  const [ownerId] = personIds;
  expect(reached).toStrictEqual([ownerId]);
  const unbound = await openLiveSocket(new Request(LIVE_URL, upgrade), undefined, built);
  expect(unbound.status).toBe(HttpResponseStatus.MISSING);
});

test('announces after a change that worked and not after a reading', async () => {
  const { hubs } = recordingHubs();
  const { environment } = await seededEnvironment(hubs);
  const waited: Promise<unknown>[] = [];
  const context = { waitUntil: (promise: Promise<unknown>): number => waited.push(promise) };
  await worker.fetch(new Request('http://localhost/api/groups'), environment, context);
  expect(waited).toHaveLength(0);
  await worker.fetch(
    new Request('http://localhost/api/groups', {
      body: JSON.stringify({ name: OTHER_CITY }),
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
      method: 'POST',
    }),
    environment,
    context,
  );
  expect(waited).toHaveLength(1);
  const socket = await worker.fetch(
    new Request(LIVE_URL, { headers: socketHeaders }),
    environment,
    context,
  );
  expect(socket.status).toBe(SWITCHING_STATUS);
});

test('announces no request that changes nothing for the other members', () => {
  expect(isPostAnnounced('/api/opportunities/lot/group-simulation')).toBe(false);
  expect(isPostAnnounced('/api/notifications/read')).toBe(false);
  expect(isPostAnnounced('/api/notifications/1/read')).toBe(false);
  expect(isPostAnnounced('/api/opportunities/lot/votes')).toBe(true);
});

test('sends a change to every socket of the hub', async () => {
  const sent: string[] = [];
  const sockets = [
    {
      send: (message): void => {
        sent.push(`first ${message}`);
      },
    },
    {
      send: (message): void => {
        sent.push(`second ${message}`);
      },
    },
  ] as const satisfies ReadonlyArray<HubSocket>;
  const hub = new LiveHub({
    acceptWebSocket: noop,
    getWebSockets: (): ReadonlyArray<HubSocket> => sockets,
  });
  const answer = await hub.fetch(new Request('https://live.knockdown/changed', { method: 'POST' }));
  expect(answer.status).toBe(HttpResponseStatus.EMPTY);
  expect(sent).toStrictEqual(['first changed', 'second changed']);
});

test('goes on to the next socket when one cannot take the change', async () => {
  const sent: string[] = [];
  const sockets = [
    {
      send: (): void => {
        throw new TypeError('Closed.');
      },
    },
    {
      send: (message): void => {
        sent.push(message);
      },
    },
  ] as const satisfies ReadonlyArray<HubSocket>;
  const hub = new LiveHub({
    acceptWebSocket: noop,
    getWebSockets: (): ReadonlyArray<HubSocket> => sockets,
  });
  await hub.fetch(new Request('https://live.knockdown/changed', { method: 'POST' }));
  expect(sent).toStrictEqual(['changed']);
});

test('refuses a live socket opened from another site', async () => {
  const { hubs, reached } = recordingHubs();
  const { environment } = await seededEnvironment(hubs);
  const answer = await openLiveSocket(
    new Request(LIVE_URL, { headers: { ...socketHeaders, Origin: 'https://other.example.test' } }),
    hubs,
    dependencies(environment),
  );
  expect(answer.status).toBe(HttpResponseStatus.FORBIDDEN);
  expect(reached).toStrictEqual([]);
});

function byText(one = '', other = ''): number {
  return one.localeCompare(other);
}

function isPostAnnounced(path: string): boolean {
  return isAnnounced(new Request(`http://localhost${path}`, { method: 'POST' }));
}

type RecordingHubs = { hubs: HubNamespace; reached: string[] };

type SeededEnvironment = { environment: Environment; personIds: ReadonlyArray<string> };
