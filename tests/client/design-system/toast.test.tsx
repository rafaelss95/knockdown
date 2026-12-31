import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { clientStyleText } from '#source/checks/client-styles';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import {
  TOAST_TIMEOUT_IN_MILLISECONDS,
  ToastProvider,
  useNotify,
} from '#source/client/design-system/toast';
import { Tone } from '#source/client/design-system/tone';
import { screenCopy } from '#source/client/texts/screen-copy';
import { shownTooltip } from '#tests/client/controls';
import { partAround, partsIn } from '#tests/client/parts';
import { required } from '#tests/support/required';

const MILLISECONDS_PER_SECOND = 1000;
const TONE_AND_CLOSE_ICON_COUNT = 2;

test('shows a done notice with the success tone and closes it from the named corner button', async () => {
  render(
    <ToastProvider>
      <Notifier text={copy.funnel.rulesSaved} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  const notice = await screen.findByText(copy.funnel.rulesSaved);
  const toast = partAround(notice, 'toast');
  expect(toast).toHaveAttribute('data-tone', Tone.SUCCESS);
  expect(partsIn(toast, 'icon')).toHaveLength(TONE_AND_CLOSE_ICON_COUNT);
  const close = within(toast).getByTestId('toast-close');
  expect(close).toHaveAttribute('aria-label', designText().close);
  expect(within(close).getByTestId('toast-timer')).toBeInTheDocument();
  await shownTooltip(close, designText().close);
  fireEvent.click(close);
  await waitFor(() => {
    expect(screen.queryByText(copy.funnel.rulesSaved)).toBeNull();
  });
});

test('marks a failure with the danger tone and a warning icon', async () => {
  render(
    <ToastProvider>
      <Notifier text={screenCopy.search.saveFailed} tone={Tone.DANGER} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  const notice = await screen.findByText(screenCopy.search.saveFailed);
  const toast = partAround(notice, 'toast');
  expect(toast).toHaveAttribute('data-type', Tone.DANGER);
  expect(partsIn(toast, 'icon')).toHaveLength(TONE_AND_CLOSE_ICON_COUNT);
});

test('runs the close button timer for as long as the notice stays up', () => {
  const stylesheet = clientStyleText(process.cwd());
  const [, seconds = ''] = required(/--toast-timeout: (?<seconds>[\d.]+)s;/u.exec(stylesheet));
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
      {copy.action.save}
    </Button>
  );
}

type NotifierProps = { text: string; tone?: Tone | undefined };
