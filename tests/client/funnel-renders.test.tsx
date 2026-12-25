import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { LocalWorker } from '#tests/client/local-worker';
import { copy } from '#source/client/copy';
import { noop } from '#source/client/design-system/noop';
import { lotPath } from '#source/client/paths';
import { movedText } from '#source/client/texts/sentences';
import { FunnelColumn } from '#source/domain/funnel';
import { shownToast } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient } from '#tests/support/api-client';
import { fakeAddresses } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const CARD_COUNT = 5;
const MOVE_COUNT = 3;
const REFUSED_STATUS = 400;
const STEP_IN_PIXELS = 40;

vi.mock(import('#source/client/paths'), async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, lotPath: vi.fn<typeof original.lotPath>(original.lotPath) };
});

test('renders only the dragged card while the pointer moves', async () => {
  const { cards } = await openedBoard();
  const [dragged] = cards;
  pointAt(FunnelColumn.IN_ANALYSIS);
  vi.mocked(lotPath).mockClear();
  fireEvent.pointerDown(handleOf(dragged), { button: 0, clientX: 0, clientY: 0 });
  for (let count = 1; count <= MOVE_COUNT; count += 1) {
    fireEvent.pointerMove(window, { clientX: count * STEP_IN_PIXELS, clientY: 0 });
  }
  await expect(screen.findByText(copy.import.dropHere)).resolves.toBeVisible();
  expect(renderedCards()).toEqual([cardId(dragged)]);
  fireEvent.pointerCancel(window);
  await waitFor(() => {
    expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  });
  expect(renderedCards()).toEqual([cardId(dragged)]);
});

test('renders only the card whose menu opens and closes', async () => {
  const { cards } = await openedBoard();
  const [chosen] = cards;
  vi.mocked(lotPath).mockClear();
  fireEvent.click(handleOf(chosen));
  await expect(screen.findByRole('menu', { name: copy.action.moveTo })).resolves.toBeVisible();
  fireEvent.click(handleOf(chosen));
  await waitFor(() => {
    expect(screen.queryByRole('menu')).toBeNull();
  });
  expect(renderedCards()).toEqual([cardId(chosen)]);
});

test('renders only the moved card while its move waits for the answer', async () => {
  const { cards } = await openedBoard();
  const [moved] = cards;
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async () => new Promise(noop)),
  );
  vi.mocked(lotPath).mockClear();
  fireEvent.click(handleOf(moved));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
  await waitFor(() => {
    expect(cardIn(FunnelColumn.IN_ANALYSIS)).toHaveAttribute('aria-busy', 'true');
  });
  expect(cardId(cardIn(FunnelColumn.IN_ANALYSIS))).toBe(cardId(moved));
  expect(renderedCards()).toEqual([cardId(moved)]);
});

test('renders only the moved card and what others changed when the board loads again', async () => {
  const { cards, worker } = await openedBoard();
  const [mine, theirs] = cards;
  await moveForOthers(worker, theirs, FunnelColumn.READY_TO_BID);
  vi.mocked(lotPath).mockClear();
  await moveToAnalysis(mine);
  await waitFor(() => {
    expect(cardId(cardIn(FunnelColumn.READY_TO_BID))).toBe(cardId(theirs));
  });
  expect(renderedCards()).toEqual([cardId(mine), cardId(theirs)]);
});

test('shows a moved card where another member put it later', async () => {
  const { cards, worker } = await openedBoard();
  const [mine, other] = cards;
  await moveToAnalysis(mine);
  await moveForOthers(worker, mine, FunnelColumn.READY_TO_BID);
  await moveToAnalysis(other);
  await waitFor(() => {
    expect(cardId(cardIn(FunnelColumn.READY_TO_BID))).toBe(cardId(mine));
  });
});

test('keeps a card in its new lane while its move waits and the board loads again', async () => {
  const { cards, worker } = await openedBoard();
  const [answered, waiting, theirs] = cards;
  await moveForOthers(worker, theirs, FunnelColumn.READY_TO_BID);
  const release = await heldMoveToAnalysis(waiting);
  await moveToAnalysis(answered);
  await waitFor(() => {
    expect(cardId(cardIn(FunnelColumn.READY_TO_BID))).toBe(cardId(theirs));
  });
  expect(laneOf(waiting)).toBe(FunnelColumn.IN_ANALYSIS);
  release();
  await expect(
    screen.findByText(movedText(cardTitle(waiting), FunnelColumn.IN_ANALYSIS)),
  ).resolves.toBeDefined();
  expect(laneOf(waiting)).toBe(FunnelColumn.IN_ANALYSIS);
});

test('puts a refused move back where the last loaded board has the card', async () => {
  const { cards, worker } = await openedBoard();
  const [answered, refused] = cards;
  const release = await heldMoveToAnalysis(refused);
  await moveForOthers(worker, refused, FunnelColumn.READY_TO_BID);
  await moveToAnalysis(answered);
  expect(laneOf(refused)).toBe(FunnelColumn.IN_ANALYSIS);
  release();
  await waitFor(() => {
    expect(laneOf(refused)).toBe(FunnelColumn.READY_TO_BID);
  });
});

test('keeps the waiting move of a card while its other move is refused', async () => {
  const { cards } = await openedBoard();
  const [answered, moved] = cards;
  const refusals = heldRefusalsOf(moved);
  await chooseLane(moved, copy.funnel.laneAnalysis);
  await chooseLane(moved, copy.funnel.laneReady);
  await moveToAnalysis(answered);
  refusals.shift()?.();
  await expect(shownToast()).resolves.toBeVisible();
  expect(laneOf(moved)).toBe(FunnelColumn.READY_TO_BID);
  await chooseLane(moved, copy.funnel.laneAnalysis);
  refusals.pop()?.();
  await waitFor(() => {
    expect(laneOf(moved)).toBe(FunnelColumn.READY_TO_BID);
  });
  refusals.pop()?.();
  await waitFor(() => {
    expect(laneOf(moved)).toBe(FunnelColumn.DISCOVERED);
  });
});

test('puts a refused move back in the lane of the move before it', async () => {
  const { cards } = await openedBoard();
  const [moved] = cards;
  await moveToAnalysis(moved);
  const workerFetch = window.fetch;
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) =>
    options?.method === 'POST'
      ? Response.json({ problems: [] }, { status: REFUSED_STATUS })
      : workerFetch(input, options),
  );
  await chooseLane(moved, copy.funnel.laneReady);
  await expect(shownToast()).resolves.toBeVisible();
  expect(laneOf(moved)).toBe(FunnelColumn.IN_ANALYSIS);
});

test('stops offering a lane once the dragged card leaves the board', async () => {
  const { cards, groupId, worker } = await openedBoard();
  const [dragged, moved] = cards;
  const release = await heldMoveToAnalysis(moved);
  pointAt(FunnelColumn.READY_TO_BID);
  fireEvent.pointerDown(handleOf(dragged), { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: STEP_IN_PIXELS, clientY: 0 });
  await expect(screen.findByText(copy.import.dropHere)).resolves.toBeVisible();
  await apiClient(worker.ports).post(`/api/groups/${groupId}/archive`, {
    opportunityIds: [cardId(dragged)],
  });
  release();
  await waitFor(() => {
    expect(document.querySelector(`[data-card="${cardId(dragged)}"]`)).toBeNull();
  });
  await waitFor(() => {
    expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  });
});

async function heldMoveToAnalysis(card: Element | undefined): Promise<() => void> {
  const workerFetch = window.fetch;
  const held = Promise.withResolvers<null>();
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (input.includes(cardId(card))) {
      await held.promise;
    }
    return workerFetch(input, options);
  });
  await chooseLane(card, copy.funnel.laneAnalysis);
  return () => {
    held.resolve(null);
  };
}

function heldRefusalsOf(card: Element | undefined): (() => void)[] {
  const workerFetch = window.fetch;
  const refusals: (() => void)[] = [];
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (!input.includes(cardId(card))) {
      return workerFetch(input, options);
    }
    const refusal = Promise.withResolvers<Response>();
    refusals.push(() => {
      refusal.resolve(Response.json({ problems: [] }, { status: REFUSED_STATUS }));
    });
    return refusal.promise;
  });
  return refusals;
}

async function chooseLane(card: Element | undefined, name: string): Promise<void> {
  const shown = document.querySelector(`[data-card="${cardId(card)}"]`) ?? undefined;
  fireEvent.click(handleOf(shown));
  fireEvent.click(await screen.findByRole('menuitem', { name }));
}

async function moveForOthers(
  worker: LocalWorker,
  card: Element | undefined,
  to: FunnelColumn,
): Promise<void> {
  await apiClient(worker.ports).post(`/api/opportunities/${cardId(card)}/move`, { reason: '', to });
}

async function moveToAnalysis(card: Element | undefined): Promise<void> {
  await chooseLane(card, copy.funnel.laneAnalysis);
  await expect(
    screen.findByText(movedText(cardTitle(card), FunnelColumn.IN_ANALYSIS)),
  ).resolves.toBeDefined();
}

async function openedBoard(): Promise<OpenedBoard> {
  const lots = fakeAddresses(CARD_COUNT).map((address, index) =>
    sampleLot({ address, sourceIdentifier: `lot-${String(index)}` }),
  );
  const { groupId, worker } = await workerGroupWithLots(lots);
  openApplication(`/groups/${groupId}/funnel`);
  const cards = await waitFor(() => {
    const shown = [...document.querySelectorAll('[data-card]')];
    expect(shown).toHaveLength(CARD_COUNT);
    return shown;
  });
  return { cards, groupId, worker };
}

function pointAt(column: FunnelColumn): void {
  Object.defineProperty(document, 'elementsFromPoint', {
    configurable: true,
    value: () => [...document.querySelectorAll(`[data-column="${column}"]`)],
  });
}

function cardIn(column: FunnelColumn): Element | null {
  return document.querySelector(`[data-column="${column}"] [data-card]`);
}

function renderedCards(): readonly string[] {
  return [...new Set(vi.mocked(lotPath).mock.calls.map(([opportunityId]) => opportunityId))];
}

function laneOf(card: Element | undefined): string | null {
  const shown = document.querySelector(`[data-card="${cardId(card)}"]`);
  return shown?.closest('[data-column]')?.getAttribute('data-column') ?? null;
}

function cardTitle(card: Element | undefined): string {
  return card?.querySelector('a')?.textContent ?? '';
}

function cardId(card: Element | null | undefined): string {
  return card?.getAttribute('data-card') ?? '';
}

function handleOf(card: Element | undefined): Element {
  return card?.querySelector('button') ?? document.body;
}

type OpenedBoard = { cards: readonly Element[]; groupId: string; worker: LocalWorker };
