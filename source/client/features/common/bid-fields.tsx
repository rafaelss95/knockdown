import type { ReactNode } from 'react';
import type { BidProgressStatus, BidTerms } from '#source/domain/bid';
import { copy } from '#source/client/copy';
import { FieldRow } from '#source/client/design-system/form-section';
import { MoneyField } from '#source/client/design-system/money-field';
import { SelectField } from '#source/client/design-system/select-field';
import { optionsOf } from '#source/client/features/common/select-options';
import { centsToField, countToField } from '#source/client/format';
import {
  bidProgressStatusLabel,
  paymentMethodLabel,
  stageLabel,
} from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { PaymentMethod } from '#source/domain/bid';

export const DEFAULT_STAGE_COUNT = 2;
const paymentOptions = [
  { label: copy.common.blankChoice, value: '' },
  ...optionsOf(Object.values(PaymentMethod), paymentMethodLabel),
];

export function BidFields(props: BidFieldsProps): ReactNode {
  const stageOptions = [
    { label: copy.common.blankChoice, value: '' },
    ...Array.from({ length: props.stageCount }, (_item, index) => ({
      label: stageLabel(index + 1),
      value: String(index + 1),
    })),
  ];
  return (
    <>
      <MoneyField
        defaultValue={centsToField(props.amountInCents)}
        isRequired
        label={copy.bid.amount}
        name="amount"
      />
      <FieldRow>
        <SelectField
          defaultValue={props.progressStatus}
          label={copy.bid.progressStatus}
          name="progressStatus"
          options={optionsOf(props.progressStatuses, bidProgressStatusLabel)}
        />
        <SelectField
          defaultValue={countToField(props.terms.stageNumber)}
          label={screenCopy.auction.stage}
          name="stage"
          options={stageOptions}
        />
      </FieldRow>
      <FieldRow>
        <MoneyField
          defaultValue={centsToField(props.terms.depositInCents)}
          label={copy.bid.deposit}
          name="deposit"
        />
        <SelectField
          defaultValue={props.terms.paymentMethod ?? ''}
          label={copy.bid.paymentMethod}
          name="paymentMethod"
          options={paymentOptions}
        />
      </FieldRow>
    </>
  );
}

type BidFieldsProps = {
  amountInCents: number | null;
  progressStatus: BidProgressStatus;
  progressStatuses: ReadonlyArray<BidProgressStatus>;
  stageCount: number;
  terms: BidTerms;
};
