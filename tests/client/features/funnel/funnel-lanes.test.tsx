import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { lotPath } from '#source/client/paths';
import { moveLotsTitle } from '#source/client/texts/selection-texts';
import { discardedCountText } from '#source/client/texts/sentences';
import { FunnelColumn } from '#source/domain/funnel';
import { loadedDialog } from '#tests/client/controls';
import { HeldObserver, reachListEnd, watching } from '#tests/client/held-observer';
import { appBar, openApplication } from '#tests/client/local-worker';
import { partAround, partsIn } from '#tests/client/parts';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient } from '#tests/support/api-client';
import { fakeAddresses } from '#tests/support/fake';
import { addressedLots } from '#tests/support/ports';
import { required } from '#tests/support/required';

const CARD_COUNT = 30;
const FIRST_CARD_COUNT = 12;
const MOVE_REASON = 'Fora do perfil';

test('shows the first cards of a long lane and the others as its end comes near', async () => {
  const groupId = await groupWithCards();
  openApplication(`/groups/${groupId}/funnel`);
  await waitFor(() => {
    expect(cardsOf(FunnelColumn.DISCOVERED)).toHaveLength(FIRST_CARD_COUNT);
  });
  expect(
    screen.getByRole('heading', { level: 2, name: copy.funnel.laneTriage }).nextSibling,
  ).toHaveTextContent(String(CARD_COUNT));
  const first = cardsOf(FunnelColumn.DISCOVERED);
  scrollToEnd();
  const all = cardsOf(FunnelColumn.DISCOVERED);
  expect(all).toHaveLength(CARD_COUNT);
  expect(all.slice(0, FIRST_CARD_COUNT)).toStrictEqual(first);
  expect(all.map((card) => card.style.opacity)).toStrictEqual(all.map(() => '1'));
  expect(watching.size).toBe(0);
});

test('shows as many cards as before when the person comes back from a lot', async () => {
  const groupId = await groupWithCards();
  openApplication(`/groups/${groupId}/funnel`);
  await waitFor(() => {
    expect(cardsOf(FunnelColumn.DISCOVERED)).toHaveLength(FIRST_CARD_COUNT);
  });
  scrollToEnd();
  const last = cardsOf(FunnelColumn.DISCOVERED).at(-1);
  fireEvent.click(within(required(last)).getByRole('link'));
  await waitFor(() => {
    expect(location.pathname).toBe(lotPath(required(last?.dataset.card)));
  });
  history.back();
  await waitFor(() => {
    expect(cardsOf(FunnelColumn.DISCOVERED)).toHaveLength(CARD_COUNT);
  });
  fireEvent.click(within(appBar()).getByRole('link', { name: copy.lot.title }));
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  fireEvent.click(within(appBar()).getByRole('link', { name: copy.funnel.title }));
  await waitFor(() => {
    expect(cardsOf(FunnelColumn.DISCOVERED)).toHaveLength(FIRST_CARD_COUNT);
  });
});

test('shows the first discarded cards and the others as the sheet scrolls', async () => {
  const groupId = await groupWithCards({ count: CARD_COUNT, to: FunnelColumn.DISCARDED });
  openApplication(`/groups/${groupId}/funnel`);
  fireEvent.click(await screen.findByRole('button', { name: discardedCountText(CARD_COUNT) }));
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.funnel.discardedLots }),
  );
  expect(within(sheet).getAllByRole('listitem')).toHaveLength(FIRST_CARD_COUNT);
  scrollToEnd();
  expect(within(sheet).getAllByRole('listitem')).toHaveLength(CARD_COUNT);
});

test('opens the move menu of a discarded card above the sheet', async () => {
  const groupId = await groupWithCards({ count: 1, to: FunnelColumn.DISCARDED });
  openApplication(`/groups/${groupId}/funnel`);
  const discarded = await screen.findByRole('button', { name: discardedCountText(1) });
  const [onBoard] = cardsOf(FunnelColumn.DISCOVERED);
  fireEvent.click(within(required(onBoard)).getByRole('button'));
  const boardMenu = await screen.findByRole('menu', { name: copy.action.moveTo });
  expect(partAround(boardMenu, 'menu-positioner')).not.toHaveAttribute('data-layer');
  fireEvent.click(within(required(onBoard)).getByRole('button'));
  await waitFor(() => {
    expect(screen.queryByRole('menu')).toBeNull();
  });
  fireEvent.click(discarded);
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.funnel.discardedLots }),
  );
  const card = within(sheet).getByRole('listitem');
  fireEvent.click(within(card).getByRole('button'));
  const choice = await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis });
  expect(partAround(choice, 'menu-positioner')).toHaveAttribute('data-layer', 'dialog');
  fireEvent.click(choice);
  await expect(screen.findByRole('dialog', { name: moveLotsTitle(1) })).resolves.toHaveTextContent(
    copy.funnel.laneAnalysis,
  );
});

test('shows a moved card in its new lane even after the shown ones', async () => {
  const laneCount = CARD_COUNT - 1;
  const groupId = await groupWithCards({ count: laneCount, to: FunnelColumn.IN_ANALYSIS });
  openApplication(`/groups/${groupId}/funnel`);
  await waitFor(() => {
    expect(cardsOf(FunnelColumn.IN_ANALYSIS)).toHaveLength(FIRST_CARD_COUNT);
  });
  const [moved] = cardsOf(FunnelColumn.DISCOVERED);
  const movedId = required(moved?.dataset.card);
  fireEvent.click(within(required(moved)).getByRole('button'));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
  await waitFor(() => {
    expect(cardsOf(FunnelColumn.DISCOVERED)).toHaveLength(0);
  });
  expect(cardsOf(FunnelColumn.IN_ANALYSIS).map((card) => card.dataset.card)).toContain(movedId);
  expect(cardsOf(FunnelColumn.IN_ANALYSIS)).toHaveLength(CARD_COUNT);
});

async function groupWithCards(moved: MovedCards | null = null): Promise<string> {
  vi.stubGlobal('IntersectionObserver', HeldObserver);
  const { groupId, worker } = await workerGroupWithLots(addressedLots(fakeAddresses(CARD_COUNT)));
  if (moved != null) {
    const stored = await worker.ports.opportunities.forGroup(groupId);
    await apiClient(worker.ports).post(`/api/groups/${groupId}/move`, {
      opportunityIds: stored.slice(0, moved.count).map((opportunity) => opportunity.id),
      reason: MOVE_REASON,
      to: moved.to,
    });
  }
  return groupId;
}

function scrollToEnd(): void {
  document.addEventListener('scroll', reachListEnd, { once: true });
  fireEvent.scroll(document);
}

function cardsOf(column: FunnelColumn): ReadonlyArray<HTMLElement> {
  return screen
    .queryAllByTestId('board-column')
    .flatMap((lane) => (lane.dataset.column === column ? partsIn(lane, 'board-card') : []));
}

type MovedCards = { count: number; to: FunnelColumn };
