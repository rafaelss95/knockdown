import { renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { InfiniteSource } from '#source/client/design-system/infinite-list';
import { useInfiniteList } from '#source/client/design-system/infinite-list';

function sourceOf(
  firstItems: ReadonlyArray<string>,
  load: () => Promise<ReadonlyArray<string>>,
): InfiniteSource<string> {
  return { firstItems, firstPageNumber: 1, load, pageCount: 2 };
}

test('adds the next page to the items and stops at the last page', async () => {
  const source = sourceOf(['first'], () => Promise.resolve(['second']));
  const list = renderHook(useInfiniteList<string>, { initialProps: source });
  expect(list.result.current.hasMore).toBe(true);
  await list.result.current.handleReached();
  await waitFor(() => {
    expect(list.result.current.items).toStrictEqual(['first', 'second']);
  });
  expect(list.result.current.hasMore).toBe(false);
  expect(list.result.current.isLoading).toBe(false);
});

test('drops a page that arrives after the first items changed', async () => {
  const late = Promise.withResolvers<ReadonlyArray<string>>();
  const list = renderHook(useInfiniteList<string>, {
    initialProps: sourceOf(['old'], () => late.promise),
  });
  const reached = list.result.current.handleReached();
  list.rerender(sourceOf(['new'], () => Promise.resolve(['next'])));
  late.resolve(['late']);
  await reached;
  await waitFor(() => {
    expect(list.result.current.isLoading).toBe(false);
  });
  expect(list.result.current.items).toStrictEqual(['new']);
  expect(list.result.current.hasMore).toBe(true);
});

test('adds a page once when two parts of the screen ask for it together', async () => {
  const source = sourceOf(['first'], () => Promise.resolve(['second']));
  const list = renderHook(useInfiniteList<string>, { initialProps: source });
  const { handleReached } = list.result.current;
  await Promise.all([handleReached(), handleReached()]);
  await waitFor(() => {
    expect(list.result.current.items).toContain('second');
    expect(list.result.current.isLoading).toBe(false);
  });
  expect(list.result.current.items).toStrictEqual(['first', 'second']);
});
