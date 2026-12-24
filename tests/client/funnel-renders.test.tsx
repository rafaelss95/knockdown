import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { noop } from '#source/client/design-system/noop';
import { lotPath } from '#source/client/paths';
import { FunnelColumn } from '#source/domain/funnel';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithLots } from '#tests/client/worker-lots';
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
  const cards = await openedCards();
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
  const cards = await openedCards();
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
  const cards = await openedCards();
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

async function openedCards(): Promise<readonly Element[]> {
  const lots = fakeAddresses(CARD_COUNT).map((address, index) =>
    sampleLot({ address, sourceIdentifier: `lot-${String(index)}` }),
  );
  const { groupId } = await workerGroupWithLots(lots);
  openApplication(`/groups/${groupId}/funnel`);
  return waitFor(() => {
    const cards = [...document.querySelectorAll('[data-card]')];
    expect(cards).toHaveLength(CARD_COUNT);
    return cards;
  });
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

function cardId(card: Element | null | undefined): string {
  return card?.getAttribute('data-card') ?? '';
}

function handleOf(card: Element | undefined): Element {
  return card?.querySelector('button') ?? document.body;
}
