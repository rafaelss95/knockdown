import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import {
  copy,
  decisionRuleLabel,
  discardedByText,
  moveReasonQuestion,
  pipelineColumnLabel,
  pipelineRuleLabel,
  propertyKindLabel,
} from '#source/client/copy';
import { DecisionRule } from '#source/domain/decision';
import { PropertyKind } from '#source/domain/lot';
import { PipelineColumn } from '#source/domain/pipeline';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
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
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', {
    name: (name: string) => name.startsWith('Mover ') && name.includes(sampleAddress),
  });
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
  expect(columnNamed(copy.pipeline.laneAnalysis)).toHaveAttribute('data-drop-target', 'true');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.pointerUp(window);
  fireEvent.click(handle);
  expect(screen.queryByRole('menu')).toBeNull();
  await waitFor(() => {
    expect(
      within(columnNamed(copy.pipeline.laneTriage)).queryByRole('link', {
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
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', {
    name: (name: string) => name.startsWith('Mover ') && name.includes(sampleAddress),
  });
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
    within(columnNamed(copy.pipeline.laneTriage)).getByRole('link', {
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
  const { opportunity, people, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', {
    name: (name: string) => name.startsWith('Mover ') && name.includes(sampleAddress),
  });
  expect(
    screen.queryByRole('heading', { name: pipelineColumnLabel(PipelineColumn.DISCARDED) }),
  ).toBeNull();
  pointAt('in-analysis');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: NEAR_IN_PIXELS, clientY: 0 });
  expect(screen.queryByText(copy.import.dropHere)).toBeNull();
  fireEvent.pointerUp(window);
  fireEvent.click(handle);
  fireEvent.click(
    await screen.findByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DISCARDED) }),
  );
  const dialog = await loadedDialog(
    await screen.findByRole('dialog', {
      name: moveReasonQuestion(PipelineColumn.DISCARDED),
    }),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.move }));
  await expect(
    within(dialog).findByText('Diga por que o card volta ou sai do quadro.'),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(within(dialog).getByLabelText(copy.common.reason), {
    target: { value: 'Ocupado por terceiros' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.move }));
  await dialogClosed();
  const discarded = await screen.findByRole('button', { name: 'Descartados (1)' });
  fireEvent.click(discarded);
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.pipeline.discardedLots }),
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
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', {
    name: (name: string) => name.startsWith('Mover ') && name.includes(sampleAddress),
  });
  expect(
    screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
  ).toEqual([
    copy.pipeline.laneTriage,
    copy.pipeline.laneAnalysis,
    copy.pipeline.laneReady,
    copy.pipeline.laneBid,
  ]);
  expect(columnCount(copy.pipeline.laneAnalysis)).toBe('0');
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.pipeline.laneAnalysis }));
  await waitFor(() => {
    expect(
      within(columnNamed(copy.pipeline.laneAnalysis)).getByText(copy.pipeline.laneAnalysis, {
        selector: '.badge',
      }),
    ).toBeVisible();
  });
  expect(columnCount(copy.pipeline.laneAnalysis)).toBe('1');
  expect(screen.getByRole('button', { name: 'Descartados (0)' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Descartados (0)' }));
  await expect(
    screen.findByRole('heading', { name: copy.pipeline.discardedEmpty }),
  ).resolves.toBeVisible();
  expect(screen.getByText(/podem? trazer qualquer um de volta/u)).toBeVisible();
});

test('moves a card without dragging and puts it back when the move fails', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', {
    name: (name: string) => name.startsWith('Mover ') && name.includes(sampleAddress),
  });
  fireEvent.click(handle);
  expect(handle).toHaveAttribute('aria-expanded', 'true');
  const menu = await screen.findByRole('menu', { name: copy.action.moveTo });
  expect(
    within(menu).queryByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DISCOVERED) }),
  ).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(handle);
  await waitFor(() => {
    expect(screen.queryByRole('menu')).toBeNull();
  });
  fireEvent.click(handle);
  fireEvent.click(
    await screen.findByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DISCARDED) }),
  );
  const dialog = await loadedDialog(
    await screen.findByRole('dialog', {
      name: moveReasonQuestion(PipelineColumn.DISCARDED),
    }),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('offline');
    }),
  );
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.pipeline.laneAnalysis }));
  await waitFor(() => {
    expect(
      within(columnNamed(copy.pipeline.laneTriage)).getByRole('link', {
        name: containing(sampleAddress),
      }),
    ).toBeVisible();
  });
  await expect(shownToast()).resolves.toBeVisible();
});

test('shows the rules of each column and edits the saved search and the group vote', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  await screen.findByRole('button', { name: copy.pipeline.rulesAndAutomation });
  const rules = await openDialog(document.body, copy.pipeline.rulesAndAutomation);
  await expect(within(rules).findByText(copy.pipeline.columnRules)).resolves.toBeVisible();
  const diligence = within(rules).getByRole('button', {
    name: pipelineColumnLabel(PipelineColumn.DILIGENCE),
  });
  expect(diligence).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(diligence);
  await expect(
    within(rules).findByText(pipelineRuleLabel(PipelineColumn.DILIGENCE)),
  ).resolves.toBeVisible();
  expect(diligence).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(
    within(rules).getByRole('button', { name: pipelineColumnLabel(PipelineColumn.DISCOVERED) }),
  );
  const search = await openDialog(rules, /^Busca salva/u, copy.search.edit);
  fireEvent.input(within(search).getByLabelText(copy.address.states), {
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
    expect(screen.queryByRole('dialog', { name: copy.search.edit })).toBeNull();
  });
  await waitFor(() => {
    expect(within(rules).getByRole('button', { name: /^Busca salva/u })).toHaveTextContent(
      `TO, PI, ${sampleCity}, ${otherCity}`,
    );
  });
  expect(screen.getByRole('dialog', { name: copy.pipeline.rulesAndAutomation })).toBeVisible();
  const [vote] = within(rules).getAllByRole('combobox');
  await chooseOption(vote ?? rules, decisionRuleLabel(DecisionRule.MAJORITY_OF_SHARES));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(rules).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(copy.pipeline.rulesSaved)).resolves.toBeVisible();
  const reopened = await openDialog(document.body, copy.pipeline.rulesAndAutomation);
  const [savedVote] = await within(reopened).findAllByRole('combobox');
  expect(savedVote).toHaveTextContent(decisionRuleLabel(DecisionRule.MAJORITY_OF_SHARES));
  await chooseOption(savedVote ?? reopened, copy.filter.anyChoice);
  fireEvent.click(within(reopened).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  fireEvent.click(within(ask).getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.common.discardTitle })).toBeNull();
  });
  fireEvent.click(within(reopened).getByRole('button', { name: copy.action.cancel }));
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: copy.common.discardTitle })).getByRole(
      'button',
      { name: copy.action.confirm },
    ),
  );
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.pipeline.rulesAndAutomation })).toBeNull();
  });
  const third = await openDialog(document.body, copy.pipeline.rulesAndAutomation);
  await within(third).findAllByRole('combobox');
  fireEvent.click(within(third).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.pipeline.rulesAndAutomation })).toBeNull();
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
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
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
