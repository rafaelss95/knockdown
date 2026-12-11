import type { BidTerms } from '#source/domain/bid.ts';
import { enumValue } from '#source/client/enums.ts';
import { parseCents, parseWholeNumber } from '#source/client/format.ts';
import { FormError, formText } from '#source/client/forms.ts';
import { BidProblem, BidStatus, PaymentMethod } from '#source/domain/bid.ts';

export function bidFrom(form: FormData): RequestedBid {
  const amountInCents = parseCents(formText(form, 'amount'));
  const status = enumValue(Object.values(BidStatus), formText(form, 'status'));
  if (amountInCents == null || status == null) {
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
    status,
    terms: {
      depositInCents,
      paymentMethod: enumValue(Object.values(PaymentMethod), formText(form, 'paymentMethod')),
      stageNumber,
    },
  };
}

export type RequestedBid = {
  amountInCents: number;
  status: BidStatus;
  terms: BidTerms;
};
