export const watching = new Set<HeldObserver>();

export class HeldObserver {
  private readonly callback: ObserverCallback;

  public constructor(callback: ObserverCallback) {
    this.callback = callback;
  }

  public leave(): void {
    this.callback([{ isIntersecting: false }]);
  }

  public observe(): void {
    watching.add(this);
  }

  public reach(): void {
    this.callback([{ isIntersecting: true }]);
  }

  public unobserve(): void {
    watching.delete(this);
  }
}

export function reachListEnd(): void {
  for (const observer of watching) {
    observer.reach();
  }
}

type ObserverCallback = (entries: readonly ObserverEntry[]) => void;

type ObserverEntry = { isIntersecting: boolean };
