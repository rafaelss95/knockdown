import { expect, test, vi } from 'vitest';
import { ApiCallError, getJson, postJson, problemsOf } from '#source/client/api/transport.ts';

function answer(response: Response): void {
  vi.stubGlobal('fetch', async () => response);
}

test('reads the JSON of a successful call and sends a JSON body', async () => {
  const sent: RequestInit[] = [];
  vi.stubGlobal('fetch', async (_path: string, options: RequestInit) => {
    sent.push(options);
    return Response.json({ isSaved: true });
  });
  await expect(postJson('/api/groups', { name: 'Partners' })).resolves.toEqual({ isSaved: true });
  expect(sent).toEqual([
    {
      body: '{"name":"Partners"}',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      redirect: 'manual',
    },
  ]);
});

test('turns refused calls into the problems the Worker named', async () => {
  answer(Response.json({ problems: ['name'] }, { status: 400 }));
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['name']));
  answer(new Response('not json', { status: 500 }));
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['failed']));
  answer(Response.json({ problems: 'name' }, { status: 400 }));
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['failed']));
  answer(Response.json({ problems: [1] }, { status: 400 }));
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['failed']));
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['failed']));
});

test('sends the person through Access again when the session ended', async () => {
  answer(Response.json({ problems: ['signed-out'] }, { status: 401 }));
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['signed-out']));
  const redirected = new Response(null, { status: 200 });
  Object.defineProperty(redirected, 'type', { value: 'opaqueredirect' });
  answer(redirected);
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['signed-out']));
});

test('reloads for Access once and waits before reloading again', async () => {
  const saved = vi.spyOn(Storage.prototype, 'setItem');
  answer(Response.json({ problems: ['signed-out'] }, { status: 401 }));
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['signed-out']));
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['signed-out']));
  expect(saved.mock.calls.map(([key]) => key)).toEqual(['signInReloadAt']);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError');
  });
  await expect(getJson('/api/groups')).rejects.toEqual(new ApiCallError(['signed-out']));
  expect(saved.mock.calls.map(([key]) => key)).toEqual(['signInReloadAt']);
});

test('names a failure that did not come from the Worker', () => {
  expect(problemsOf(new ApiCallError(['missing']))).toEqual(['missing']);
  expect(problemsOf(new Error('boom'))).toEqual(['failed']);
});
