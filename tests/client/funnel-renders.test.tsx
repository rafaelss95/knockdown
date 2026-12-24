import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { LocalWorker } from '#tests/client/local-worker';
import { copy } from '#source/client/copy';
import { noop } from '#source/client/design-system/noop';
import { lotPath } from '#source/client/paths';
import { movedText } from '#source/client/texts/sentences';
import { FunnelColumn } from '#source/domain/funnel';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient } from '#tests/support/api-client';
import { fakeAddresses } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const CARD_COUNT = 5;
const MOVE_COUNT = 3;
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
  const workerFetch = window.fetch;
  const held = Promise.withResolvers<null>();
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (input.includes(cardId(waiting))) {
      await held.promise;
    }
    return workerFetch(input, options);
  });
  fireEvent.click(handleOf(waiting));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
  await moveToAnalysis(answered);
  await waitFor(() => {
    expect(cardId(cardIn(FunnelColumn.READY_TO_BID))).toBe(cardId(theirs));
  });
  expect(laneOf(waiting)).toBe(FunnelColumn.IN_ANALYSIS);
  held.resolve(null);
  await expect(
    screen.findByText(movedText(cardTitle(waiting), FunnelColumn.IN_ANALYSIS)),
  ).resolves.toBeDefined();
  expect(laneOf(waiting)).toBe(FunnelColumn.IN_ANALYSIS);
});

async function moveForOthers(
  worker: LocalWorker,
  card: Element | undefined,
  to: FunnelColumn,
): Promise<void> {
  await apiClient(worker.ports).post(`/api/opportunities/${cardId(card)}/move`, { reason: '', to });
}

async function moveToAnalysis(card: Element | undefined): Promise<void> {
  fireEvent.click(handleOf(card));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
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
  return { cards, worker };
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

type OpenedBoard = { cards: readonly Element[]; worker: LocalWorker };
