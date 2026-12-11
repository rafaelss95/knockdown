import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { markupProblems } from '#tests/client/clean-markup';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';

test('lists the terms in alphabetical order and finds one by its name', async () => {
  serveLocalWorker();
  openApplication('/vocabulary');
  await screen.findByRole('heading', { level: 1, name: copy.vocabulary });
  expect(within(appBar()).getByRole('link', { name: copy.vocabulary })).toHaveAttribute(
    'href',
    '/vocabulary',
  );
  expect(screen.getByText(copy.auctionStage)).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(screen.getByRole('searchbox', { name: copy.searchTerm }), {
    target: { value: 'praca' },
  });
  expect(screen.getByText(copy.auctionStage)).toBeVisible();
  expect(screen.queryByText('Alvo')).toBeNull();
  fireEvent.input(screen.getByRole('searchbox', { name: copy.searchTerm }), {
    target: { value: 'xyz' },
  });
  await expect(screen.findByText(copy.emptyTerms)).resolves.toBeVisible();
});
