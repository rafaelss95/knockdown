const store: DesignTextStore = { text: null };

export function provideDesignText(text: DesignText): void {
  store.text = text;
}

export function designText(): DesignText {
  if (store.text == null) {
    throw new Error('Provide the design-system text before rendering its parts.');
  }
  return store.text;
}

export type DesignText = {
  readonly cancel: string;
  readonly chooseOption: string;
  readonly close: string;
  readonly confirm: string;
  readonly discardText: string;
  readonly discardTitle: string;
  readonly emptyCell: string;
  readonly loading: string;
  readonly moneySuffix: string;
  readonly problemText: (problem: string) => string;
  readonly rangeText: (minimum: string | null, maximum: string | null) => string;
  readonly save: string;
  readonly viewCards: string;
  readonly viewLabel: string;
  readonly viewTable: string;
  readonly wait: string;
};

type DesignTextStore = { text: DesignText | null };
