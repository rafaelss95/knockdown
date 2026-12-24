import { renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { InfiniteSource } from '#source/client/design-system/infinite-list';
import { useInfiniteList } from '#source/client/design-system/infinite-list';

const PAGE_COUNT = 2;

function sourceOf(
  firstItems: readonly string[],
  load: () => Promise<readonly string[]>,
): InfiniteSource<string> {
  return { firstItems, firstPageNumber: 1, load, pageCount: PAGE_COUNT };
}

test('adds the next page to the items and stops at the last page', async () => {
  const source = sourceOf(['first'], async () => ['second']);
  const list = renderHook(useInfiniteList<string>, { initialProps: source });
  expect(list.result.current.hasMore).toBe(true);
  await list.result.current.handleReached();
  await waitFor(() => {
    expect(list.result.current.items).toEqual(['first', 'second']);
  });
  expect(list.result.current.hasMore).toBe(false);
  expect(list.result.current.isLoading).toBe(false);
});

test('drops a page that arrives after the first items changed', async () => {
  const late = Promise.withResolvers<readonly string[]>();
  const list = renderHook(useInfiniteList<string>, {
    initialProps: sourceOf(['old'], async () => late.promise),
  });
  const reached = list.result.current.handleReached();
  list.rerender(sourceOf(['new'], async () => ['next']));
  late.resolve(['late']);
  await reached;
  await waitFor(() => {
    expect(list.result.current.isLoading).toBe(false);
  });
  expect(list.result.current.items).toEqual(['new']);
  expect(list.result.current.hasMore).toBe(true);
});
