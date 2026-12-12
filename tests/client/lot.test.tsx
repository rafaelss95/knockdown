import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { runDailyJob } from '#source/application/pipeline-automation';
import { copy, pipelineColumnLabel } from '#source/client/copy';
import { PipelineColumn } from '#source/domain/pipeline';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, dialogClosed, loadedDialog, openDialog } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { sectionNamed } from '#tests/client/sections';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleCity, sampleStreetAddress } from '#tests/support/fake';
import { sampleAddress } from '#tests/support/ports';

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
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  return created.opportunity.id;
}

function section(name: string): HTMLElement {
  return sectionNamed(name);
}

test('shows the summary, the ruler, the results, and the break-even points of a lot', async () => {
  const lot = await openReferenceLot();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Apartamento/u);
  expect(document.title).toBe(`Apartamento · ${sampleAddress} · knockdown`);
  expect(screen.getByRole('link', { name: copy.dossier.title })).toHaveAttribute(
    'href',
    `/opportunities/${lot.opportunityId}/dossier`,
  );
  expect(screen.getByRole('link', { name: copy.cost.download })).toHaveAttribute(
    'href',
    `/api/opportunities/${lot.opportunityId}/costs.csv`,
  );
  await waitFor(() => {
    expect(within(appBar()).getByRole('link', { name: copy.lot.title })).toHaveAttribute(
      'href',
      `/groups/${lot.groupId}`,
    );
  });
  const ruler = section(copy.verdict.ruler);
  expect(ruler.querySelectorAll('rect.segment-bar-mark:not([data-weight="strong"])')).toHaveLength(
    TICK_COUNT,
  );
  expect(within(ruler).getByRole('slider', { name: copy.bid.amount })).toHaveValue('78556.78');
  const sideCases = section(copy.scenario.cases);
  expect(within(sideCases).queryByRole('table')).toBeNull();
  expect(within(sideCases).queryByRole('button', { name: copy.view.table })).toBeNull();
  for (const name of ['Otimista', 'Provável', 'Pessimista']) {
    expect(within(sideCases).getByText(name)).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabCheck }));
  const breakEven = await screen.findByText(copy.scenario.breakEvenTitle);
  const results = breakEven.textContent ?? '';
  expect(document.body).toHaveTextContent('16,94%');
  expect(document.body).toHaveTextContent('68,12%');
  expect(document.body).toHaveTextContent('R$ 101.425,89');
  expect(results.length).toBeGreaterThan(0);
  const cases = screen.getByRole('heading', {
    level: 3,
    name: copy.scenario.cases,
  }).nextElementSibling;
  expect(cases).not.toBeNull();
  expect(within(cases as HTMLElement).queryByRole('table')).toBeNull();
  for (const name of ['Otimista', 'Provável', 'Pessimista']) {
    expect(within(cases as HTMLElement).getByText(name)).toBeInTheDocument();
  }
  expect(screen.getAllByText(copy.verdict.annualizedReturn).length).toBeGreaterThan(0);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('tests another bid on the ruler and uses it in the scenario', async () => {
  const lot = await openReferenceLot();
  const ruler = section(copy.verdict.ruler);
  const hammer = within(ruler).getByRole('slider', { name: copy.bid.amount });
  fireEvent.change(hammer, { target: { value: '100000' } });
  await waitFor(() => {
    expect(figureValue(ruler, copy.bid.amount)).toHaveTextContent('R$ 100.000,00');
  });
  expect(lot.requests).toContain(
    `GET /api/opportunities/${lot.opportunityId}/simulation?bid=10000000`,
  );
  fireEvent.keyDown(hammer, { key: 'PageDown' });
  await waitFor(() => {
    expect(figureValue(ruler, copy.bid.amount)).toHaveTextContent('R$ 99.000,00');
  });
  fireEvent.keyDown(hammer, { key: 'ArrowLeft' });
  await waitFor(() => {
    expect(lot.requests.filter((request) => request.includes('simulation'))).toHaveLength(
      TICK_COUNT,
    );
  });
  fireEvent.click(within(ruler).getByRole('button', { name: copy.bid.applyToScenario }));
  await expect(screen.findByText(copy.bid.usedInScenario)).resolves.toBeVisible();
  expect(section(copy.scenario.title)).toHaveTextContent('R$ 98.900,00');
});

test('saves the scenario and shows what is missing to calculate', async () => {
  await openReferenceLot();
  const scenario = await openDialog(section(copy.scenario.title), copy.scenario.edit);
  fireEvent.input(within(scenario).getByLabelText('Preço de venda (R$)'), {
    target: { value: '' },
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(scenario).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(/Não calculado, falta/u)).resolves.toHaveTextContent(
    copy.lot.salePrice,
  );
  expect(screen.getAllByText(copy.verdict.calculationPending).length).toBeGreaterThan(0);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('adds, edits, and removes a cost line', async () => {
  await openReferenceLot();
  const form = await openDialog(section(copy.cost.sheet), copy.cost.addLine);
  fireEvent.input(within(form).getByLabelText(copy.common.label), {
    target: { value: 'Reforma da cozinha' },
  });
  fireEvent.input(within(form).getByLabelText('Valor / Taxa'), {
    target: { value: '10.000,00' },
  });
  await chooseOption(
    within(form).getByLabelText(copy.review.evidence),
    copy.onboarding.classConfirmed,
  );
  fireEvent.input(within(form).getByLabelText(copy.lot.source), { target: { value: 'Orçamento' } });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(form).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const added = await within(section(copy.cost.sheet)).findByText('Reforma da cozinha');
  const item = added.closest('li') ?? document.body;
  expect(item).toHaveTextContent('R$ 10.000,00');
  expect(item).toHaveTextContent(copy.onboarding.classConfirmed);
  fireEvent.click(within(item).getByRole('button'));
  const edit = await loadedDialog(
    await screen.findByRole('dialog', { name: 'Reforma da cozinha' }),
  );
  fireEvent.input(within(edit).getByLabelText(copy.common.label), { target: { value: 'Pintura' } });
  fireEvent.click(within(edit).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const painted = await within(section(copy.cost.sheet)).findByText('Pintura');
  fireEvent.click(within(painted.closest('li') ?? document.body).getByRole('button'));
  const removal = await loadedDialog(await screen.findByRole('dialog', { name: 'Pintura' }));
  fireEvent.click(within(removal).getByRole('button', { name: copy.action.remove }));
  fireEvent.keyDown(removal, { key: 'Escape' });
  await dialogClosed();
  await waitFor(() => {
    expect(within(section(copy.cost.sheet)).queryByText('Pintura')).toBeNull();
  });
  const blank = await openDialog(section(copy.cost.sheet), copy.cost.addLine);
  fireEvent.submit(
    within(blank).getByRole('button', { name: copy.action.save }).closest('form') ?? blank,
  );
  await expect(within(blank).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um nome para a linha de custo.',
  );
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
  const resume = await screen.findByRole('button', { name: copy.pipeline.resumeMoves });
  expect(screen.getByText(/Não calculado, falta/u)).toBeVisible();
  expect(screen.queryByRole('heading', { name: copy.verdict.ruler })).toBeNull();
  fireEvent.click(resume);
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: copy.pipeline.resumeMoves })).toBeNull();
  });
  expect(
    screen.getByText(pipelineColumnLabel(PipelineColumn.DILIGENCE), { selector: '.pill' }),
  ).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

type ReferenceLot = {
  groupId: string;
  opportunityId: string;
  requests: string[];
};

function figureValue(container: HTMLElement, label: string): Element | null {
  const term = [...container.querySelectorAll('dt')].find((each) => each.textContent === label);
  return term?.nextElementSibling ?? null;
}
