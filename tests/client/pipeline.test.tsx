import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { discardedByText } from '#source/client/copy';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, dialogClosed, openDialog } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';

const FIRST_EMAIL = 'first@example.test';
const FAR_IN_PIXELS = 120;
const NEAR_IN_PIXELS = 2;

test('drags a card forward to the column under the pointer', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', { name: /^Mover .*Rua Exemplo/u });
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
  await expect(screen.findByText('Soltar aqui')).resolves.toBeVisible();
  expect(columnNamed('Em análise')).toHaveAttribute('data-drop-target', 'true');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.pointerUp(window);
  fireEvent.click(handle);
  expect(screen.queryByRole('menu')).toBeNull();
  await waitFor(() => {
    expect(within(columnNamed('A triar')).queryByRole('link', { name: /Rua Exemplo/u })).toBeNull();
  });
  await expect(
    screen.findByText('Apartamento · Rua Exemplo, 100, Apto 201 foi para Em análise.'),
  ).resolves.toBeDefined();
  await waitFor(() => {
    expect(screen.queryByText('Soltar aqui')).toBeNull();
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lifts the dragged card under the pointer and springs it back when it stays', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', { name: /^Mover .*Rua Exemplo/u });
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
  expect(screen.queryByText('Soltar aqui')).toBeNull();
  fireEvent.pointerUp(window);
  expect(card).not.toHaveAttribute('data-dragging');
  await waitFor(() => {
    expect(card.style.transform).not.toContain('translateX');
  });
  expect(within(columnNamed('A triar')).getByRole('link', { name: /Rua Exemplo/u })).toBeVisible();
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
  const handle = await screen.findByRole('button', { name: /^Mover .*Rua Exemplo/u });
  expect(screen.queryByRole('heading', { name: 'Descartado' })).toBeNull();
  pointAt('in-analysis');
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: NEAR_IN_PIXELS, clientY: 0 });
  expect(screen.queryByText('Soltar aqui')).toBeNull();
  fireEvent.pointerUp(window);
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Descartado' }));
  const dialog = await screen.findByRole('dialog', { name: 'Por que mover para Descartado?' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Mover' }));
  await expect(
    within(dialog).findByText('Diga por que o card volta ou sai do quadro.'),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(within(dialog).getByLabelText('Motivo'), {
    target: { value: 'Ocupado por terceiros' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Mover' }));
  await dialogClosed();
  const discarded = await screen.findByRole('button', { name: 'Descartados (1)' });
  fireEvent.click(discarded);
  const sheet = await screen.findByRole('dialog', { name: 'Descartados' });
  const discardedCard = within(sheet)
    .getByRole('link', { name: /Rua Exemplo/u })
    .closest('li');
  expect(discardedCard?.querySelector('.thumbnail')).not.toBeNull();
  await waitFor(() => {
    expect(
      within(sheet)
        .getByRole('link', { name: /Rua Exemplo/u })
        .closest('li'),
    ).toHaveTextContent(discardedByText(people[0]?.displayName ?? '', 'Ocupado por terceiros'));
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('groups analysis and diligence in one lane and names the stage of each card', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', { name: /^Mover .*Rua Exemplo/u });
  expect(
    screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
  ).toEqual(['A triar', 'Em análise', 'Pronto para lance', 'Lance']);
  expect(columnCount('Em análise')).toBe('0');
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Em análise' }));
  await waitFor(() => {
    expect(
      within(columnNamed('Em análise')).getByText('Em análise', { selector: '.badge' }),
    ).toBeVisible();
  });
  expect(columnCount('Em análise')).toBe('1');
  expect(screen.getByRole('button', { name: 'Descartados (0)' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Descartados (0)' }));
  await expect(
    screen.findByRole('heading', { name: 'Nenhum lote descartado' }),
  ).resolves.toBeVisible();
  expect(screen.getByText(/podem? trazer qualquer um de volta/u)).toBeVisible();
});

test('moves a card without dragging and puts it back when the move fails', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const handle = await screen.findByRole('button', { name: /^Mover .*Rua Exemplo/u });
  fireEvent.click(handle);
  expect(handle).toHaveAttribute('aria-expanded', 'true');
  const menu = await screen.findByRole('menu', { name: 'Mover para' });
  expect(within(menu).queryByRole('menuitem', { name: 'Descoberto' })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(handle);
  await waitFor(() => {
    expect(screen.queryByRole('menu')).toBeNull();
  });
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Descartado' }));
  const dialog = await screen.findByRole('dialog', { name: 'Por que mover para Descartado?' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  await dialogClosed();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('offline');
    }),
  );
  fireEvent.click(handle);
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Em análise' }));
  await waitFor(() => {
    expect(
      within(columnNamed('A triar')).getByRole('link', { name: /Rua Exemplo/u }),
    ).toBeVisible();
  });
  await expect(screen.findByRole('alert')).resolves.toBeVisible();
});

test('shows the rules of each column and edits the saved search and the group vote', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  await screen.findByRole('button', { name: 'Regras e automação' });
  const rules = await openDialog(document.body, 'Regras e automação');
  await expect(within(rules).findByText('Regras por coluna')).resolves.toBeVisible();
  const diligence = within(rules).getByRole('button', { name: 'Diligência' });
  expect(diligence).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(diligence);
  await expect(
    within(rules).findByText('Os links do edital e da matrícula estão registrados'),
  ).resolves.toBeVisible();
  expect(diligence).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(within(rules).getByRole('button', { name: 'Descoberto' }));
  const search = await openDialog(rules, /^Busca salva/u, 'Editar busca salva');
  fireEvent.input(within(search).getByLabelText('Estados, separados por vírgula'), {
    target: { value: 'se, al' },
  });
  fireEvent.input(within(search).getByLabelText(/^Cidades/u), {
    target: { value: 'Aracaju, , Maceió' },
  });
  fireEvent.click(within(search).getByRole('checkbox', { name: 'Apartamento' }));
  fireEvent.input(within(search).getByLabelText('Preço máximo (R$)'), {
    target: { value: '150.000,00' },
  });
  fireEvent.click(within(search).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Editar busca salva' })).toBeNull();
  });
  await waitFor(() => {
    expect(within(rules).getByRole('button', { name: /^Busca salva/u })).toHaveTextContent(
      'SE, AL, Aracaju, Maceió',
    );
  });
  expect(screen.getByRole('dialog', { name: 'Regras e automação' })).toBeVisible();
  const [vote] = within(rules).getAllByRole('combobox');
  await chooseOption(vote ?? rules, 'Maioria das cotas');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(rules).getByRole('button', { name: 'Salvar' }));
  await expect(screen.findByText('Regras salvas.')).resolves.toBeVisible();
  const reopened = await openDialog(document.body, 'Regras e automação');
  const [savedVote] = await within(reopened).findAllByRole('combobox');
  expect(savedVote).toHaveTextContent('Maioria das cotas');
  await chooseOption(savedVote ?? reopened, 'Todos');
  fireEvent.click(within(reopened).getByRole('button', { name: 'Cancelar' }));
  const ask = await screen.findByRole('alertdialog', { name: 'Descartar alterações?' });
  fireEvent.click(within(ask).getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Descartar alterações?' })).toBeNull();
  });
  fireEvent.click(within(reopened).getByRole('button', { name: 'Cancelar' }));
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: 'Descartar alterações?' })).getByRole(
      'button',
      { name: 'Confirmar' },
    ),
  );
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Regras e automação' })).toBeNull();
  });
  const third = await openDialog(document.body, 'Regras e automação');
  await within(third).findAllByRole('combobox');
  fireEvent.click(within(third).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Regras e automação' })).toBeNull();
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
