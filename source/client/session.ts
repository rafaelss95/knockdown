import { createSignal } from "solid-js";

const [, setSessionEnded] = createSignal(false);

export function markSignedOut(): void {
  setSessionEnded(true);
}

export function markSignedIn(): void {
  setSessionEnded(false);
}
