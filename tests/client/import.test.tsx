import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { repositoryRoot } from '#tests/repository-root.ts';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';

const { readFileSync } = process.getBuiltinModule('node:fs');
const { join } = process.getBuiltinModule('node:path');
const RETRY_WAIT_IN_MILLISECONDS = 5000;
const LAST_REQUEST_COUNT = 2;
const FAILURE_COUNT = 4;

async function openImport(): Promise<ReturnType<typeof serveLocalWorker>> {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/import`);
  fireEvent.click(await screen.findByRole('button', { name: 'Importar manualmente' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: /^Enviar a lista da CAIXA/u }));
  await screen.findByLabelText('Arquivo da lista da CAIXA (.csv)');
  return worker;
}

function choose(file: File): void {
  const input = screen.getByLabelText('Arquivo da lista da CAIXA (.csv)');
  fireEvent.change(input, { target: { files: [file] } });
  fireEvent.submit(input.closest('form') ?? input);
}

function fixture(): File {
  const bytes = readFileSync(join(repositoryRoot(), 'tests', 'fixtures', 'caixa-list-se.csv'));
  return new File([bytes], 'list-se.csv', { type: 'text/csv' });
}

test('imports the CAIXA list in parts and shows what changed', async () => {
  const worker = await openImport();
  choose(fixture());
  await expect(
    screen.findByRole('heading', { name: 'Resultado da importação' }),
  ).resolves.toBeVisible();
  expect(document.body).toHaveTextContent('Linha 8: Falta o número do imóvel');
  expect(worker.requests.filter((request) => request.endsWith('/import/parts'))).toHaveLength(1);
  const finish = worker.requests.findIndex((request) => request.endsWith('/import/finish'));
  expect(worker.requests.slice(finish, finish + LAST_REQUEST_COUNT)).toEqual([
    expect.stringMatching(/\/import\/finish$/u),
    expect.stringMatching(/\/settle$/u),
  ]);
  await waitFor(() => {
    expect(document.body).toHaveTextContent('list-se.csv');
  });
  expect(document.querySelector('progress')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(screen.queryByRole('button', { name: 'Fechar' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  await waitFor(() => {
    expect(screen.queryByLabelText('Arquivo da lista da CAIXA (.csv)')).toBeNull();
  });
});

test('keeps the sent file and downloads it from the history of imports', async () => {
  const worker = await openImport();
  choose(fixture());
  await screen.findByRole('heading', { name: 'Resultado da importação' });
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  const download = await screen.findByRole('link', { name: 'Baixar arquivo' });
  expect(screen.getByText('Os arquivos enviados ficam guardados por 90 dias.')).toBeVisible();
  const path = download.getAttribute('href') ?? '';
  expect(path).toMatch(/^\/api\/groups\/[\w-]+\/import-files\/[\w-]+$/u);
  const response = await fetch(path);
  expect(response.headers.get('Content-Disposition')).toContain('filename="list-se.csv"');
  const sent = new Uint8Array(await fixture().arrayBuffer());
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(sent);
  expect(
    worker.requests.some((request) => request.includes('/import-files?name=list-se.csv')),
  ).toBe(true);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('closes the CSV upload with Cancelar and no X', async () => {
  await openImport();
  const dialog = screen.getByRole('dialog', { name: 'Enviar a lista da CAIXA (.csv)' });
  expect(within(dialog).queryByRole('button', { name: 'Fechar' })).toBeNull();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Enviar a lista da CAIXA (.csv)' })).toBeNull();
  });
});

test('names the expected headings when the file is not a CAIXA list', async () => {
  await openImport();
  choose(new File(['nome;idade\nAna;30\n'], 'people.csv', { type: 'text/csv' }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Este arquivo não é uma lista da CAIXA',
  );
  expect(screen.getByRole('alert')).toHaveTextContent('N° do imóvel, UF, Cidade');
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
    expect(screen.getByRole('alert')).toHaveTextContent('A importação parou no meio');
  });
  expect(screen.getByRole('button', { name: 'Importar' })).not.toHaveAttribute('aria-busy', 'true');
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
    states: ['SE', 'AL'],
  });
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/import`);
  await expect(
    screen.findByText(
      'Confere todo dia às 06:00 de Brasília se a CAIXA libera a lista de SE, AL. Depois da primeira execução, o resultado aparece em O que mudou.',
    ),
  ).resolves.toBeVisible();
});

test('runs the daily job at 06:00 in Brasília, the time the imports screen names', () => {
  const settings: WranglerTriggers = JSON.parse(
    readFileSync(join(repositoryRoot(), 'wrangler.json'), 'utf8'),
  );
  expect(settings.triggers.crons).toEqual(['0 9 * * *']);
});

test('shows the expected format and the last run of the group', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/import`);
  await expect(screen.findByText('Última execução')).resolves.toBeVisible();
  expect(
    screen.getByText(
      'Escolha os estados da busca salva, nas regras da triagem, para o Knockdown conferir todo dia às 06:00 de Brasília se a CAIXA libera a lista.',
    ),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Importar manualmente' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: /^Ver o formato esperado/u }));
  const format = await screen.findByRole('dialog', { name: 'Ver o formato esperado' });
  expect(format).toHaveTextContent('N° do imóvel');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

type WranglerCrons = {
  crons: readonly string[];
};

type WranglerTriggers = {
  triggers: WranglerCrons;
};
