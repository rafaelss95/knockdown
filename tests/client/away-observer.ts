import { HeldObserver } from '#tests/client/held-observer';

export class AwayObserver extends HeldObserver {
  public override observe(): void {
    this.leave();
  }
}
