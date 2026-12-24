import type { BidRequest } from '#source/contract/api';
import type { BidTerms } from '#source/domain/bid';
import { copy } from '#source/client/copy';
import { enumValue } from '#source/client/enums';
import { formatMoney, parseCents } from '#source/client/format';
import { FormError, formText, optionalCents, optionalWholeNumber } from '#source/client/forms';
import { paymentMethodLabel, stageLabel } from '#source/client/texts/group-labels';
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
  const depositInCents = optionalCents(form, 'deposit');
  if (depositInCents == null && formText(form, 'deposit').length > 0) {
    throw new FormError([BidProblem.DEPOSIT]);
  }
  return {
    amountInCents,
    progressStatus,
    terms: {
      depositInCents,
      paymentMethod: enumValue(Object.values(PaymentMethod), formText(form, 'paymentMethod')),
      stageNumber: optionalWholeNumber(form, 'stage'),
    },
  };
}

export function bidTermsText(terms: BidTerms): string {
  return [
    terms.stageNumber == null ? '' : stageLabel(terms.stageNumber),
    terms.depositInCents == null ? '' : `${copy.bid.deposit} ${formatMoney(terms.depositInCents)}`,
    terms.paymentMethod == null ? '' : paymentMethodLabel(terms.paymentMethod),
  ]
    .filter((part) => part.length > 0)
    .join(' · ');
}

export type RequestedBid = Omit<BidRequest, 'isConfirmed'>;
