import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy, openPhotosText, photoCounterText } from '#source/client/copy';
import { PhotoGallery } from '#source/client/design-system/photo-gallery';
import { markupProblems } from '#tests/client/clean-markup';

const labels = {
  counter: photoCounterText,
  next: copy.photo.next,
  open: openPhotosText,
  original: copy.lot.openOriginal,
  previous: copy.photo.previous,
  title: copy.photo.title,
  zoom: copy.photo.zoom,
};
const photos = ['sala', 'cozinha', 'quarto'].map((room) => ({
  alt: `Foto ${room}`,
  caption: `legenda ${room}`,
  source: `https://example.test/${room}.jpg`,
}));

const PLAIN_ROUTE = 'plain';
test('opens the photos over the page, moves with the arrows, and skips a photo that fails', async () => {
  render(
    <PhotoGallery
      candidates={[]}
      labels={labels}
      originalHref="https://example.test/lote"
      photos={photos}
      route={PLAIN_ROUTE}
    />,
  );
  expect(screen.getByText('1 / 3')).toBeVisible();
  expect(screen.getByText('1 / 3').closest('[data-side]')).toHaveAttribute('data-side', 'end');
  expect(screen.getByText(copy.photo.zoom)).toBeVisible();
  const trigger = screen.getByRole('button', { name: openPhotosText(photos.length) });
  fireEvent.click(trigger);
  const viewer = await screen.findByRole('dialog', { name: copy.photo.title });
  expect(within(viewer).getByText('legenda sala')).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  expect(within(viewer).getByText('legenda cozinha')).toBeVisible();
  expect(within(viewer).getByRole('button', { name: '2 / 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.keyDown(document, { key: 'ArrowLeft' });
  fireEvent.keyDown(document, { key: 'ArrowLeft' });
  expect(within(viewer).getByText('legenda quarto')).toBeVisible();
  fireEvent.click(within(viewer).getByRole('button', { name: copy.photo.next }));
  expect(within(viewer).getByText('legenda sala')).toBeVisible();
  fireEvent.click(within(viewer).getByRole('button', { name: copy.photo.previous }));
  fireEvent.click(within(viewer).getByRole('button', { name: '2 / 3' }));
  expect(within(viewer).getByText('legenda cozinha')).toBeVisible();
  fireEvent.keyDown(document, { key: 'Enter' });
  expect(within(viewer).getByText('legenda cozinha')).toBeVisible();
  fireEvent.error(within(viewer).getByAltText('Foto cozinha'));
  await waitFor(() => {
    expect(within(viewer).getByText('legenda quarto')).toBeVisible();
  });
  expect(within(viewer).getAllByText('2 / 2').length).toBeGreaterThan(0);
  expect(within(viewer).getByRole('link', { name: /Abrir no site original/u })).toHaveAttribute(
    'href',
    'https://example.test/lote',
  );
  fireEvent.keyDown(viewer, { key: 'Escape' });
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  expect(screen.getByRole('button', { name: openPhotosText(photos.length - 1) })).toBeVisible();
});

test('shows one photo without arrows and nothing when every photo fails', async () => {
  const [first] = photos;
  const view = render(
    <PhotoGallery
      candidates={[]}
      labels={labels}
      originalHref=""
      photos={first == null ? [] : [first]}
      route={PLAIN_ROUTE}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: openPhotosText(1) }));
  const viewer = await screen.findByRole('dialog', { name: copy.photo.title });
  expect(within(viewer).queryByRole('button', { name: copy.photo.next })).toBeNull();
  expect(within(viewer).queryByRole('link')).toBeNull();
  fireEvent.error(within(viewer).getByAltText('Foto sala'));
  await waitFor(() => {
    expect(view.container).toBeEmptyDOMElement();
  });
});

test('adds the next photos while their addresses load and stops at the first that fails', () => {
  const [first, ...candidates] = photos;
  render(
    <PhotoGallery
      candidates={candidates}
      labels={labels}
      originalHref=""
      photos={first == null ? [] : [first]}
      route={PLAIN_ROUTE}
    />,
  );
  expect(screen.getByText('1 / 1')).toBeVisible();
  const probe = (): Element | null => document.querySelector('img[hidden]');
  fireEvent.load(probe() ?? document.body);
  expect(screen.getByText('1 / 2')).toBeVisible();
  fireEvent.error(probe() ?? document.body);
  expect(probe()).toBeNull();
  expect(screen.getByText('1 / 2')).toBeVisible();
});
