import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { IconComponent } from '#source/client/design-system/icon';
import { copy } from '#source/client/copy';
import { IconButton, IconButtonShape } from '#source/client/design-system/button';
import { CheckIcon, TrashIcon } from '#source/client/design-system/icon';
import { noop } from '#source/client/design-system/noop';
import { shownTooltip } from '#tests/client/controls';

const CLOSE_DELAY_IN_MILLISECONDS = 100;
const MINUTE_IN_MILLISECONDS = 60_000;
const OPEN_DELAY_IN_MILLISECONDS = 150;
const clock = { startInMilliseconds: Date.now() };

beforeEach(() => {
  clock.startInMilliseconds += MINUTE_IN_MILLISECONDS;
  vi.useFakeTimers({ now: clock.startInMilliseconds, shouldAdvanceTime: true });
});

afterEach(() => {
  vi.doUnmock(import('#source/client/design-system/tooltip-popup'));
  vi.useRealTimers();
});

test('stays open while the pointer rests on the tooltip and closes after it leaves', async () => {
  const button = shownButton();
  await shownTooltip(button, copy.action.remove);
  const tooltip = screen.getByText(copy.action.remove);
  fireEvent.pointerLeave(button, { pointerType: 'mouse' });
  fireEvent.pointerEnter(tooltip, { pointerType: 'mouse' });
  await vi.advanceTimersByTimeAsync(CLOSE_DELAY_IN_MILLISECONDS);
  expect(tooltip).toBeVisible();
  fireEvent.pointerLeave(tooltip, { pointerType: 'mouse' });
  await vi.advanceTimersByTimeAsync(CLOSE_DELAY_IN_MILLISECONDS);
  await tooltipClosed();
});

test('closes on Escape and on a press', async () => {
  const button = shownButton();
  await shownTooltip(button, copy.action.remove);
  fireEvent.keyDown(document.body, { key: 'Escape' });
  await tooltipClosed();
  await shownTooltip(button, copy.action.remove);
  fireEvent.pointerDown(button);
  await tooltipClosed();
  expect(button).toBeVisible();
});

test('opens for the keyboard focus at once and closes when the focus leaves', async () => {
  const button = await focusedButton();
  onKey(button, () => {
    button.blur();
  });
  await tooltipClosed();
  expect(button).not.toHaveFocus();
});

test('closes when the keyboard presses the button', async () => {
  const button = await focusedButton();
  fireEvent.click(button);
  await tooltipClosed();
  expect(button).toHaveFocus();
});

test('keeps the first Escape for the tooltip and passes the next one on', async () => {
  const keys: string[] = [];
  const onKeyDown = (event: KeyboardEvent): void => {
    keys.push(event.key);
  };
  document.addEventListener('keydown', onKeyDown);
  const button = await focusedButton();
  keys.length = 0;
  fireEvent.keyDown(button, { key: 'Escape' });
  await tooltipClosed();
  expect(keys).toStrictEqual([]);
  fireEvent.keyDown(button, { key: 'Escape' });
  expect(keys).toStrictEqual(['Escape']);
  document.removeEventListener('keydown', onKeyDown);
});

test('comes back to the page the way the person left it', async () => {
  const button = await focusedButton();
  leaveAndReturn(button);
  await expect(screen.findByText(copy.action.remove)).resolves.toHaveClass('tooltip');
  fireEvent.keyDown(button, { key: 'Escape' });
  await tooltipClosed();
  leaveAndReturn(button);
  await vi.advanceTimersByTimeAsync(OPEN_DELAY_IN_MILLISECONDS);
  expect(screen.queryByText(copy.action.remove)).toBeNull();
  onKey(button, () => {
    button.blur();
    button.focus();
  });
  await expect(screen.findByText(copy.action.remove)).resolves.toHaveClass('tooltip');
});

test('shows one tooltip at a time and the next one without a delay', async () => {
  render(
    <>
      <SampleButton icon={TrashIcon} label={copy.action.remove} />
      <SampleButton icon={CheckIcon} label={copy.action.save} />
    </>,
  );
  await shownTooltip(screen.getByRole('button', { name: copy.action.remove }), copy.action.remove);
  const hoveredAt = Date.now();
  await shownTooltip(screen.getByRole('button', { name: copy.action.save }), copy.action.save);
  expect(Date.now() - hoveredAt).toBeLessThan(OPEN_DELAY_IN_MILLISECONDS);
  await tooltipClosed();
});

test('opens for a pen, which has no other way to read the name', async () => {
  const button = shownButton();
  fireEvent.pointerEnter(button, { pointerType: 'pen' });
  await expect(screen.findByText(copy.action.remove)).resolves.toHaveClass('tooltip');
});

test('keeps the page when the file of the tooltip fails to load', async () => {
  vi.doMock(import('#source/client/design-system/tooltip-popup'), () =>
    Promise.reject(new TypeError('Offline.')),
  );
  const button = shownButton();
  onKey(button, () => {
    button.focus();
  });
  await vi.advanceTimersByTimeAsync(OPEN_DELAY_IN_MILLISECONDS);
  expect(button).toBeVisible();
  expect(screen.queryByText(copy.action.remove)).toBeNull();
});

test('shows nothing for a finger or for a pointer that only crosses the button', async () => {
  const button = shownButton();
  fireEvent.pointerEnter(button, { pointerType: 'touch' });
  await vi.advanceTimersByTimeAsync(OPEN_DELAY_IN_MILLISECONDS);
  expect(screen.queryByText(copy.action.remove)).toBeNull();
  fireEvent.pointerEnter(button, { pointerType: 'mouse' });
  fireEvent.pointerLeave(button, { pointerType: 'mouse' });
  await vi.advanceTimersByTimeAsync(OPEN_DELAY_IN_MILLISECONDS);
  expect(screen.queryByText(copy.action.remove)).toBeNull();
});

function onKey(button: HTMLElement, work: () => void): void {
  button.addEventListener('keydown', work, { once: true });
  fireEvent.keyDown(button, { key: 'Tab' });
}

function leaveAndReturn(button: HTMLElement): void {
  fireEvent.blur(button);
  fireEvent.focus(button);
}

async function focusedButton(): Promise<HTMLElement> {
  const button = shownButton();
  onKey(button, () => {
    button.focus();
  });
  await expect(screen.findByText(copy.action.remove)).resolves.toHaveClass('tooltip');
  return button;
}

function shownButton(): HTMLElement {
  render(<SampleButton icon={TrashIcon} label={copy.action.remove} />);
  return screen.getByRole('button', { name: copy.action.remove });
}

function SampleButton(props: SampleButtonProps): ReactNode {
  return (
    <IconButton
      icon={props.icon}
      label={props.label}
      onClick={noop}
      shape={IconButtonShape.SQUARE}
    />
  );
}

async function tooltipClosed(): Promise<void> {
  await waitFor(() => {
    expect(screen.queryByText(copy.action.remove)).toBeNull();
  });
}

type SampleButtonProps = { icon: IconComponent; label: string };
