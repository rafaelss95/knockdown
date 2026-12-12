import type { BidTerms } from '#source/domain/bid';
import { enumValue } from '#source/client/enums';
import { parseCents, parseWholeNumber } from '#source/client/format';
import { FormError, formText } from '#source/client/forms';
import { BidProblem, BidProgressStatus, PaymentMethod } from '#source/domain/bid';

export function bidFrom(form: FormData): RequestedBid {
  const amountInCents = parseCents(formText(form, 'amount'));
  const progressStatus = enumValue(
    Object.values(BidProgressStatus),
    formText(form, 'progressStatus'),
  );
  if (amountInCents == null || progressStatus == null) {
    throw new FormError(['bid']);
  }
  const depositText = formText(form, 'deposit');
  const stageText = formText(form, 'stage');
  const depositInCents = depositText.length === 0 ? null : parseCents(depositText);
  const stageNumber = stageText.length === 0 ? null : parseWholeNumber(stageText);
  if (depositText.length > 0 && depositInCents == null) {
    throw new FormError([BidProblem.DEPOSIT]);
  }
  if (stageText.length > 0 && stageNumber == null) {
    throw new FormError([BidProblem.STAGE]);
  }
  return {
    amountInCents,
    progressStatus,
    terms: {
      depositInCents,
      paymentMethod: enumValue(Object.values(PaymentMethod), formText(form, 'paymentMethod')),
      stageNumber,
    },
  };
}

export type RequestedBid = {
  readonly amountInCents: number;
  readonly progressStatus: BidProgressStatus;
  readonly terms: BidTerms;
};
