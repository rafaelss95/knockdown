import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Person } from '#source/application/stored-records';
import { copy } from '#source/client/copy';
import { formatCalendarDate, formatShortDate } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import {
  funnelColumnLabel,
  moveCardLabel,
  stageLabel,
  verdictLabel,
} from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { moveLotsTitle, movedText } from '#source/client/texts/selection-texts';
import {
  dayCountText,
  discardedByText,
  discardedCountText,
  lotNumberText,
  momentText,
} from '#source/client/texts/sentences';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { Verdict } from '#source/domain/verdict';
import { markupProblems } from '#tests/client/clean-markup';
import {
  anyOf,
  containing,
  dialogClosed,
  loadedDialog,
  pointAt,
  shownToast,
  startingWith,
  typeInto,
} from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { partAround, partsIn, partWithText, roleAround } from '#tests/client/parts';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient } from '#tests/support/api-client';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { fakeAddresses } from '#tests/support/fake';
import { addressedLots, SAMPLE_ADDRESS } from '#tests/support/ports';
import { required } from '#tests/support/required';

const CARD_TITLE = `${propertyKindLabel(PropertyKind.APARTMENT)} · ${SAMPLE_ADDRESS}`;
const CARD_VERDICTS = anyOf(
  [Verdict.BELOW_TARGET, Verdict.INCOMPLETE, Verdict.LOSS, Verdict.WORTHWHILE].map((verdict) =>
    verdictLabel(verdict),
  ),
);
const DISCARD_REASON = 'Ocupado por terceiros';
const STAGE_DATE = '2026-12-11';
const STAGE_DAY_COUNT = 2;
const STAGE_TIME = '10:00';
const FAR_IN_PIXELS = 120;
const NEAR_IN_PIXELS = 2;
const PAIR_COUNT = 2;

test('drags a card forward to the column under the pointer', async () => {
  const { handle } = await openedFunnel();
  expect(roleAround(handle, 'listitem')).toHaveTextContent(CARD_VERDICTS);
  const top = cardTop(roleAround(handle, 'listitem'));
  expect(top?.firstElementChild).toHaveTextContent(startingWith(lotNumberText('')));
  expect(top?.lastElementChild).toHaveTextContent(CARD_VERDICTS);
  for (const card of screen.getAllByTestId('board-card')) {
    expect(card.dataset.tone === 'success').toBe(
      cardTop(card)?.lastElementChild?.textContent === verdictLabel(Verdict.WORTHWHILE),
    );
  }
  pointAt('in-analysis');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(document, { clientX: FAR_IN_PIXELS, clientY: 0 });
  await expect(screen.findByText(copy.import.dropHere)).resolves.toBeVisible();
  expect(columnNamed(copy.funnel.laneAnalysis)).toHaveAttribute('data-drop-target', 'true');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.pointerUp(document);
  fireEvent.click(handle);
  expect(screen.queryByRole('menu')).toBeNull();
  await waitFor(() => {
    expect(
      within(columnNamed(copy.funnel.laneTriage)).queryByRole('link', {
        name: containing(SAMPLE_ADDRESS),
      }),
    ).toBeNull();
  });
  await expect(
    screen.findByText(movedText(CARD_TITLE, FunnelColumn.IN_ANALYSIS)),
  ).resolves.toBeDefined();
  await waitFor(() => {
    expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('lifts the dragged card under the pointer and springs it back when it stays', async () => {
  const { handle } = await openedFunnel();
  const card = roleAround(handle, 'listitem');
  pointAt('discovered');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(document, { clientX: FAR_IN_PIXELS, clientY: NEAR_IN_PIXELS });
  await waitFor(() => {
    expect(card).toHaveAttribute('data-dragging', 'true');
  });
  expect(partAround(card, 'board')).toHaveAttribute('data-dragging', 'true');
  await waitFor(() => {
    expect(card.style.transform).toContain(`translateX(${String(FAR_IN_PIXELS)}px)`);
  });
  expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  fireEvent.pointerUp(document);
  expect(card).not.toHaveAttribute('data-dragging');
  await waitFor(() => {
    expect(card.style.transform).not.toContain('translateX');
  });
  expect(
    within(columnNamed(copy.funnel.laneTriage)).getByRole('link', {
      name: containing(SAMPLE_ADDRESS),
    }),
  ).toBeVisible();
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(document, { clientX: FAR_IN_PIXELS, clientY: 0 });
  fireEvent.pointerCancel(document);
  await waitFor(() => {
    expect(card.style.transform).not.toContain('translateX');
  });
});

test('asks why before a card is discarded and lists it with the discarded lots', async () => {
  const { handle, people } = await openedFunnel();
  expect(
    screen.queryByRole('heading', { name: funnelColumnLabel(FunnelColumn.DISCARDED) }),
  ).toBeNull();
  pointAt('in-analysis');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(document, { clientX: NEAR_IN_PIXELS, clientY: 0 });
  expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  fireEvent.pointerUp(document);
  const dialog = await discardDialog(handle);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(
    within(dialog).findByText(required(problemTexts['reason-required'])),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  typeInto(within(dialog).getByLabelText(copy.common.reason), DISCARD_REASON);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const discarded = await screen.findByRole('button', { name: discardedCountText(1) });
  fireEvent.click(discarded);
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.funnel.discardedLots }),
  );
  const discardedCard = within(sheet).getByRole('listitem');
  expect(
    within(discardedCard).getByRole('link', { name: containing(SAMPLE_ADDRESS) }),
  ).toBeVisible();
  expect(within(discardedCard).getByTestId('thumbnail')).toBeInTheDocument();
  const [owner] = people;
  await waitFor(() => {
    expect(within(sheet).getByRole('listitem')).toHaveTextContent(
      discardedByText(required(owner?.displayName), DISCARD_REASON),
    );
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('groups analysis and diligence in one lane and names the stage of each card', async () => {
  const { handle } = await openedFunnel();
  expect(
    screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
  ).toStrictEqual([
    copy.funnel.laneTriage,
    copy.funnel.laneAnalysis,
    copy.funnel.laneReady,
    copy.funnel.laneBid,
  ]);
  expect(columnCount(copy.funnel.laneAnalysis)).toBe('0');
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
  await waitFor(() => {
    expect(
      partWithText(columnNamed(copy.funnel.laneAnalysis), 'badge', copy.funnel.laneAnalysis),
    ).toBeVisible();
  });
  expect(columnCount(copy.funnel.laneAnalysis)).toBe('1');
  expect(screen.getByRole('button', { name: discardedCountText(0) })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: discardedCountText(0) }));
  await expect(
    screen.findByRole('heading', { name: copy.funnel.discardedEmpty }),
  ).resolves.toBeVisible();
  expect(screen.getByText(copy.funnel.discardedEmptyText)).toBeVisible();
});

test('moves a card without dragging and puts it back when the move fails', async () => {
  const { handle } = await openedFunnel();
  fireEvent.click(handle);
  const menu = await screen.findByRole('menu', { name: copy.action.moveTo });
  expect(handle).toHaveAttribute('aria-expanded', 'true');
  expect(
    within(menu).queryByRole('menuitem', { name: funnelColumnLabel(FunnelColumn.DISCOVERED) }),
  ).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(handle);
  await waitFor(() => {
    expect(screen.queryByRole('menu')).toBeNull();
  });
  const dialog = await discardDialog(handle);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new TypeError('Offline.'))),
  );
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
  await waitFor(() => {
    expect(
      within(columnNamed(copy.funnel.laneTriage)).getByRole('link', {
        name: containing(SAMPLE_ADDRESS),
      }),
    ).toBeVisible();
  });
  await expect(shownToast()).resolves.toBeVisible();
  expect(partsIn(document.body, 'toast')).toHaveLength(1);
});

test('moves the card whose menu opened last', async () => {
  const addresses = fakeAddresses(PAIR_COUNT);
  const [firstAddress = '', secondAddress = ''] = addresses;
  const lots = addressedLots(addresses);
  const { groupId } = await workerGroupWithLots(lots);
  openApplication(`/groups/${groupId}/funnel`);
  const [firstHandle, secondHandle] = await Promise.all(
    lots.map((lot) => screen.findByRole('button', { name: moveCardLabel(lotTitle(lot)) })),
  );
  fireEvent.click(required(firstHandle));
  await screen.findByRole('menu', { name: copy.action.moveTo });
  fireEvent.click(required(secondHandle));
  await waitFor(() => {
    expect(secondHandle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });
  expect(firstHandle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
  await expect(
    within(columnNamed(copy.funnel.laneAnalysis)).findByRole('link', {
      name: containing(secondAddress),
    }),
  ).resolves.toBeVisible();
  expect(
    within(columnNamed(copy.funnel.laneTriage)).getByRole('link', {
      name: containing(firstAddress),
    }),
  ).toBeVisible();
});

function columnCount(name: string): string | null {
  const heading = screen.getByRole('heading', { level: 2, name });
  return heading.nextElementSibling?.textContent ?? null;
}

function cardTop(card: HTMLElement): HTMLElement | undefined {
  return partsIn(card, 'stack').find(({ dataset }) => dataset.direction === 'row');
}

function columnNamed(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 2, name });
  return partAround(heading, 'board-column');
}

test('shows on the card and in the list how long until the next auction', async () => {
  const { opportunity, ports } = await referenceDeal();
  await apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunity.id}/sale-terms`, {
    ...emptySaleTerms(),
    stages: [{ minimumPriceInCents: null, startsAt: STAGE_TIME, startsOn: STAGE_DATE }],
  });
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/funnel`);
  const deadline = await screen.findByText(dayCountText(STAGE_DAY_COUNT));
  expect(deadline).toHaveAttribute('data-tone', 'warning');
  expect(roleAround(deadline, 'paragraph')).toHaveTextContent(
    `${screenCopy.auction.next} ${stageLabel(1)} · ${momentText(formatCalendarDate(STAGE_DATE), STAGE_TIME)}`,
  );
  cleanup();
  openApplication(`/groups/${opportunity.groupId}`);
  await expect(
    screen.findByText(
      `${stageLabel(1)} · ${formatShortDate(STAGE_DATE)} · ${dayCountText(STAGE_DAY_COUNT)}`,
    ),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

async function discardDialog(handle: HTMLElement): Promise<HTMLElement> {
  fireEvent.click(handle);
  fireEvent.click(
    await screen.findByRole('menuitem', { name: funnelColumnLabel(FunnelColumn.DISCARDED) }),
  );
  return loadedDialog(await screen.findByRole('dialog', { name: moveLotsTitle(1) }));
}

test('asks for the reason again from the address', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  const search = `?move-reason=${opportunity.id},${FunnelColumn.DISCARDED}`;
  openApplication(`/groups/${opportunity.groupId}/funnel${search}`);
  const dialog = await loadedDialog(await screen.findByRole('dialog', { name: moveLotsTitle(1) }));
  expect(location.search).toBe(search);
  typeInto(within(dialog).getByLabelText(copy.common.reason), DISCARD_REASON);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  expect(location.search).toBe('');
});

async function openedFunnel(): Promise<OpenedFunnel> {
  const { opportunity, people, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/funnel`);
  const handle = await screen.findByRole('button', { name: moveCardLabel(CARD_TITLE) });
  return { handle, people };
}

type OpenedFunnel = { handle: HTMLElement; people: ReadonlyArray<Person> };
