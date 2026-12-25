const KEYBOARD_INTERACTION = 'keyboard';

export function openingFocus(popup: HTMLElement | null, interaction: string): HTMLElement | true {
  return interaction === KEYBOARD_INTERACTION ? true : (popup ?? true);
}
