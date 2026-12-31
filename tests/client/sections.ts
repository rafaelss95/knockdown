import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect } from 'vitest';
import { copy } from '#source/client/copy';
import { screenCopy } from '#source/client/texts/screen-copy';
import { typeInto } from '#tests/client/controls';
import { roleAround } from '#tests/client/parts';

const PANEL_HEADING_LEVEL = 2;

export function sectionNamed(name: string, level?: number): HTMLElement {
  const find = (): HTMLElement | null => {
    const headings =
      level == null
        ? screen.queryAllByRole('heading', { name })
        : screen.queryAllByRole('heading', { level, name });
    return headings.at(-1) ?? null;
  };
  let heading = find();
  for (const tab of screen.queryAllByRole('tab')) {
    if (heading != null) {
      break;
    }
    fireEvent.click(tab);
    heading = find();
  }
  if (heading == null) {
    throw new TypeError(`There is no section named ${name}.`);
  }
  return roleAround(heading, 'region');
}

export function panelSection(name: string): HTMLElement {
  return sectionNamed(name, PANEL_HEADING_LEVEL);
}

export async function savedChecklistNote(item: HTMLElement, note: string): Promise<void> {
  typeInto(within(item).getByLabelText(copy.common.note), note);
  fireEvent.click(within(item).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panelSection(screenCopy.checklist.title)).toHaveTextContent(note);
  });
}
