import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { ReferenceDeal } from '#tests/support/deal-setup';
import { copy } from '#source/client/copy';
import {
  decisionRuleLabel,
  funnelColumnLabel,
  funnelRuleLabel,
} from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { discardedByText, moveLotsTitle } from '#source/client/texts/sentences';
import { DecisionRule } from '#source/domain/decision';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
  keepEditing,
  loadedDialog,
  openDialog,
  shownToast,
} from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import { containing, otherCity, sampleCity } from '#tests/support/fake';
import { sampleAddress } from '#tests/support/ports';

const FIRST_EMAIL = 'first@example.test';
const FAR_IN_PIXELS = 120;
const NEAR_IN_PIXELS = 2;

test('drags a card forward to the column under the pointer', async () => {
  const { handle } = await openedFunnel();
  expect(handle.closest('li')).toHaveTextContent(
    /Vale a pena|Abaixo do alvo|Prejuízo|Faltam dados/u,
  );
  const top = handle.closest('li')?.querySelector('[data-direction="row"]');
  expect(top?.firstElementChild).toHaveTextContent(/^Lote /u);
  expect(top?.lastElementChild).toHaveTextContent(
    /Vale a pena|Abaixo do alvo|Prejuízo|Faltam dados/u,
  );
  for (const card of document.querySelectorAll('[data-card]')) {
    expect(card.getAttribute('data-tone') === 'success').toBe(
      card.querySelector('[data-direction="row"]')?.lastElementChild?.textContent === 'Vale a pena',
    );
  }
  pointAt('in-analysis');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: FAR_IN_PIXELS, clientY: 0 });
  await expect(screen.findByText(copy.import.dropHere)).resolves.toBeVisible();
  expect(columnNamed(copy.funnel.laneAnalysis)).toHaveAttribute('data-drop-target', 'true');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.pointerUp(window);
  fireEvent.click(handle);
  expect(screen.queryByRole('menu')).toBeNull();
  await waitFor(() => {
    expect(
      within(columnNamed(copy.funnel.laneTriage)).queryByRole('link', {
        name: containing(sampleAddress),
      }),
    ).toBeNull();
  });
  await expect(
    screen.findByText(`Apartamento · ${sampleAddress} foi para Em análise.`),
  ).resolves.toBeDefined();
  await waitFor(() => {
    expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lifts the dragged card under the pointer and springs it back when it stays', async () => {
  const { handle } = await openedFunnel();
  const card = handle.closest('li') ?? document.body;
  pointAt('discovered');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: FAR_IN_PIXELS, clientY: NEAR_IN_PIXELS });
  await waitFor(() => {
    expect(card).toHaveAttribute('data-dragging', 'true');
  });
  expect(card.closest('[data-dragging]:not([data-card])')).toHaveAttribute('data-dragging', 'true');
  await waitFor(() => {
    expect(card.style.transform).toContain(`translateX(${String(FAR_IN_PIXELS)}px)`);
  });
  expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  fireEvent.pointerUp(window);
  expect(card).not.toHaveAttribute('data-dragging');
  await waitFor(() => {
    expect(card.style.transform).not.toContain('translateX');
  });
  expect(
    within(columnNamed(copy.funnel.laneTriage)).getByRole('link', {
      name: containing(sampleAddress),
    }),
  ).toBeVisible();
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: FAR_IN_PIXELS, clientY: 0 });
  fireEvent.pointerCancel(window);
  await waitFor(() => {
    expect(card.style.transform).not.toContain('translateX');
  });
});

test('asks why before a card is discarded and lists it under Descartados', async () => {
  const { handle, people } = await openedFunnel();
  expect(
    screen.queryByRole('heading', { name: funnelColumnLabel(FunnelColumn.DISCARDED) }),
  ).toBeNull();
  pointAt('in-analysis');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: NEAR_IN_PIXELS, clientY: 0 });
  expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  fireEvent.pointerUp(window);
  const dialog = await discardDialog(handle);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(
    within(dialog).findByText('Diga por que o card volta ou sai do funil.'),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(within(dialog).getByLabelText(copy.common.reason), {
    target: { value: 'Ocupado por terceiros' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const discarded = await screen.findByRole('button', { name: 'Descartados (1)' });
  fireEvent.click(discarded);
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.funnel.discardedLots }),
  );
  const discardedCard = within(sheet)
    .getByRole('link', { name: containing(sampleAddress) })
    .closest('li');
  expect(discardedCard?.querySelector('.thumbnail')).not.toBeNull();
  await waitFor(() => {
    expect(
      within(sheet)
        .getByRole('link', { name: containing(sampleAddress) })
        .closest('li'),
    ).toHaveTextContent(discardedByText(people[0]?.displayName ?? '', 'Ocupado por terceiros'));
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('groups analysis and diligence in one lane and names the stage of each card', async () => {
  const { handle } = await openedFunnel();
  expect(
    screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
  ).toEqual([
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
      within(columnNamed(copy.funnel.laneAnalysis)).getByText(copy.funnel.laneAnalysis, {
        selector: '.badge',
      }),
    ).toBeVisible();
  });
  expect(columnCount(copy.funnel.laneAnalysis)).toBe('1');
  expect(screen.getByRole('button', { name: 'Descartados (0)' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Descartados (0)' }));
  await expect(
    screen.findByRole('heading', { name: copy.funnel.discardedEmpty }),
  ).resolves.toBeVisible();
  expect(screen.getByText(/podem? trazer qualquer um de volta/u)).toBeVisible();
});

test('moves a card without dragging and puts it back when the move fails', async () => {
  const { handle } = await openedFunnel();
  fireEvent.click(handle);
  expect(handle).toHaveAttribute('aria-expanded', 'true');
  const menu = await screen.findByRole('menu', { name: copy.action.moveTo });
  expect(
    within(menu).queryByRole('menuitem', { name: funnelColumnLabel(FunnelColumn.DISCOVERED) }),
  ).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(handle);
  await waitFor(() => {
    expect(screen.queryByRole('menu')).toBeNull();
  });
  const dialog = await discardDialog(handle);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('offline');
    }),
  );
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.funnel.laneAnalysis }));
  await waitFor(() => {
    expect(
      within(columnNamed(copy.funnel.laneTriage)).getByRole('link', {
        name: containing(sampleAddress),
      }),
    ).toBeVisible();
  });
  await expect(shownToast()).resolves.toBeVisible();
});

test('shows the rules of each column and edits the saved search and the group vote', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/funnel`);
  await screen.findByRole('button', { name: copy.funnel.rulesAndAutomation });
  const rules = await openDialog(document.body, copy.funnel.rulesAndAutomation);
  await expect(within(rules).findByText(copy.funnel.columnRules)).resolves.toBeVisible();
  const diligence = within(rules).getByRole('button', {
    name: funnelColumnLabel(FunnelColumn.DILIGENCE),
  });
  expect(diligence).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(diligence);
  await expect(
    within(rules).findByText(funnelRuleLabel(FunnelColumn.DILIGENCE)),
  ).resolves.toBeVisible();
  expect(diligence).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(
    within(rules).getByRole('button', { name: funnelColumnLabel(FunnelColumn.DISCOVERED) }),
  );
  const search = await openDialog(rules, /^Busca salva/u, screenCopy.search.edit);
  fireEvent.input(within(search).getByLabelText(screenCopy.address.states), {
    target: { value: 'to, pi' },
  });
  fireEvent.input(within(search).getByLabelText(/^Cidades/u), {
    target: { value: `${sampleCity}, , ${otherCity}` },
  });
  fireEvent.click(
    within(search).getByRole('checkbox', { name: propertyKindLabel(PropertyKind.APARTMENT) }),
  );
  fireEvent.input(within(search).getByLabelText('Preço máximo (R$)'), {
    target: { value: '150.000,00' },
  });
  fireEvent.click(within(search).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: screenCopy.search.edit })).toBeNull();
  });
  await waitFor(() => {
    expect(within(rules).getByRole('button', { name: /^Busca salva/u })).toHaveTextContent(
      `TO, PI, ${sampleCity}, ${otherCity}`,
    );
  });
  expect(screen.getByRole('dialog', { name: copy.funnel.rulesAndAutomation })).toBeVisible();
  const [vote] = within(rules).getAllByRole('combobox');
  await chooseOption(vote ?? rules, decisionRuleLabel(DecisionRule.MAJORITY_OF_SHARES));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(rules).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(copy.funnel.rulesSaved)).resolves.toBeVisible();
  const reopened = await openDialog(document.body, copy.funnel.rulesAndAutomation);
  const [savedVote] = await within(reopened).findAllByRole('combobox');
  expect(savedVote).toHaveTextContent(decisionRuleLabel(DecisionRule.MAJORITY_OF_SHARES));
  await chooseOption(savedVote ?? reopened, screenCopy.filter.anyChoice);
  fireEvent.click(within(reopened).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  await keepEditing(ask);
  fireEvent.click(within(reopened).getByRole('button', { name: copy.action.cancel }));
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: copy.common.discardTitle })).getByRole(
      'button',
      { name: copy.action.confirm },
    ),
  );
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.funnel.rulesAndAutomation })).toBeNull();
  });
  const third = await openDialog(document.body, copy.funnel.rulesAndAutomation);
  await within(third).findAllByRole('combobox');
  fireEvent.click(within(third).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.funnel.rulesAndAutomation })).toBeNull();
  });
});

function columnCount(name: string): string | null {
  const heading = screen.getByRole('heading', { level: 2, name });
  return heading.nextElementSibling?.textContent ?? null;
}

function columnNamed(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 2, name });
  return heading.closest('section') ?? document.body;
}

function pointAt(column: string): void {
  Object.defineProperty(document, 'elementsFromPoint', {
    configurable: true,
    value: () => {
      const card = document.querySelector('[data-card]');
      const section = document.querySelector(`[data-column="${column}"]`);
      return [card, section].filter((element) => element != null);
    },
  });
}

test('shows on the card and in the list how long until the next auction', async () => {
  const { opportunity, ports } = await referenceDeal();
  await apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunity.id}/sale-terms`, {
    ...emptySaleTerms(),
    stages: [{ minimumPriceInCents: null, startsAt: '10:00', startsOn: '2026-12-11' }],
  });
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/funnel`);
  const deadline = await screen.findByText('faltam 2 dias');
  expect(deadline).toHaveAttribute('data-tone', 'warning');
  expect(deadline.closest('p')).toHaveTextContent(
    'Próximo leilão 1ª praça · 11 de dez. de 2026 às 10:00',
  );
  cleanup();
  openApplication(`/groups/${opportunity.groupId}`);
  await expect(screen.findByText('1ª praça · 11/12 · faltam 2 dias')).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

async function discardDialog(handle: HTMLElement): Promise<HTMLElement> {
  fireEvent.click(handle);
  fireEvent.click(
    await screen.findByRole('menuitem', { name: funnelColumnLabel(FunnelColumn.DISCARDED) }),
  );
  return loadedDialog(await screen.findByRole('dialog', { name: moveLotsTitle(1) }));
}

async function openedFunnel(): Promise<OpenedFunnel> {
  const deal = await referenceDeal();
  serveLocalWorker(deal.ports, FIRST_EMAIL);
  openApplication(`/groups/${deal.opportunity.groupId}/funnel`);
  const handle = await screen.findByRole('button', {
    name: (name: string) => name.startsWith('Mover ') && name.includes(sampleAddress),
  });
  return {
    first: deal.first,
    handle,
    opportunity: deal.opportunity,
    people: deal.people,
    ports: deal.ports,
    second: deal.second,
    third: deal.third,
  };
}

type CardHandle = { handle: HTMLElement };

type OpenedFunnel = CardHandle & ReferenceDeal;
