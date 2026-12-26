import { HeldObserver } from '#tests/client/held-observer';

export class ReachedObserver extends HeldObserver {
  override observe(): void {
    this.reach();
  }
}
