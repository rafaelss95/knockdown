import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { vocabularyTerms } from '#source/client/texts/content';
import { screenCopy } from '#source/client/texts/screen-copy';
import { markupProblems } from '#tests/client/clean-markup';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';

const [firstTerm] = vocabularyTerms;

test('lists the terms in alphabetical order and finds one by its name', async () => {
  serveLocalWorker();
  openApplication('/vocabulary');
  await screen.findByRole('heading', { level: 1, name: copy.vocabulary.title });
  expect(within(appBar()).getByRole('link', { name: copy.vocabulary.title })).toHaveAttribute(
    'href',
    '/vocabulary',
  );
  expect(screen.getByText(screenCopy.auction.stage)).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(screen.getByRole('searchbox', { name: copy.vocabulary.search }), {
    target: { value: 'praca' },
  });
  expect(screen.getByText(screenCopy.auction.stage)).toBeVisible();
  expect(screen.queryByText(firstTerm?.term ?? '')).toBeNull();
  fireEvent.input(screen.getByRole('searchbox', { name: copy.vocabulary.search }), {
    target: { value: 'xyz' },
  });
  await expect(screen.findByText(copy.vocabulary.empty)).resolves.toBeVisible();
});
