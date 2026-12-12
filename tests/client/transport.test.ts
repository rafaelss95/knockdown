import { expect, test, vi } from 'vitest';
import type { NewGroupRequest } from '#source/contract/api';
import { ApiCallError, callApi, linkOf, problemsOf } from '#source/client/api/transport';
import { FormError } from '#source/client/forms';
import { endpoints } from '#source/contract/endpoints';
import { sampleGroupName } from '#tests/support/fake';

async function loadGroups(): Promise<unknown> {
  return callApi(endpoints.groups, { body: null, parameters: {} });
}

const GZIP_FIRST_BYTE = 31;

function answer(response: Response): void {
  vi.stubGlobal('fetch', async () => response);
}

test('reads the JSON of a successful call and sends a JSON body', async () => {
  const sent: RequestInit[] = [];
  vi.stubGlobal('fetch', async (_path: string, options: RequestInit) => {
    sent.push(options);
    return Response.json({ isSaved: true });
  });
  await expect(
    callApi(endpoints.createGroup, { body: { name: sampleGroupName }, parameters: {} }),
  ).resolves.toEqual({ isSaved: true });
  expect(sent).toEqual([
    {
      body: `{"name":"${sampleGroupName}"}`,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      redirect: 'manual',
    },
  ]);
});

test('checks a body with the shared parser before sending it', async () => {
  const sent: string[] = [];
  vi.stubGlobal('fetch', async (path: string) => {
    sent.push(path);
    return Response.json({ isSaved: true });
  });
  const refused = callApi(endpoints.createGroup, {
    body: { name: 7 } as unknown as NewGroupRequest,
    parameters: {},
  });
  await expect(refused).rejects.toEqual(new FormError(['request-body']));
  expect(sent).toEqual([]);
});

test('turns refused calls into the problems the Worker named', async () => {
  answer(Response.json({ problems: ['name'] }, { status: 400 }));
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['name']));
  answer(new Response('not json', { status: 500 }));
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['failed']));
  answer(Response.json({ problems: 'name' }, { status: 400 }));
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['failed']));
  answer(Response.json({ problems: [1] }, { status: 400 }));
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['failed']));
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['failed']));
});

test('sends the person through Access again when the session ended', async () => {
  answer(Response.json({ problems: ['signed-out'] }, { status: 401 }));
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['signed-out']));
  const redirected = new Response(null, { status: 200 });
  Object.defineProperty(redirected, 'type', { value: 'opaqueredirect' });
  answer(redirected);
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['signed-out']));
});

test('reloads for Access once and waits before reloading again', async () => {
  const saved = vi.spyOn(Storage.prototype, 'setItem');
  answer(Response.json({ problems: ['signed-out'] }, { status: 401 }));
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['signed-out']));
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['signed-out']));
  expect(saved.mock.calls.map(([key]) => key)).toEqual(['signInReloadAt']);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError');
  });
  await expect(loadGroups()).rejects.toEqual(new ApiCallError(['signed-out']));
  expect(saved.mock.calls.map(([key]) => key)).toEqual(['signInReloadAt']);
});

test('names a failure that did not come from the Worker', () => {
  expect(problemsOf(new ApiCallError(['missing']))).toEqual(['missing']);
  expect(problemsOf(new Error('boom'))).toEqual(['failed']);
});

test('fills the path, adds the query, and sends bytes as gzip', async () => {
  const sent: SentCall[] = [];
  vi.stubGlobal('fetch', async (path: string, options: RequestInit) => {
    sent.push({ options, path });
    return Response.json({ fileId: 'id-1' });
  });
  const bytes = Uint8Array.from([GZIP_FIRST_BYTE]);
  await callApi(endpoints.keepImportFile, {
    body: bytes,
    parameters: { groupId: 'a b' },
    query: new URLSearchParams({ name: 'lista.csv' }),
  });
  await callApi(endpoints.lot, {
    body: null,
    parameters: { opportunityId: 'o-1' },
    query: new URLSearchParams(),
  });
  expect(sent.map((entry) => entry.path)).toEqual([
    '/api/groups/a%20b/import-files?name=lista.csv',
    '/api/opportunities/o-1',
  ]);
  expect(sent[0]?.options.headers).toEqual({ 'Content-Type': 'application/gzip' });
  expect(linkOf(endpoints.importFile, { fileId: 'f/1', groupId: 'g' })).toBe(
    '/api/groups/g/import-files/f%2F1',
  );
});

type SentCall = { readonly options: RequestInit; readonly path: string };
