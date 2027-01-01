import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { noop } from '#source/client/design-system/noop';
import { Photo, PhotoLook } from '#source/client/design-system/photo';
import { partAround } from '#tests/client/parts';

const ALT = 'living-room';
const SLOW_LOAD_IN_MILLISECONDS = 1000;

function show(source: string, onError = vi.fn<() => void>()): HTMLElement {
  render(
    <Photo
      alt={ALT}
      look={PhotoLook.COVER}
      onError={onError}
      source={source}
      waitMark={<svg data-part="mark" />}
    />,
  );
  return partAround(screen.getByAltText(ALT), 'photo');
}

test('shows the mark while the photo loads and reveals the photo after', () => {
  const now = vi.spyOn(performance, 'now').mockReturnValue(0);
  const photo = show('https://example.test/slow.jpg');
  expect(photo).toHaveAttribute('data-state', 'waiting');
  expect(screen.getByTestId('mark')).toBeInTheDocument();
  now.mockReturnValue(SLOW_LOAD_IN_MILLISECONDS);
  fireEvent.load(screen.getByAltText(ALT));
  expect(photo).toHaveAttribute('data-state', 'revealed');
  expect(screen.queryByTestId('mark')).toBeNull();
});

test('shows a photo that loads at once, or that already loaded, without the movement', () => {
  const source = 'https://example.test/quick.jpg';
  vi.spyOn(performance, 'now').mockReturnValue(0);
  const first = show(source);
  fireEvent.load(screen.getByAltText(ALT));
  expect(first).toHaveAttribute('data-state', 'ready');
  cleanup();
  expect(show(source)).toHaveAttribute('data-state', 'ready');
});

test('shows a lazy photo at once when it loads quickly long after the page', () => {
  const now = vi.spyOn(performance, 'now').mockReturnValue(0);
  const photo = show('https://example.test/late.jpg');
  const entry = { duration: 1, entryType: 'resource', name: '', startTime: 0, toJSON: noop };
  vi.spyOn(performance, 'getEntriesByName').mockReturnValue([entry]);
  now.mockReturnValue(SLOW_LOAD_IN_MILLISECONDS);
  fireEvent.load(screen.getByAltText(ALT));
  expect(photo).toHaveAttribute('data-state', 'ready');
});

test('shows a photo the browser already holds from the first frame', () => {
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(1);
  expect(show('https://example.test/held.jpg')).toHaveAttribute('data-state', 'ready');
});

test('tells when the photo fails', () => {
  const failed = vi.fn<() => void>();
  show('https://example.test/broken.jpg', failed);
  fireEvent.error(screen.getByAltText(ALT));
  expect(failed).toHaveBeenCalledWith();
});
