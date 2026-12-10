import { fireEvent, screen } from '@solidjs/testing-library';
import { flush } from 'solid-js';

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
    flush();
    heading = find();
  }
  if (heading == null) {
    throw new TypeError(`There is no section named ${name}.`);
  }
  return heading.closest('section') ?? document.body;
}

export function panelSection(name: string): HTMLElement {
  return sectionNamed(name, PANEL_HEADING_LEVEL);
}
