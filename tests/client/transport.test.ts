import { afterEach, expect, test, vi } from 'vitest';
import { ApiCallError, callApi, linkOf, problemsOf, startRead } from '#source/client/api/transport';
import { FormError } from '#source/client/forms';
import { ApiProblem } from '#source/contract/api-problem';
import { endpoints } from '#source/contract/endpoints';
import { GroupSettingsProblem } from '#source/domain/group';
import { required } from '#tests/support/required';

const GZIP_FIRST_BYTE = 31;
const CITIES_CALL = { body: null, parameters: { state: 'TO' } };
const CITIES_PATH = '/api/states/TO/cities';
const SERVER_FAILURE_STATUS = 503;
const STARTED_READ_LIFETIME_IN_MILLISECONDS = 10_000;

afterEach(() => {
  vi.useRealTimers();
});

function loadGroups(): Promise<unknown> {
  return callApi(endpoints.groups, { body: null, parameters: {} });
}

function answer(response: Response): void {
  vi.stubGlobal('fetch', () => Promise.resolve(response));
}

test('reads the JSON of a successful call and sends a JSON body', async () => {
  const sent: RequestInit[] = [];
  vi.stubGlobal('fetch', (_path: string, options: RequestInit) => {
    sent.push(options);
    return Promise.resolve(Response.json({ changedCount: 1, keptCount: 0 }));
  });
  await expect(
    callApi(endpoints.archiveLots, {
      body: { opportunityIds: ['lot-1'] },
      parameters: { groupId: 'group-1' },
    }),
  ).resolves.toStrictEqual({ changedCount: 1, keptCount: 0 });
  expect(sent).toStrictEqual([
    {
      body: '{"opportunityIds":["lot-1"]}',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      redirect: 'manual',
    },
  ]);
});

test('checks a body with the shared parser before sending it', async () => {
  const sent: string[] = [];
  vi.stubGlobal('fetch', (path: string) => {
    sent.push(path);
    return Promise.resolve(Response.json({ isSaved: true }));
  });
  const refused = callApi(endpoints.createGroup, { body: { name: ' ' }, parameters: {} });
  await expect(refused).rejects.toStrictEqual(new FormError([GroupSettingsProblem.NAME]));
  expect(sent).toStrictEqual([]);
});

test('turns refused calls into the problems the Worker named', async () => {
  answer(Response.json({ problems: ['name'] }, { status: 400 }));
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['name']));
  answer(new Response('not json', { status: 500 }));
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['failed']));
  answer(Response.json({ problems: 'name' }, { status: 400 }));
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['failed']));
  answer(Response.json({ problems: [1] }, { status: 400 }));
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['failed']));
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['failed']));
});

test('says the session ended when Access already had its reload', async () => {
  sessionStorage.setItem('signInReloadAt', String(Date.now()));
  answer(Response.json({ problems: ['signed-out'] }, { status: 401 }));
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['signed-out']));
  const redirected = new Response(null, { status: 200 });
  Object.defineProperty(redirected, 'type', { value: 'opaqueredirect' });
  answer(redirected);
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['signed-out']));
});

test('reloads for Access without showing the end of the session, once in a while', async () => {
  const saved = vi.spyOn(Storage.prototype, 'setItem');
  answer(Response.json({ problems: ['signed-out'] }, { status: 401 }));
  const reloading = loadGroups();
  await expect(Promise.race([reloading, Promise.resolve('waiting')])).resolves.toBe('waiting');
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['signed-out']));
  expect(saved.mock.calls.map(([key]) => key)).toStrictEqual(['signInReloadAt']);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError');
  });
  await expect(loadGroups()).rejects.toStrictEqual(new ApiCallError(['signed-out']));
  expect(saved.mock.calls.map(([key]) => key)).toStrictEqual(['signInReloadAt']);
});

test('names a failure that did not come from the Worker', () => {
  expect(problemsOf(new ApiCallError(['missing']))).toStrictEqual(['missing']);
  expect(problemsOf(new Error('boom'))).toStrictEqual(['failed']);
});

test('fills the path, adds the query, and sends bytes as gzip', async () => {
  const sent: SentCall[] = [];
  const answers = [Response.json({ fileId: 'id-1' }), Response.json({ address: null })];
  vi.stubGlobal('fetch', (path: string, options: RequestInit) => {
    sent.push({ options, path });
    return Promise.resolve(required(answers.shift()));
  });
  const bytes = Uint8Array.from([GZIP_FIRST_BYTE]);
  await callApi(endpoints.keepImportFile, {
    body: bytes,
    parameters: { groupId: 'a b' },
    query: new URLSearchParams({ name: 'list.csv' }),
  });
  await callApi(endpoints.postalCode, {
    body: null,
    parameters: { postalCode: '77000-000' },
    query: new URLSearchParams(),
  });
  expect(sent.map((entry) => entry.path)).toStrictEqual([
    '/api/groups/a%20b/import-files?name=list.csv',
    '/api/postal-codes/77000-000',
  ]);
  expect(sent[0]?.options.headers).toStrictEqual({ 'Content-Type': 'application/gzip' });
  expect(linkOf(endpoints.importFile, { fileId: 'f/1', groupId: 'g' })).toBe(
    '/api/groups/g/import-files/f%2F1',
  );
});

test('refuses an answer whose shape the contract does not know', async () => {
  answer(Response.json({ changedCount: 'one' }));
  const refused = callApi(endpoints.archiveLots, {
    body: { opportunityIds: ['lot-1'] },
    parameters: { groupId: 'group-1' },
  });
  await expect(refused).rejects.toStrictEqual(new ApiCallError([ApiProblem.OUTDATED_PAGE]));
});

test('gives a read that started early to the first call for it and to no other', async () => {
  const sent = sentPaths();
  startRead(endpoints.cities, CITIES_CALL);
  expect(sent).toStrictEqual([CITIES_PATH]);
  await loadCities();
  expect(sent).toStrictEqual([CITIES_PATH]);
  await loadCities();
  expect(sent).toStrictEqual([CITIES_PATH, CITIES_PATH]);
});

test('forgets a read that started early once the person changes something', async () => {
  const sent = sentPaths();
  startRead(endpoints.cities, CITIES_CALL);
  await callApi(endpoints.archiveLots, {
    body: { opportunityIds: ['lot-1'] },
    parameters: { groupId: 'group-1' },
  });
  await loadCities();
  expect(sent).toStrictEqual([CITIES_PATH, '/api/groups/group-1/archive', CITIES_PATH]);
});

test('forgets a read that started early when no screen takes it in time', async () => {
  vi.useFakeTimers();
  const sent = sentPaths();
  startRead(endpoints.cities, CITIES_CALL);
  vi.advanceTimersByTime(STARTED_READ_LIFETIME_IN_MILLISECONDS);
  await loadCities();
  expect(sent).toStrictEqual([CITIES_PATH, CITIES_PATH]);
});

test.each([
  ['fails', (): Promise<Response> => Promise.reject(new TypeError('offline'))],
  [
    'is refused',
    (): Promise<Response> =>
      Promise.resolve(Response.json({ problems: [] }, { status: SERVER_FAILURE_STATUS })),
  ],
])('asks again when the read that started early %s', async (_outcome, firstAnswer) => {
  vi.stubGlobal('fetch', firstAnswer);
  startRead(endpoints.cities, CITIES_CALL);
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
  const sent = sentPaths();
  await expect(loadCities()).resolves.toStrictEqual({ cities: [] });
  expect(sent).toStrictEqual([CITIES_PATH]);
});

function loadCities(): Promise<unknown> {
  return callApi(endpoints.cities, CITIES_CALL);
}

function sentPaths(): ReadonlyArray<string> {
  const sent: string[] = [];
  vi.stubGlobal('fetch', (path: string) => {
    sent.push(path);
    return Promise.resolve(Response.json({ changedCount: 1, cities: [], keptCount: 0 }));
  });
  return sent;
}

type SentCall = { options: RequestInit; path: string };
