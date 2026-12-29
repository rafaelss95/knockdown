import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { PhotoGallery } from '#source/client/design-system/photo-gallery';
import { galleryLabels } from '#source/client/features/lot/lot-photos';
import { screenCopy } from '#source/client/texts/screen-copy';
import { openPhotosText } from '#source/client/texts/sentences';
import { markupProblems } from '#tests/client/clean-markup';
import { containing } from '#tests/client/controls';
import { required } from '#tests/support/required';

const photos = ['living-room', 'kitchen', 'bedroom'].map((room) => ({
  alt: altOf(room),
  caption: captionOf(room),
  source: `https://example.test/${room}.jpg`,
}));
const PLAIN_ROUTE = 'plain';

test('opens the photos over the page, moves with the arrows, and skips a photo that fails', async () => {
  render(
    <PhotoGallery
      candidates={[]}
      labels={galleryLabels}
      originalHref="https://example.test/lote"
      photos={photos}
      route={PLAIN_ROUTE}
      waitMark={null}
    />,
  );
  expect(screen.getByText('1 / 3')).toBeVisible();
  expect(screen.getByText('1 / 3').closest('[data-side]')).toHaveAttribute('data-side', 'end');
  expect(screen.getByText(screenCopy.photo.zoom)).toBeVisible();
  const trigger = screen.getByRole('button', { name: openPhotosText(photos.length) });
  fireEvent.click(trigger);
  const viewer = await screen.findByRole('dialog', { name: screenCopy.photo.title });
  expect(within(viewer).getByText(captionOf('living-room'))).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  expect(within(viewer).getByText(captionOf('kitchen'))).toBeVisible();
  expect(within(viewer).getByRole('button', { name: '2 / 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.keyDown(document, { key: 'ArrowLeft' });
  fireEvent.keyDown(document, { key: 'ArrowLeft' });
  expect(within(viewer).getByText(captionOf('bedroom'))).toBeVisible();
  fireEvent.click(within(viewer).getByRole('button', { name: screenCopy.photo.next }));
  expect(within(viewer).getByText(captionOf('living-room'))).toBeVisible();
  fireEvent.click(within(viewer).getByRole('button', { name: screenCopy.photo.previous }));
  fireEvent.click(within(viewer).getByRole('button', { name: '2 / 3' }));
  expect(within(viewer).getByText(captionOf('kitchen'))).toBeVisible();
  fireEvent.keyDown(document, { key: 'Enter' });
  expect(within(viewer).getByText(captionOf('kitchen'))).toBeVisible();
  fireEvent.error(within(viewer).getByAltText(altOf('kitchen')));
  await waitFor(() => {
    expect(within(viewer).getByText(captionOf('bedroom'))).toBeVisible();
  });
  expect(within(viewer).getAllByText('2 / 2').length).toBeGreaterThan(0);
  expect(
    within(viewer).getByRole('link', { name: containing(copy.lot.openOriginal) }),
  ).toHaveAttribute('href', 'https://example.test/lote');
  fireEvent.keyDown(viewer, { key: 'Escape' });
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  expect(screen.getByRole('button', { name: openPhotosText(photos.length - 1) })).toBeVisible();
});

test('shows one photo without arrows and nothing when every photo fails', async () => {
  const view = render(
    <PhotoGallery
      candidates={[]}
      labels={galleryLabels}
      originalHref=""
      photos={photos.slice(0, 1)}
      route={PLAIN_ROUTE}
      waitMark={null}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: openPhotosText(1) }));
  const viewer = await screen.findByRole('dialog', { name: screenCopy.photo.title });
  expect(within(viewer).queryByRole('button', { name: screenCopy.photo.next })).toBeNull();
  expect(within(viewer).queryByRole('link')).toBeNull();
  fireEvent.error(within(viewer).getByAltText(altOf('living-room')));
  await waitFor(() => {
    expect(view.container).toBeEmptyDOMElement();
  });
});

test('adds the next photos while their addresses load and stops at the first that fails', () => {
  render(
    <PhotoGallery
      candidates={photos.slice(1)}
      labels={galleryLabels}
      originalHref=""
      photos={photos.slice(0, 1)}
      route={PLAIN_ROUTE}
      waitMark={null}
    />,
  );
  expect(screen.getByText('1 / 1')).toBeVisible();
  fireEvent.load(required(probe()));
  expect(screen.getByText('1 / 2')).toBeVisible();
  fireEvent.error(required(probe()));
  expect(probe()).toBeNull();
  expect(screen.getByText('1 / 2')).toBeVisible();
});

function altOf(room: string): string {
  return `${room} photo`;
}

function captionOf(room: string): string {
  return `${room} caption`;
}

function probe(): Element | null {
  return document.querySelector('img[hidden]');
}
