import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { runDailyJob } from '#source/application/funnel-automation';
import { copy, pageTitle, problemTexts } from '#source/client/copy';
import { funnelColumnLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel, scenarioCaseLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { ScenarioCase } from '#source/domain/scenario-cases';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
  loadedDialog,
  moneyLabel,
  openDialog,
  startingWith,
} from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { sectionNamed } from '#tests/client/sections';
import { apiClient, groupWithHouse } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleAddress } from '#tests/support/ports';

const CASE_NAMES = [ScenarioCase.OPTIMISTIC, ScenarioCase.LIKELY, ScenarioCase.PESSIMISTIC].map(
  (scenarioCase) => scenarioCaseLabel(scenarioCase),
);
const COST_LINE = 'Reforma da cozinha';
const FIRST_EMAIL = 'first@example.test';
const LOT_TITLE = `${propertyKindLabel(PropertyKind.APARTMENT)} · ${sampleAddress}`;
const TICK_COUNT = 3;

async function openReferenceLot(): Promise<ReferenceLot> {
  const { opportunity, ports } = await referenceDeal();
  const worker = serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
  return { groupId: opportunity.groupId, opportunityId: opportunity.id, requests: worker.requests };
}

async function newLotId(worker: ReturnType<typeof serveLocalWorker>): Promise<string> {
  const { opportunityId } = await groupWithHouse(worker.ports);
  return opportunityId;
}

function section(name: string): HTMLElement {
  return sectionNamed(name);
}

test('shows the summary, the ruler, the results, and the break-even points of a lot', async () => {
  const lot = await openReferenceLot();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    startingWith(propertyKindLabel(PropertyKind.APARTMENT)),
  );
  expect(document.title).toBe(pageTitle(LOT_TITLE));
  expect(screen.getByRole('link', { name: screenCopy.dossier.title })).toHaveAttribute(
    'href',
    `/opportunities/${lot.opportunityId}/dossier`,
  );
  expect(screen.getByRole('link', { name: screenCopy.cost.download })).toHaveAttribute(
    'href',
    `/api/opportunities/${lot.opportunityId}/costs.csv`,
  );
  await waitFor(() => {
    expect(within(appBar()).getByRole('link', { name: copy.lot.title })).toHaveAttribute(
      'href',
      `/groups/${lot.groupId}`,
    );
  });
  const ruler = section(screenCopy.verdict.ruler);
  expect(ruler.querySelectorAll('rect.segment-bar-mark:not([data-weight="strong"])')).toHaveLength(
    TICK_COUNT,
  );
  expect(within(ruler).getByRole('slider', { name: copy.bid.amount })).toHaveValue('78556.78');
  const sideCases = section(screenCopy.scenario.cases);
  expect(within(sideCases).queryByRole('table')).toBeNull();
  expect(within(sideCases).queryByRole('button', { name: copy.view.table })).toBeNull();
  for (const name of CASE_NAMES) {
    expect(within(sideCases).getByText(name)).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabCheck }));
  const breakEven = await screen.findByText(screenCopy.scenario.breakEvenTitle);
  const results = breakEven.textContent ?? '';
  expect(document.body).toHaveTextContent('16,94%');
  expect(document.body).toHaveTextContent('68,12%');
  expect(document.body).toHaveTextContent('R$ 101.425,89');
  expect(results.length).toBeGreaterThan(0);
  const cases = screen.getByRole('heading', {
    level: 3,
    name: screenCopy.scenario.cases,
  }).nextElementSibling;
  if (!(cases instanceof HTMLElement)) {
    throw new TypeError('The cases heading has no section after it');
  }
  expect(within(cases).queryByRole('table')).toBeNull();
  for (const name of CASE_NAMES) {
    expect(within(cases).getByText(name)).toBeInTheDocument();
  }
  expect(screen.getAllByText(screenCopy.verdict.annualizedReturn).length).toBeGreaterThan(0);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('tests another bid on the ruler and uses it in the scenario', async () => {
  const lot = await openReferenceLot();
  const ruler = section(screenCopy.verdict.ruler);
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
  expect(section(screenCopy.scenario.title)).toHaveTextContent('R$ 98.900,00');
});

test('saves the scenario and shows what is missing to calculate', async () => {
  await openReferenceLot();
  const scenario = await openDialog(section(screenCopy.scenario.title), screenCopy.scenario.edit);
  fireEvent.input(within(scenario).getByLabelText(moneyLabel(copy.lot.salePrice)), {
    target: { value: '' },
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(scenario).getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByText(startingWith(screenCopy.scenario.missingInput)),
  ).resolves.toHaveTextContent(copy.lot.salePrice);
  expect(screen.getAllByText(screenCopy.verdict.calculationPending).length).toBeGreaterThan(0);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('adds, edits, and removes a cost line', async () => {
  await openReferenceLot();
  const form = await openDialog(section(screenCopy.cost.sheet), screenCopy.cost.addLine);
  fireEvent.input(within(form).getByLabelText(copy.common.label), { target: { value: COST_LINE } });
  fireEvent.input(within(form).getByLabelText(`${copy.common.amount} / ${copy.common.rate}`), {
    target: { value: '10.000,00' },
  });
  await chooseOption(
    within(form).getByLabelText(screenCopy.review.evidence),
    screenCopy.onboarding.classConfirmed,
  );
  fireEvent.input(within(form).getByLabelText(copy.lot.source), { target: { value: 'Orçamento' } });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(form).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const added = await within(section(screenCopy.cost.sheet)).findByText(COST_LINE);
  const item = added.closest('li') ?? document.body;
  expect(item).toHaveTextContent('R$ 10.000,00');
  expect(item).toHaveTextContent(screenCopy.onboarding.classConfirmed);
  fireEvent.click(within(item).getByRole('button'));
  const edit = await loadedDialog(await screen.findByRole('dialog', { name: COST_LINE }));
  fireEvent.input(within(edit).getByLabelText(copy.common.label), { target: { value: 'Pintura' } });
  fireEvent.click(within(edit).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const painted = await within(section(screenCopy.cost.sheet)).findByText('Pintura');
  fireEvent.click(within(painted.closest('li') ?? document.body).getByRole('button'));
  const removal = await loadedDialog(await screen.findByRole('dialog', { name: 'Pintura' }));
  fireEvent.click(within(removal).getByRole('button', { name: copy.action.remove }));
  fireEvent.keyDown(removal, { key: 'Escape' });
  await dialogClosed();
  await waitFor(() => {
    expect(within(section(screenCopy.cost.sheet)).queryByText('Pintura')).toBeNull();
  });
  const blank = await openDialog(section(screenCopy.cost.sheet), screenCopy.cost.addLine);
  fireEvent.submit(
    within(blank).getByRole('button', { name: copy.action.save }).closest('form') ?? blank,
  );
  await expect(within(blank).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts.label ?? '',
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
  const resume = await screen.findByRole('button', { name: copy.funnel.resumeMoves });
  expect(screen.getByText(startingWith(screenCopy.scenario.missingInput))).toBeVisible();
  expect(screen.queryByRole('heading', { name: screenCopy.verdict.ruler })).toBeNull();
  fireEvent.click(resume);
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: copy.funnel.resumeMoves })).toBeNull();
  });
  expect(
    screen.getByText(funnelColumnLabel(FunnelColumn.DILIGENCE), { selector: '.pill' }),
  ).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

type ReferenceLot = { groupId: string; opportunityId: string; requests: string[] };

function figureValue(container: HTMLElement, label: string): Element | null {
  const term = [...container.querySelectorAll('dt')].find((each) => each.textContent === label);
  return term?.nextElementSibling ?? null;
}
