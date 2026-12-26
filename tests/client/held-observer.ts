export const watching = new Set<HeldObserver>();

export class HeldObserver {
  private readonly notify: ObserverCallback;

  constructor(notify: ObserverCallback) {
    this.notify = notify;
  }

  leave(): void {
    this.notify([{ isIntersecting: false }]);
  }

  observe(): void {
    watching.add(this);
  }

  reach(): void {
    this.notify([{ isIntersecting: true }]);
  }

  unobserve(): void {
    watching.delete(this);
  }
}

export function reachListEnd(): void {
  for (const observer of watching) {
    observer.reach();
  }
}

type ObserverCallback = (entries: ReadonlyArray<ObserverEntry>) => void;

type ObserverEntry = { isIntersecting: boolean };
