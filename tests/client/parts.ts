import type { ByRoleMatcher } from '@testing-library/react';
import { screen, within } from '@testing-library/react';
import { required } from '#tests/support/required';

export function formAround(element: Element): HTMLFormElement {
  return required([...document.forms].find((form) => form.contains(element)));
}

export function hasPart(container: HTMLElement, part: string): boolean {
  return partsIn(container, part).length > 0;
}

export function partAround(element: Element, part: string): HTMLElement {
  return innermost(partsIn(document.body, part), element);
}

export function partsIn(container: HTMLElement, part: string): ReadonlyArray<HTMLElement> {
  return within(container).queryAllByTestId(part);
}

export function partWithText(container: HTMLElement, part: string, text: string): HTMLElement {
  return required(partsIn(container, part).find((element) => element.textContent === text));
}

export function roleAround(element: Element, role: ByRoleMatcher): HTMLElement {
  return innermost(screen.queryAllByRole(role, { hidden: true }), element);
}

function innermost(candidates: ReadonlyArray<HTMLElement>, element: Element): HTMLElement {
  return required(candidates.findLast((candidate) => candidate.contains(element)));
}
