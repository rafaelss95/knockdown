import { fireEvent, screen, waitFor } from '@solidjs/testing-library';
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
  await screen.findByLabelText('Arquivo da lista da CAIXA');
  return worker;
}

function choose(file: File): void {
  const input = screen.getByLabelText('Arquivo da lista da CAIXA');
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
  expect(worker.requests.slice(-LAST_REQUEST_COUNT)).toEqual([
    expect.stringMatching(/\/import\/finish$/u),
    expect.stringMatching(/\/settle$/u),
  ]);
  expect(document.querySelector('progress')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  expect(screen.getByRole('button', { name: 'Importar' })).toHaveAttribute(
    'aria-disabled',
    'false',
  );
});
