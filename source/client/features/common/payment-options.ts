import { copy, paymentMethodLabel } from '#source/client/copy';
import { PaymentMethod } from '#source/domain/bid';

export const paymentOptions = [
  { label: copy.common.blankChoice, value: '' },
  ...Object.values(PaymentMethod).map((method) => ({
    label: paymentMethodLabel(method),
    value: method,
  })),
];
