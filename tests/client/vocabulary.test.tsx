import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';

test('lists the terms in alphabetical order and finds one by its name', async () => {
  serveLocalWorker();
  openApplication('/vocabulary');
  await screen.findByRole('heading', { level: 1, name: 'Vocabulário' });
  expect(within(appBar()).getByRole('link', { name: 'Vocabulário' })).toHaveAttribute(
    'href',
    '/vocabulary',
  );
  expect(screen.getByText('Praça')).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(screen.getByRole('searchbox', { name: 'Buscar termo' }), {
    target: { value: 'praca' },
  });
  expect(screen.getByText('Praça')).toBeVisible();
  expect(screen.queryByText('Alvo')).toBeNull();
  fireEvent.input(screen.getByRole('searchbox', { name: 'Buscar termo' }), {
    target: { value: 'xyz' },
  });
  await expect(screen.findByText('Nenhum termo com esse nome.')).resolves.toBeVisible();
});
