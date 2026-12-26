import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { PropertyKind } from '#source/domain/lot';
import { startingWith, typeInto } from '#tests/client/controls';
import { HeldObserver, reachListEnd } from '#tests/client/held-observer';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithHouse } from '#tests/client/worker-lots';
import { required } from '#tests/support/required';

const ENTRIES_AFTER_JUMP_COUNT = 2;
const LIST_HEIGHT_IN_PIXELS = 2000;
const LIST_PLACE = 640;
const LOT_PLACE = 90;
const SEARCH_TEXT = 'casa';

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
  const listTitle = screen.getByRole('heading', { level: 1, name: copy.lot.title });
  const houseName = startingWith(propertyKindLabel(PropertyKind.HOUSE));
  fireEvent.click(await screen.findByRole('link', { name: houseName }));
  await waitFor(() => {
    expect(listTitle).not.toBeInTheDocument();
  });
  expect(location.pathname).toMatch(/^\/opportunities\//u);
}

async function goBackToLots(entryCount = 1): Promise<void> {
  history.go(-entryCount);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
}

async function openLotDialog(): Promise<void> {
  const addButton = screen.getByRole('button', { name: copy.lot.add });
  fireEvent.pointerDown(addButton);
  fireEvent.click(addButton);
  await screen.findByRole('dialog', { name: copy.lot.add });
}

function keepShort(scroller: HTMLElement): ShortList {
  const list = { lastPlace: 0 };
  let shownPlace = 0;
  Object.defineProperty(scroller, 'scrollTop', {
    configurable: true,
    get: () => shownPlace,
    set: (place: number) => {
      shownPlace = Math.min(place, list.lastPlace);
    },
  });
  return list;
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
  Object.defineProperty(scroller, 'scrollHeight', {
    configurable: true,
    value: LIST_HEIGHT_IN_PIXELS,
  });
  scrollTo(scroller, LOT_PLACE);
  reachListEnd();
  expect(scroller.scrollTop).toBe(LOT_PLACE);
});

test('goes back to the place the list had before its search changed', async () => {
  const scroller = await openScrolledLots();
  typeInto(screen.getByRole('searchbox', { name: screenCopy.filter.search }), SEARCH_TEXT);
  fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.submit }));
  await waitFor(() => {
    expect(location.search).toContain(SEARCH_TEXT);
  });
  expect(scroller.scrollTop).toBe(LIST_PLACE);
  scrollTo(scroller, LOT_PLACE);
  history.back();
  await waitFor(() => {
    expect(scroller.scrollTop).toBe(LIST_PLACE);
  });
  expect(location.search).not.toContain(SEARCH_TEXT);
});

test('still brings the place back when a dialog opens while the list loads', async () => {
  const scroller = await openScrolledLots();
  await openHouse();
  const list = keepShort(scroller);
  await goBackToLots();
  await openLotDialog();
  expect(scroller.scrollTop).toBe(0);
  list.lastPlace = LIST_HEIGHT_IN_PIXELS;
  reachListEnd();
  expect(scroller.scrollTop).toBe(LIST_PLACE);
});

test('lets the place go when the address changes after the list came back', async () => {
  const scroller = await openScrolledLots();
  await openHouse();
  await goBackToLots();
  await openLotDialog();
  scrollTo(scroller, 0);
  reachListEnd();
  expect(scroller.scrollTop).toBe(0);
});

test('leaves the place to the browser when a link jumps to a part of the screen', async () => {
  const scroller = await openScrolledLots();
  await openHouse();
  await waitFor(() => {
    expect(scroller.scrollTop).toBe(0);
  });
  fireEvent.click(screen.getByRole('link', { name: copy.app.skipLink }));
  await waitFor(() => {
    expect(location.hash).toBe('#content');
  });
  fireEvent.popState(required(document.defaultView));
  expect(scroller.scrollTop).toBe(0);
  scrollTo(scroller, LOT_PLACE);
  await goBackToLots(ENTRIES_AFTER_JUMP_COUNT);
  expect(scroller.scrollTop).toBe(LIST_PLACE);
});

test('keeps the place when a dialog opens over the screen', async () => {
  const scroller = await openScrolledLots();
  await openLotDialog();
  expect(scroller.scrollTop).toBe(LIST_PLACE);
});

type ShortList = { lastPlace: number };
