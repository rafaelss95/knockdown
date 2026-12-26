const CLOSE_DELAY_IN_MILLISECONDS = 100;
const OPEN_DELAY_IN_MILLISECONDS = 150;
const TURN_PAUSE_IN_MILLISECONDS = 400;
const group: TooltipGroup = { closedAtInMilliseconds: 0, shown: null };

export class TooltipTurn {
  isClosedAway = false;
  private readonly onChange: (isOpen: boolean) => void;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(onChange: (isOpen: boolean) => void) {
    this.onChange = onChange;
  }

  close(): void {
    this.keep();
    if (group.shown === this) {
      group.shown = null;
      group.closedAtInMilliseconds = Date.now();
    }
    this.onChange(false);
  }

  closeSoon(): void {
    this.schedule(() => {
      this.close();
    }, CLOSE_DELAY_IN_MILLISECONDS);
  }

  keep(): void {
    if (this.timer != null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  leave(trigger: Element): void {
    this.isClosedAway = group.shown !== this && document.activeElement === trigger;
    this.close();
  }

  open(): void {
    this.keep();
    if (group.shown !== this) {
      group.shown?.close();
      group.shown = this;
    }
    this.onChange(true);
  }

  openSoon(): void {
    const pauseInMilliseconds = Date.now() - group.closedAtInMilliseconds;
    if (group.shown != null || pauseInMilliseconds < TURN_PAUSE_IN_MILLISECONDS) {
      this.open();
      return;
    }
    this.schedule(() => {
      this.open();
    }, OPEN_DELAY_IN_MILLISECONDS);
  }

  private schedule(work: () => void, delayInMilliseconds: number): void {
    this.keep();
    this.timer = setTimeout(() => {
      this.timer = null;
      work();
    }, delayInMilliseconds);
  }
}

type TooltipGroup = { closedAtInMilliseconds: number; shown: TooltipTurn | null };
