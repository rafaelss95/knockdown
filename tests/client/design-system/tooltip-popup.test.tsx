import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { IconButton, IconButtonShape } from '#source/client/design-system/button';
import { TrashIcon } from '#source/client/design-system/icon';
import { noop } from '#source/client/design-system/noop';

const askedFiles: string[] = [];

vi.mock(import('#source/client/design-system/tooltip-popup'), () => {
  askedFiles.push('tooltip-popup');
  return Promise.reject(new TypeError('Offline.'));
});

test('keeps the page when the file of the tooltip fails to load', async () => {
  render(
    <IconButton
      icon={TrashIcon}
      label={copy.action.remove}
      onClick={noop}
      shape={IconButtonShape.SQUARE}
    />,
  );
  const button = screen.getByRole('button', { name: copy.action.remove });
  fireEvent.pointerEnter(button, { pointerType: 'mouse' });
  await vi.waitFor(() => {
    expect(askedFiles).toStrictEqual(['tooltip-popup']);
  });
  expect(button).toBeVisible();
  expect(screen.queryByText(copy.action.remove)).toBeNull();
});
