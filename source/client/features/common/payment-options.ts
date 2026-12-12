import { copy } from '#source/client/copy';
import { paymentMethodLabel } from '#source/client/texts/group-labels';
import { PaymentMethod } from '#source/domain/bid';

export const paymentOptions = [
  { label: copy.common.blankChoice, value: '' },
  ...Object.values(PaymentMethod).map((method) => ({
    label: paymentMethodLabel(method),
    value: method,
  })),
];
