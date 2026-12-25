import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { PropertyKind } from '#source/domain/lot';
import { startingWith } from '#tests/client/controls';
import { HeldObserver, reachListEnd } from '#tests/client/held-observer';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithHouse } from '#tests/client/worker-lots';

const LIST_PLACE = 640;
const LOT_PLACE = 90;

async function openScrolledLots(): Promise<HTMLElement> {
  vi.stubGlobal('ResizeObserver', HeldObserver);
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  const scroller = document.querySelector('main')?.parentElement ?? document.body;
  scrollTo(scroller, LIST_PLACE);
  return scroller;
}

async function openHouse(): Promise<void> {
  fireEvent.click(
    await screen.findByRole('link', { name: startingWith(propertyKindLabel(PropertyKind.HOUSE)) }),
  );
  await waitFor(() => {
    expect(window.location.pathname).toMatch(/^\/opportunities\//u);
  });
}

async function goBackToLots(): Promise<void> {
  window.history.back();
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
}

function scrollTo(scroller: HTMLElement, place: number): void {
  fireEvent.scroll(scroller, { target: { scrollTop: place } });
}

test('opens a screen at its top and goes back to the place that was left', async () => {
  const scroller = await openScrolledLots();
  await openHouse();
  await waitFor(() => {
    expect(scroller.scrollTop).toBe(0);
  });
  scrollTo(scroller, LOT_PLACE);
  await goBackToLots();
  expect(scroller.scrollTop).toBe(LIST_PLACE);
});

test('brings the place back while the list still loads, until the person scrolls', async () => {
  const scroller = await openScrolledLots();
  await openHouse();
  await goBackToLots();
  scrollTo(scroller, 0);
  reachListEnd();
  expect(scroller.scrollTop).toBe(LIST_PLACE);
  fireEvent.wheel(scroller);
  scrollTo(scroller, 0);
  reachListEnd();
  expect(scroller.scrollTop).toBe(0);
});

test('keeps the place when a dialog opens over the screen', async () => {
  const scroller = await openScrolledLots();
  fireEvent.click(screen.getByRole('button', { name: copy.lot.add }));
  await screen.findByRole('dialog', { name: copy.lot.add });
  expect(scroller.scrollTop).toBe(LIST_PLACE);
});
