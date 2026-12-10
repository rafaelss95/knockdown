import { fireEvent, screen, waitFor, within } from '@solidjs/testing-library';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api.ts';
import { runDailyJob } from '#source/application/board-automation.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client.ts';
import { referenceDeal } from '#tests/support/deal-setup.ts';

const FIRST_EMAIL = 'first@example.test';
const PRICE_IN_CENTS = 9_000_000;
const TICK_COUNT = 3;

async function openReferenceLot(): Promise<ReferenceLot> {
  const { opportunity, ports } = await referenceDeal();
  const worker = serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
  return { groupId: opportunity.groupId, opportunityId: opportunity.id, requests: worker.requests };
}

async function newLotId(worker: ReturnType<typeof serveLocalWorker>): Promise<string> {
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  const created = await jsonOf<CreatedLot>(
    client.post(`${groupPath}/opportunities`, {
      address: 'Rua A, 1',
      city: 'Aracaju',
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'se',
    }),
  );
  return created.opportunity.id;
}

function section(name: string): HTMLElement {
  const heading = screen.getAllByRole('heading', { name }).at(-1);
  return heading?.closest('section') ?? document.body;
}

test('shows the summary, the ruler, the results, and the break-even points of a lot', async () => {
  const lot = await openReferenceLot();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Apartamento · Rua Exemplo, 100, Apto 201',
  );
  expect(document.title).toBe('Apartamento · Rua Exemplo, 100, Apto 201 · knockdown');
  expect(screen.getByRole('link', { name: 'Dossiê' })).toHaveAttribute(
    'href',
    `/opportunities/${lot.opportunityId}/dossier`,
  );
  expect(screen.getByRole('link', { name: 'Baixar a planilha de custos' })).toHaveAttribute(
    'href',
    `/api/opportunities/${lot.opportunityId}/costs.csv`,
  );
  await waitFor(() => {
    expect(within(appBar()).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
      'href',
      `/groups/${lot.groupId}`,
    );
  });
  const ruler = section('Régua do negócio');
  expect(ruler.querySelectorAll('rect.tick')).toHaveLength(TICK_COUNT);
  expect(within(ruler).getByLabelText('Lance')).toHaveValue('78556.78');
  const results = section('Pontos de equilíbrio').textContent ?? '';
  expect(document.body).toHaveTextContent('16,94%');
  expect(document.body).toHaveTextContent('68,12%');
  expect(document.body).toHaveTextContent('R$ 101.425,89');
  expect(results.length).toBeGreaterThan(0);
  const cases = screen.getByRole('heading', { level: 3, name: 'Cenários' }).nextElementSibling;
  expect(cases).not.toBeNull();
  for (const name of ['Otimista', 'Provável', 'Pessimista']) {
    expect(within(cases as HTMLElement).getByRole('rowheader', { name })).toBeInTheDocument();
  }
  expect(screen.getAllByText('Retorno ao ano').length).toBeGreaterThan(0);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('tests another bid on the ruler without saving it', async () => {
  const lot = await openReferenceLot();
  const ruler = section('Régua do negócio');
  const hammer = within(ruler).getByLabelText('Lance');
  fireEvent.input(hammer, { target: { value: '100000.00' } });
  await waitFor(() => {
    expect(ruler.querySelector('[data-part="bid"]')).toHaveTextContent('R$ 100.000,00');
  });
  expect(lot.requests).toContain(
    `GET /api/opportunities/${lot.opportunityId}/simulation?bid=10000000`,
  );
  fireEvent.keyDown(hammer, { key: 'PageDown' });
  await waitFor(() => {
    expect(ruler.querySelector('[data-part="bid"]')).toHaveTextContent('R$ 99.000,00');
  });
  fireEvent.keyDown(hammer, { key: 'ArrowLeft' });
  fireEvent.click(within(ruler).getByRole('button', { name: 'Testar este lance' }));
  await waitFor(() => {
    expect(lot.requests.filter((request) => request.includes('simulation'))).toHaveLength(
      TICK_COUNT,
    );
  });
});

test('saves the scenario and shows what is missing to calculate', async () => {
  await openReferenceLot();
  const salePrice = within(section('Cenário')).getByLabelText('Preço de venda');
  fireEvent.input(salePrice, { target: { value: '' } });
  fireEvent.click(within(section('Cenário')).getByRole('button', { name: 'Salvar' }));
  await expect(screen.findByText(/Não calculado, falta/u)).resolves.toHaveTextContent(
    'Preço de venda',
  );
  expect(screen.getAllByText('Não calculado').length).toBeGreaterThan(0);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('adds, edits, and removes a cost line', async () => {
  await openReferenceLot();
  const sheet = section('Planilha de custos');
  const newLabel = within(sheet).getAllByLabelText('Nome').at(-1) ?? sheet;
  const form = newLabel.closest('form') ?? sheet;
  fireEvent.input(newLabel, { target: { value: 'Reforma da cozinha' } });
  fireEvent.input(within(form).getByLabelText('Valor / Taxa'), {
    target: { value: '10.000,00' },
  });
  fireEvent.click(within(form).getByRole('button', { name: 'Salvar' }));
  fireEvent.change(within(form).getByLabelText('Evidência'), { target: { value: 'confirmed' } });
  const added = await screen.findByText('Reforma da cozinha');
  expect(within(form).getByLabelText('Nome')).toHaveValue('');
  expect(within(form).getByLabelText('Evidência')).toHaveValue('confirmed');
  const item = added.closest('li') ?? sheet;
  expect(item).toHaveTextContent('R$ 10.000,00');
  fireEvent.input(within(item).getByLabelText('Nome'), { target: { value: 'Pintura' } });
  fireEvent.click(within(item).getByRole('button', { name: 'Salvar' }));
  await expect(screen.findByText('Pintura')).resolves.toBeVisible();
  fireEvent.click(
    within(screen.getByText('Pintura').closest('li') ?? sheet).getByRole('button', {
      name: 'Remover',
    }),
  );
  await waitFor(() => {
    expect(screen.queryByText('Pintura')).toBeNull();
  });
  fireEvent.submit(
    within(section('Planilha de custos'))
      .getAllByRole('button', { name: 'Salvar' })
      .at(-1)
      ?.closest('form') ?? sheet,
  );
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Digite um nome para a linha de custo.',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('resumes the automatic moves of a held lot and waits for a scenario', async () => {
  const worker = serveLocalWorker();
  const opportunityId = await newLotId(worker);
  const client = apiClient(worker.ports);
  const lotPath = `/api/opportunities/${opportunityId}`;
  await client.post(`${lotPath}/votes`, { choice: 'for', subject: 'triage' });
  await client.post(`${lotPath}/documents`, {
    noticeLink: 'https://example.test/notice.pdf',
    propertyRecordLink: 'https://example.test/record.pdf',
  });
  await runDailyJob(worker.ports);
  await client.post(`${lotPath}/move/undo`, {});
  openApplication(`/opportunities/${opportunityId}`);
  const resume = await screen.findByRole('button', { name: 'Retomar os movimentos automáticos' });
  expect(screen.getByText(/Não calculado, falta/u)).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Régua do negócio' })).toBeNull();
  fireEvent.click(resume);
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Retomar os movimentos automáticos' })).toBeNull();
  });
  expect(document.querySelector('header.lot-header .label')).toHaveTextContent('Diligência');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

type ReferenceLot = {
  groupId: string;
  opportunityId: string;
  requests: string[];
};
