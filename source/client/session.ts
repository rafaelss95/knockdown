import { Store, useStore } from '#source/client/store.ts';

const sessionEnd = new Store(false);
const earlierSignIn = new Store(false);

export function useSignedOut(): boolean {
  return useStore(sessionEnd);
}

export function useSessionExpired(): boolean {
  const isSignedOut = useStore(sessionEnd);
  const wasSignedIn = useStore(earlierSignIn);
  return isSignedOut && wasSignedIn;
}

export function markSignedOut(): void {
  sessionEnd.change(true);
}

export function markSignedIn(): void {
  sessionEnd.change(false);
  earlierSignIn.change(true);
}
