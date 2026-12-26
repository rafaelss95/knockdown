import { HeldObserver } from '#tests/client/held-observer';

export class AwayObserver extends HeldObserver {
  override observe(): void {
    this.leave();
  }
}
