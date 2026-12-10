import { onSettled } from 'solid-js';

export function useOutsideClick(area: () => Element | null, onOutside: () => void): void {
  const listen = (event: Event): void => {
    const element = area();
    if (element == null || (event.target instanceof Node && element.contains(event.target))) {
      return;
    }
    onOutside();
  };
  onSettled(() => {
    document.addEventListener('click', listen);
    return () => {
      document.removeEventListener('click', listen);
    };
  });
}
