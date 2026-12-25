import { HeldObserver } from '#tests/client/held-observer';

export class ReachedObserver extends HeldObserver {
  public override observe(): void {
    this.reach();
  }
}
