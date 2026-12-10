import { Store, useStore } from '#source/client/store.ts';

const sessionEnd = new Store(false);

export function useSignedOut(): boolean {
  return useStore(sessionEnd);
}

export function markSignedOut(): void {
  sessionEnd.change(true);
}

export function markSignedIn(): void {
  sessionEnd.change(false);
}
