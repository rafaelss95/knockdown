import type { DesignText } from '#source/client/design-system/design-text';
import { copy, problemText, rangeText } from '#source/client/copy';

export const applicationDesignText: DesignText = {
  cancel: copy.action.cancel,
  chooseOption: copy.action.chooseOption,
  close: copy.action.close,
  confirm: copy.action.confirm,
  discardText: copy.common.discardText,
  discardTitle: copy.common.discardTitle,
  emptyCell: copy.common.emptyCell,
  loading: copy.app.loading,
  moneySuffix: copy.common.moneySuffix,
  problemText,
  rangeText,
  save: copy.action.save,
  tryAgain: copy.action.tryAgain,
  viewCards: copy.view.cards,
  viewLabel: copy.view.label,
  viewTable: copy.view.table,
};
