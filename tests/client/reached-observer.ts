export class ReachedObserver {
  private readonly callback: ObserverCallback;

  public constructor(callback: ObserverCallback) {
    this.callback = callback;
  }

  public observe(): void {
    this.callback([{ isIntersecting: true }]);
  }

  public unobserve(): number {
    return this.callback.length;
  }
}

type ObserverCallback = (entries: readonly ObserverEntry[]) => void;

type ObserverEntry = { readonly isIntersecting: boolean };
