import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect } from 'vitest';
import { copy } from '#source/client/copy';
import { hasPart, partsIn } from '#tests/client/parts';

const MONEY_PATTERN = String.raw`R\$\s[\d.,]+`;
const SHORT_DATE_PATTERN = String.raw`\d{2}/\d{2}`;
const SLOT_MARK = '\u0000';

export function moneyLabel(label: string): string {
  return `${label} ${copy.common.moneySuffix}`;
}

export function startingWith(prefix: string): RegExp {
  return new RegExp(`^${escapedPattern(prefix)}`, 'u');
}

export function containing(part: string): RegExp {
  return new RegExp(escapedPattern(part), 'u');
}

export function anyOf(texts: ReadonlyArray<string>): RegExp {
  return new RegExp(texts.map((text) => escapedPattern(text)).join('|'), 'u');
}

export function asShown(text: string): string {
  return text.replaceAll(/\s+/gu, ' ');
}

export function withAnyShortDate(build: (date: string) => string): RegExp {
  return withAny(build, SHORT_DATE_PATTERN);
}

export function withAnyMoney(build: (amount: string) => string): RegExp {
  return withAny(build, MONEY_PATTERN);
}

function withAny(build: (slot: string) => string, slotPattern: string): RegExp {
  const [before = '', after = ''] = build(SLOT_MARK).split(SLOT_MARK);
  return new RegExp(`${escapedPattern(before)}${slotPattern}${escapedPattern(after)}`, 'u');
}

function escapedPattern(text: string): string {
  return text.replaceAll(/[$()*+.?[\\\]^{|}]/gu, String.raw`\$&`);
}

export async function chooseOption(trigger: HTMLElement, name: string): Promise<void> {
  fireEvent.click(trigger);
  press(await screen.findByRole('option', { name }));
}

export async function chooseSuggestion(field: HTMLElement, name: string): Promise<void> {
  await waitFor(() => {
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name })).toBeVisible();
  });
  fireEvent.click(screen.getByRole('option', { name }));
}

export async function toggleOptions(
  trigger: HTMLElement,
  names: ReadonlyArray<string>,
): Promise<void> {
  fireEvent.click(trigger);
  for (const name of names) {
    press(await screen.findByRole('option', { name }));
  }
  closeOptions();
}

function closeOptions(): void {
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
}

export function slide(label: string, value: number): void {
  fireEvent.change(screen.getByRole('slider', { name: label }), {
    target: { value: String(value) },
  });
}

function press(element: HTMLElement): void {
  fireEvent.pointerMove(element);
  fireEvent.pointerDown(element);
  fireEvent.mouseDown(element);
  fireEvent.pointerUp(element);
  fireEvent.mouseUp(element);
  fireEvent.click(element);
}

export function openAlertDialog(
  container: HTMLElement,
  name: string,
  title: string,
): Promise<HTMLElement> {
  fireEvent.click(within(container).getByRole('button', { name }));
  return screen.findByRole('alertdialog', { name: title });
}

export async function openDialog(
  container: HTMLElement,
  name: RegExp | string,
  title = String(name),
): Promise<HTMLElement> {
  fireEvent.click(await within(container).findByRole('button', { name }));
  return loadedDialog(await screen.findByRole('dialog', { name: title }));
}

export async function loadedDialog(dialog: HTMLElement): Promise<HTMLElement> {
  await waitFor(() => {
    expect(hasPart(dialog, 'skeleton')).toBe(false);
  });
  return dialog;
}

export async function shownDialog(): Promise<HTMLElement> {
  const shown = await waitFor(() => {
    const open = screen.queryAllByRole('dialog').find((dialog) => dialog.dataset.part !== 'toast');
    if (open == null) {
      throw new TypeError('No dialog is open.');
    }
    return open;
  });
  return loadedDialog(shown);
}

export async function keepEditing(ask: HTMLElement): Promise<void> {
  fireEvent.click(within(ask).getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.common.discardTitle })).toBeNull();
  });
}

export function pointAt(column: string): void {
  Object.defineProperty(document, 'elementsFromPoint', {
    configurable: true,
    value: () => {
      const [card] = partsIn(document.body, 'board-card');
      const section = partsIn(document.body, 'board-column').find(
        ({ dataset }) => dataset.column === column,
      );
      return [card, section].filter((element) => element != null);
    },
  });
}

export function typeInto(field: HTMLElement, value: string): void {
  fireEvent.input(field, { target: { value } });
}

export async function dialogClosed(): Promise<void> {
  await waitFor(() => {
    const open = screen.queryAllByRole('dialog').find((dialog) => dialog.dataset.part !== 'toast');
    if (open != null) {
      throw new TypeError(`The dialog ${open.textContent} is still open.`);
    }
  });
}

export function shownToast(): Promise<HTMLElement> {
  return waitFor(() => {
    const [toast] = partsIn(document.body, 'toast');
    if (toast == null) {
      throw new TypeError('No toast is shown.');
    }
    return toast;
  });
}

export async function shownTooltip(trigger: Element, text: string): Promise<void> {
  fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
  await waitFor(() => {
    expect(screen.getAllByText(text).map((element) => element.className)).toContain('tooltip');
  });
}
