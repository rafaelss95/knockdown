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
  cancel: string;
  chooseOption: string;
  close: string;
  confirm: string;
  discardText: string;
  discardTitle: string;
  emptyCell: string;
  loading: string;
  moneySuffix: string;
  problemText: (problem: string) => string;
  rangeText: (minimum: string | null, maximum: string | null) => string;
  save: string;
  tryAgain: string;
  viewCards: string;
  viewLabel: string;
  viewTable: string;
};

type DesignTextStore = {
  text: DesignText | null;
};
