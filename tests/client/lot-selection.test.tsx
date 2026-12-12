import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import {
  archiveTitle,
  classificationTitle,
  classifiedText,
  copy,
  lotStatusLabel,
  pipelineColumnLabel,
  problemText,
  restoredDoneText,
  selectedLotsText,
  selectLotText,
} from '#source/client/copy';
import { SelectionProblem } from '#source/domain/lot-selection';
import { LotStatus } from '#source/domain/lot-status';
import { PipelineColumn } from '#source/domain/pipeline';
import { markupProblems } from '#tests/client/clean-markup';
import { loadedDialog, shownToast, toggleOptions } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { smallScreen } from '#tests/client/small-screen';
import { apiClient, newGroupPath } from '#tests/support/api-client';
import { fakeAddresses, fakeSource } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const OWNER_EMAIL = 'owner@example.test';
const ARCHIVED_COUNT = 2;
const CHOSEN_COUNT = 2;
const ROWS_LEFT_COUNT = 2;
const LOT_COUNT = 3;
const streets = fakeAddresses(LOT_COUNT);

async function groupWithThreeLots(): Promise<GroupSetup> {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const lots = streets.map((address, index) =>
    sampleLot({ address, sourceIdentifier: `30000000000${String(index)}` }),
  );
  await importLots(worker.ports, owner, groupId, lots, 'list.csv');
  return { groupId, ports: worker.ports, requests: worker.requests };
}

async function startSelecting(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: copy.action.select }));
}

function lotCheck(street: string): HTMLElement {
  return screen.getByRole('checkbox', { name: `Selecionar Apartamento · ${street}` });
}

async function columnOf(ports: Ports, groupId: string, street: string): Promise<string> {
  const opportunities = await ports.opportunities.forGroup(groupId);
  return (
    opportunities.find((opportunity) => opportunity.lot.address === street)?.pipelineColumn ?? ''
  );
}

function selectionBar(): HTMLElement {
  return screen.getByText(/selecionados?$/u).closest('[data-look="floating"]') ?? document.body;
}

test('moves the chosen lots to a column and asks why before a move that goes back', async () => {
  const { groupId, ports, requests } = await groupWithThreeLots();
  const [first = '', second = '', third = ''] = streets;
  openApplication(`/groups/${groupId}`);
  await startSelecting();
  fireEvent.click(
    await screen.findByRole('checkbox', { name: `Selecionar Apartamento · ${first}` }),
  );
  fireEvent.click(lotCheck(second));
  expect(screen.getByText('2 lotes selecionados')).toBeVisible();
  expect(lotCheck(second).closest('tr')).toHaveAttribute('data-selected', 'true');
  expect(lotCheck(third).closest('tr')).not.toHaveAttribute('data-selected');
  expect(selectionBar().compareDocumentPosition(lotCheck(third))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.pipeline.classify }));
  await expect(screen.findByText('Aplicar aos 2 selecionados')).resolves.toBeVisible();
  fireEvent.click(
    screen.getByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DILIGENCE) }),
  );
  await expect(screen.findByText('2 lotes movidos para Diligência.')).resolves.toBeVisible();
  await waitFor(() => {
    expect(screen.queryByText(/selecionados?$/u)).toBeNull();
  });
  await expect(columnOf(ports, groupId, second)).resolves.toBe(PipelineColumn.DILIGENCE);
  await expect(columnOf(ports, groupId, third)).resolves.not.toBe(PipelineColumn.DILIGENCE);
  await startSelecting();
  fireEvent.click(lotCheck(third));
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.pipeline.classify }));
  fireEvent.click(
    await screen.findByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DILIGENCE) }),
  );
  expect(
    within(selectionBar()).getByRole('button', { name: copy.action.archive }),
  ).not.toHaveAttribute('aria-busy', 'true');
  await expect(
    screen.findByText(classifiedText(PipelineColumn.DILIGENCE, 1)),
  ).resolves.toBeVisible();
  await expect(columnOf(ports, groupId, third)).resolves.toBe(PipelineColumn.DILIGENCE);
  await startSelecting();
  fireEvent.click(
    await screen.findByRole('checkbox', { name: `Selecionar Apartamento · ${first}` }),
  );
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.pipeline.classify }));
  await expect(screen.findByText('Aplicar ao lote selecionado')).resolves.toBeVisible();
  const classifyCount = requests.filter((request) => request.includes('/classify')).length;
  fireEvent.click(
    screen.getByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DISCOVERED) }),
  );
  const dialog = await loadedDialog(
    await screen.findByRole('dialog', {
      name: classificationTitle(1),
    }),
  );
  expect(requests.filter((request) => request.includes('/classify'))).toHaveLength(classifyCount);
  fireEvent.input(within(dialog).getByLabelText(copy.common.reason), {
    target: { value: fakeSource() },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText('1 lote movido para Descoberto.')).resolves.toBeVisible();
  await expect(columnOf(ports, groupId, first)).resolves.toBe(PipelineColumn.DISCOVERED);
});

test('archives the chosen lots, shows them with the status filter, and restores them', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = '', second = '', third = ''] = streets;
  openApplication(`/groups/${groupId}`);
  await startSelecting();
  fireEvent.click(await screen.findByRole('checkbox', { name: copy.lot.selectShown }));
  expect(screen.getByText('3 lotes selecionados')).toBeVisible();
  fireEvent.click(lotCheck(third));
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.action.clearSelection }));
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
  fireEvent.click(lotCheck(first));
  fireEvent.click(lotCheck(second));
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.action.archive }));
  const confirmation = await screen.findByRole('alertdialog', {
    name: archiveTitle(ARCHIVED_COUNT),
  });
  fireEvent.click(within(confirmation).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText('2 lotes arquivados.')).resolves.toBeVisible();
  await waitFor(() => {
    expect(screen.queryAllByRole('row')).toHaveLength(ROWS_LEFT_COUNT);
  });
  await startSelecting();
  expect(screen.queryByRole('checkbox', { name: `Selecionar Apartamento · ${first}` })).toBeNull();
  expect(lotCheck(third)).toBeVisible();
  await toggleOptions(statusChip(), [lotStatusLabel(LotStatus.ARCHIVED)]);
  await waitFor(() => {
    expect(window.location.search).toBe('?status=active&status=archived');
  });
  await waitFor(() => {
    expect(screen.getAllByText(copy.lot.archivedBadge)).toHaveLength(ARCHIVED_COUNT);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(screen.getAllByText(/^arquivado em \d{2}\/\d{2} por owner$/u)).toHaveLength(
      ARCHIVED_COUNT,
    );
  });
  await startSelecting();
  await toggleOptions(statusChip(), [lotStatusLabel(LotStatus.ACTIVE)]);
  await waitFor(() => {
    expect(window.location.search).toBe('?status=archived');
  });
  await waitFor(() => {
    expect(screen.queryAllByRole('row')).toHaveLength(ROWS_LEFT_COUNT + 1);
  });
  fireEvent.click(await screen.findByRole('checkbox', { name: copy.lot.selectShown }));
  expect(within(selectionBar()).queryByRole('button', { name: copy.action.archive })).toBeNull();
  expect(within(selectionBar()).queryByRole('button', { name: copy.pipeline.classify })).toBeNull();
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.action.restore }));
  await expect(screen.findByText(restoredDoneText(ARCHIVED_COUNT))).resolves.toBeVisible();
  const opportunities = await ports.opportunities.forGroup(groupId);
  expect(opportunities.map((opportunity) => opportunity.archive)).toEqual([null, null, null]);
});

test('opens the selection bar at once and lets an empty choice be pressed', async () => {
  const { groupId } = await groupWithThreeLots();
  openApplication(`/groups/${groupId}`);
  await startSelecting();
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
  expect(screen.getByRole('button', { name: copy.action.cancel })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(
    within(selectionBar()).queryByRole('button', { name: copy.action.clearSelection }),
  ).toBeNull();
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.action.archive }));
  await expect(shownToast()).resolves.toHaveTextContent(problemText(SelectionProblem.SELECTION));
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(screen.queryByText(selectedLotsText(0))).toBeNull();
  });
});

test('opens the old address of the archived lots as the list with the archived filter', async () => {
  const { groupId } = await groupWithThreeLots();
  openApplication(`/groups/${groupId}/archived`);
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/groups/${groupId}`);
  });
  expect(window.location.search).toBe('?status=archived');
  await expect(screen.findByText(copy.filter.empty)).resolves.toBeVisible();
});

function statusChip(): HTMLElement {
  return screen.getByRole('combobox', { name: copy.common.status });
}

test('chooses lots on the cards of a small screen', async () => {
  smallScreen();
  const { groupId } = await groupWithThreeLots();
  const [first = ''] = streets;
  openApplication(`/groups/${groupId}`);
  await startSelecting();
  fireEvent.click(
    await screen.findByRole('checkbox', { name: `Selecionar Apartamento · ${first}` }),
  );
  expect(screen.getByText('1 lote selecionado')).toBeVisible();
  expect(lotCheck(first).closest('li')).toHaveAttribute('data-selected', 'true');
  fireEvent.click(lotCheck(first));
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
  const all = within(selectionBar()).getByRole('checkbox', { name: copy.lot.selectShown });
  fireEvent.click(all);
  expect(screen.getByText(selectedLotsText(LOT_COUNT))).toBeVisible();
  expect(all).toBeChecked();
  fireEvent.click(all);
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
});

test('shows the problem when the lots cannot be archived', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = ''] = streets;
  openApplication(`/groups/${groupId}`);
  await startSelecting();
  fireEvent.click(
    await screen.findByRole('checkbox', { name: `Selecionar Apartamento · ${first}` }),
  );
  const opportunities = await ports.opportunities.forGroup(groupId);
  const lot = opportunities.find((opportunity) => opportunity.lot.address === first);
  await ports.opportunities.changeArchive({
    activities: [],
    archive: { archivedAt: '2026-12-11T07:00:00.000Z', archivedBy: lot?.createdBy ?? '' },
    opportunityIds: [lot?.id ?? ''],
    stamp: { at: '2026-12-11T07:00:00.000Z', by: lot?.createdBy ?? '' },
  });
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.pipeline.classify }));
  fireEvent.click(
    await screen.findByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DILIGENCE) }),
  );
  await expect(screen.findByText(/Este lote está arquivado/u)).resolves.toBeVisible();
});

test('shows the checks only while selecting and leaves no link or triage behind them', async () => {
  const { groupId } = await groupWithThreeLots();
  const [first = '', second = ''] = streets;
  const firstName = selectLotText(`Apartamento · ${first}`);
  openApplication(`/groups/${groupId}`);
  const select = await screen.findByRole('button', { name: copy.action.select });
  expect(screen.queryByRole('checkbox', { name: firstName })).toBeNull();
  const rows = screen.getAllByRole('row');
  expect(rows.some((row) => row.querySelector('a.stretched-link') != null)).toBe(true);
  expect(
    screen.getAllByRole('button', { name: new RegExp(copy.pipeline.triageDiscard, 'u') }),
  ).toHaveLength(streets.length);
  fireEvent.click(select);
  const cancel = screen.getByRole('button', { name: copy.action.cancel });
  expect(
    screen.getAllByRole('row').some((row) => row.querySelector('a.stretched-link') != null),
  ).toBe(false);
  expect(
    screen.queryAllByRole('button', { name: new RegExp(copy.pipeline.triageDiscard, 'u') }),
  ).toEqual([]);
  fireEvent.click(screen.getByRole('checkbox', { name: firstName }));
  fireEvent.click(lotCheck(second));
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(cancel);
  expect(screen.queryByText(selectedLotsText(CHOSEN_COUNT))).toBeNull();
  expect(screen.queryByRole('checkbox', { name: firstName })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.select }));
  expect(screen.getByRole('checkbox', { name: firstName })).toHaveAttribute(
    'aria-checked',
    'false',
  );
});

type GroupSetup = {
  groupId: string;
  ports: Ports;
  requests: readonly string[];
};

test('marks an archived lot on its page and restores it from there', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = ''] = streets;
  const opportunities = await ports.opportunities.forGroup(groupId);
  const lot = opportunities.find((opportunity) => opportunity.lot.address === first);
  await ports.opportunities.changeArchive({
    activities: [],
    archive: { archivedAt: '2026-12-10T15:00:00.000Z', archivedBy: lot?.createdBy ?? '' },
    opportunityIds: [lot?.id ?? ''],
    stamp: { at: '2026-12-10T15:00:00.000Z', by: lot?.createdBy ?? '' },
  });
  openApplication(`/opportunities/${lot?.id ?? ''}`);
  await expect(
    screen.findByText(
      'Este lote está arquivado desde 10/12. Ele saiu da lista e do quadro, mas nada foi apagado.',
    ),
  ).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.action.restore }));
  await waitFor(() => {
    expect(screen.queryByText(/Este lote está arquivado/u)).toBeNull();
  });
  await expect(ports.opportunities.find(lot?.id ?? '')).resolves.toMatchObject({ archive: null });
});
