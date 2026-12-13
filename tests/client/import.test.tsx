import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { caixaHeadings } from '#source/client/texts/content';
import { rowProblemLabel } from '#source/client/texts/group-labels';
import { listDownloadPendingText } from '#source/client/texts/sentences';
import { RowProblem } from '#source/contract/list-import';
import { markupProblems } from '#tests/client/clean-markup';
import { loadedDialog, startingWith } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { workerGroup } from '#tests/client/worker-lots';
import { repositoryRoot } from '#tests/repository-root';
import { apiClient, newGroupPath } from '#tests/support/api-client';

const { readFileSync } = process.getBuiltinModule('node:fs');
const nodePath = process.getBuiltinModule('node:path');
const RETRY_WAIT_IN_MILLISECONDS = 5000;
const LAST_REQUEST_COUNT = 2;
const FAILURE_COUNT = 4;
const FOREIGN_LIST = 'nome;idade\nAna;30\n';
const SAVED_STATES = ['TO', 'PI'];

async function openImport(): Promise<ReturnType<typeof serveLocalWorker>> {
  const { groupPath, worker } = await workerGroup();
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/import`);
  fireEvent.click(await screen.findByRole('button', { name: copy.import.manual }));
  fireEvent.click(await screen.findByRole('menuitem', { name: startingWith(copy.import.sendCsv) }));
  await screen.findByLabelText(copy.import.file);
  return worker;
}

function choose(file: File): void {
  const input = screen.getByLabelText(copy.import.file);
  fireEvent.change(input, { target: { files: [file] } });
  fireEvent.submit(input.closest('form') ?? input);
}

function fixture(): File {
  const bytes = readFileSync(
    nodePath.join(repositoryRoot(), 'tests', 'fixtures', 'caixa-list-to.csv'),
  );
  return new File([bytes], 'list-to.csv', { type: 'text/csv' });
}

test('imports the CAIXA list in parts and shows what changed', async () => {
  const worker = await openImport();
  choose(fixture());
  await expect(screen.findByRole('heading', { name: copy.import.result })).resolves.toBeVisible();
  expect(document.body).toHaveTextContent(
    `${copy.import.fileLine} 8: ${rowProblemLabel(RowProblem.MISSING_IDENTIFIER)}`,
  );
  expect(worker.requests.filter((request) => request.endsWith('/import/parts'))).toHaveLength(1);
  const finish = worker.requests.findIndex((request) => request.endsWith('/import/finish'));
  expect(worker.requests.slice(finish, finish + LAST_REQUEST_COUNT)).toEqual([
    expect.stringMatching(/\/import\/finish$/u),
    expect.stringMatching(/\/settle$/u),
  ]);
  await waitFor(() => {
    expect(document.body).toHaveTextContent('list-to.csv');
  });
  expect(document.querySelector('progress')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(screen.queryByRole('button', { name: copy.action.close })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: copy.action.close }));
  await waitFor(() => {
    expect(screen.queryByLabelText(copy.import.file)).toBeNull();
  });
});

test('keeps the sent file and downloads it from the history of imports', async () => {
  const worker = await openImport();
  choose(fixture());
  await screen.findByRole('heading', { name: copy.import.result });
  fireEvent.click(screen.getByRole('button', { name: copy.action.close }));
  const download = await screen.findByRole('link', { name: copy.action.downloadFile });
  expect(screen.getByText(copy.import.runFileNote)).toBeVisible();
  const path = download.getAttribute('href') ?? '';
  expect(path).toMatch(/^\/api\/groups\/[\w-]+\/import-files\/[\w-]+$/u);
  const response = await fetch(path);
  expect(response.headers.get('Content-Disposition')).toContain('filename="list-to.csv"');
  const sent = new Uint8Array(await fixture().arrayBuffer());
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(sent);
  expect(
    worker.requests.some((request) => request.includes('/import-files?name=list-to.csv')),
  ).toBe(true);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('closes the CSV upload with the cancel button and no close button', async () => {
  await openImport();
  const dialog = screen.getByRole('dialog', { name: startingWith(copy.import.sendCsv) });
  expect(within(dialog).queryByRole('button', { name: copy.action.close })).toBeNull();
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: startingWith(copy.import.sendCsv) })).toBeNull();
  });
});

test('names the expected headings when the file is not a CAIXA list', async () => {
  await openImport();
  choose(new File([FOREIGN_LIST], 'people.csv', { type: 'text/csv' }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(copy.import.foreignListTitle);
  expect(screen.getByRole('alert')).toHaveTextContent(caixaHeadings.join(', '));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('stops after four failed parts in a row and says what happened', async () => {
  await openImport();
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  choose(fixture());
  for (let attempt = 0; attempt < FAILURE_COUNT; attempt += 1) {
    await vi.advanceTimersByTimeAsync(RETRY_WAIT_IN_MILLISECONDS);
  }
  vi.useRealTimers();
  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent(copy.import.stoppedTitle);
  });
  expect(screen.getByRole('button', { name: copy.import.start })).not.toHaveAttribute(
    'aria-busy',
    'true',
  );
});

test('says when the daily check of the CAIXA list runs for the saved states', async () => {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  await client.post(`${groupPath}/search`, {
    cities: [],
    kinds: [],
    maximumPriceInCents: null,
    minimumDiscountInBasisPoints: null,
    saleTypes: [],
    states: SAVED_STATES,
  });
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/import`);
  await expect(screen.findByText(listDownloadPendingText(SAVED_STATES))).resolves.toBeVisible();
});

test('runs the daily job at 06:00 in Brasilia, the time the imports screen names', () => {
  const settings: unknown = JSON.parse(
    readFileSync(nodePath.join(repositoryRoot(), 'wrangler.json'), 'utf8'),
  );
  expect(settings).toMatchObject({ triggers: { crons: ['0 9 * * *'] } });
});

test('shows the expected format and the last run of the group', async () => {
  const { groupPath } = await workerGroup();
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/import`);
  await expect(screen.findByText(copy.import.lastRun)).resolves.toBeVisible();
  expect(screen.getByText(listDownloadPendingText([]))).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.import.manual }));
  fireEvent.click(
    await screen.findByRole('menuitem', { name: startingWith(copy.import.expectedFormat) }),
  );
  const format = await loadedDialog(
    await screen.findByRole('dialog', { name: startingWith(copy.import.expectedFormat) }),
  );
  expect(format).toHaveTextContent(caixaHeadings.join(''));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
