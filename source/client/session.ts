import { createSignal } from "solid-js";

const [hasSessionEnded, setSessionEnded] = createSignal(false);

export function isSignedOut(): boolean {
  return hasSessionEnded();
}

export function markSignedOut(): void {
  setSessionEnded(true);
}

export function markSignedIn(): void {
  setSessionEnded(false);
}
