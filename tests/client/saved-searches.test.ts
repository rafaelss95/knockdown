import { renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import {
  removeListSearch,
  saveListSearch,
  useSavedSearches,
} from '#source/client/saved-searches.ts';

test('keeps the saved searches of each person apart and skips broken entries', () => {
  window.localStorage.setItem(
    'searches:first',
    JSON.stringify([{ name: 'Casas', query: 'kind=house' }, { query: 'x' }, 'texto', null]),
  );
  window.localStorage.setItem('searches:broken', '{');
  window.localStorage.setItem('searches:object', '{}');
  const first = renderHook(() => useSavedSearches('first'));
  expect(first.result.current).toEqual([{ name: 'Casas', query: 'kind=house' }]);
  expect(renderHook(() => useSavedSearches('broken')).result.current).toEqual([]);
  expect(renderHook(() => useSavedSearches('object')).result.current).toEqual([]);
  expect(saveListSearch('first', { name: 'Casas', query: 'kind=land' })).toBe(true);
  first.rerender();
  expect(first.result.current).toEqual([{ name: 'Casas', query: 'kind=land' }]);
  expect(removeListSearch('first', 'Casas')).toBe(true);
  first.rerender();
  expect(first.result.current).toEqual([]);
});

test('reports a search it could not keep when the storage refuses', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full');
  });
  expect(saveListSearch('first', { name: 'Casas', query: '' })).toBe(false);
});
