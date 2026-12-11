import type { DesignText } from '#source/client/design-system/design-text.ts';
import { copy, problemText, rangeText } from '#source/client/copy.ts';

export const applicationDesignText: DesignText = {
  cancel: copy.cancel,
  chooseOption: copy.chooseOption,
  close: copy.close,
  confirm: copy.confirm,
  discardText: copy.discardText,
  discardTitle: copy.discardTitle,
  emptyCell: copy.emptyCell,
  loading: copy.loading,
  moneySuffix: copy.moneySuffix,
  problemText,
  rangeText,
  tryAgain: copy.tryAgain,
  viewCards: copy.viewCards,
  viewLabel: copy.viewLabel,
  viewTable: copy.viewTable,
};
