import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import {
  TOAST_TIMEOUT_IN_MILLISECONDS,
  ToastProvider,
  ToastTone,
  useNotify,
} from '#source/client/design-system/toast';

const MILLISECONDS_PER_SECOND = 1000;

test('shows a done notice without a warning icon and closes it from the named corner button', async () => {
  render(
    <ToastProvider>
      <Notifier text={copy.rulesSaved} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  const notice = await screen.findByText(copy.rulesSaved);
  const toast = notice.closest('.toast');
  expect(toast).toHaveAttribute('data-type', ToastTone.SUCCESS);
  expect(toast?.querySelector('.toast-content > .icon')).toBeNull();
  const close = toast?.querySelector('.toast-close') ?? notice;
  expect(close).toHaveAttribute('aria-label', designText().close);
  expect(close.querySelector('.toast-timer')).not.toBeNull();
  fireEvent.pointerEnter(close);
  fireEvent.focus(close);
  await expect(screen.findByText(designText().close)).resolves.toHaveClass('tooltip');
  fireEvent.click(close);
  await waitFor(() => {
    expect(screen.queryByText(copy.rulesSaved)).toBeNull();
  });
});

test('marks a failure with the danger tone and a warning icon', async () => {
  render(
    <ToastProvider>
      <Notifier text={copy.searchSaveFailed} tone={ToastTone.DANGER} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  const notice = await screen.findByText(copy.searchSaveFailed);
  const toast = notice.closest('.toast');
  expect(toast).toHaveAttribute('data-type', ToastTone.DANGER);
  expect(toast?.querySelector('.toast-content > .icon')).not.toBeNull();
});

test('runs the close button timer for as long as the notice stays up', () => {
  const stylesheet = readFileSync(join(process.cwd(), 'source', 'client', 'main.css'), 'utf8');
  const [, seconds = ''] = /--toast-timeout: (?<seconds>[\d.]+)s;/u.exec(stylesheet) ?? [];
  expect(Number(seconds) * MILLISECONDS_PER_SECOND).toBe(TOAST_TIMEOUT_IN_MILLISECONDS);
});

function Notifier(props: NotifierProps): ReactNode {
  const notify = useNotify();
  return (
    <Button
      onClick={() => {
        notify(props.text, props.tone);
      }}
    >
      {copy.save}
    </Button>
  );
}

type NotifierProps = {
  text: string;
  tone?: ToastTone | undefined;
};
