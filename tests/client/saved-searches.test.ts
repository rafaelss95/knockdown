import { renderHook, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useListSearches } from '#source/client/saved-searches';
import { serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, newGroupPath } from '#tests/support/api-client';
import { anyText } from '#tests/support/matchers';

test('keeps the searches of a person on the server and removes them', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const hook = renderHook(() => useListSearches(groupId));
  await waitFor(() => {
    expect(hook.result.current.searches).toEqual([]);
  });
  await expect(
    hook.result.current.save({ name: ' Casas ', query: 'kind=house&page=4' }),
  ).resolves.toBe(true);
  await waitFor(() => {
    expect(hook.result.current.searches).toEqual([
      { id: anyText(), name: 'Casas', query: 'kind=house' },
    ]);
  });
  const again = renderHook(() => useListSearches(groupId));
  await waitFor(() => {
    expect(again.result.current.searches).toHaveLength(1);
  });
  const [saved] = hook.result.current.searches;
  await expect(hook.result.current.remove(saved?.id ?? '')).resolves.toBe(true);
  await waitFor(() => {
    expect(hook.result.current.searches).toEqual([]);
  });
});

test('reports a search it could not save or remove', async () => {
  serveLocalWorker();
  const hook = renderHook(() => useListSearches('someone-else'));
  await expect(hook.result.current.save({ name: 'Casas', query: '' })).resolves.toBe(false);
  await expect(hook.result.current.remove('missing')).resolves.toBe(false);
  expect(hook.result.current.searches).toEqual([]);
  vi.restoreAllMocks();
});
