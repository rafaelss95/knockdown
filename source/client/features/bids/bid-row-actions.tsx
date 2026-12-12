import type { ReactNode } from 'react';
import { useState } from 'react';
import type { BidRequest } from '#source/contract/api';
import type { GroupBid } from '#source/contract/shared';
import { useAccount } from '#source/client/account';
import { editBid, undoBid } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import {
  bidProgressStatusLabel,
  copy,
  lastModifiedText,
  paymentMethodLabel,
  stageLabel,
} from '#source/client/copy';
import { RowActions } from '#source/client/design-system/action-group';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { dialogRoute } from '#source/client/design-system/dialog-route';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { PenIcon, TrashIcon } from '#source/client/design-system/icon';
import { MoneyField } from '#source/client/design-system/money-field';
import { SelectField } from '#source/client/design-system/select-field';
import { bidFrom } from '#source/client/features/common/bid-form';
import { centsToField, formatShortMoment } from '#source/client/format';
import { PaymentMethod } from '#source/domain/bid';

const STAGE_CHOICE_COUNT = 2;
const stageOptions = [
  { label: copy.common.blankChoice, value: '' },
  ...Array.from({ length: STAGE_CHOICE_COUNT }, (_, index) => ({
    label: stageLabel(index + 1),
    value: String(index + 1),
  })),
];
const paymentOptions = [
  { label: copy.common.blankChoice, value: '' },
  ...Object.values(PaymentMethod).map((method) => ({
    label: paymentMethodLabel(method),
    value: method,
  })),
];

export function BidRowActions(props: BidRowActionsProps): ReactNode {
  const account = useAccount();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const { bid, opportunity } = props.item;
  if (account.view?.person.id !== bid.createdBy) {
    return null;
  }
  const run = async (work: () => Promise<unknown>): Promise<boolean> => {
    setIsSaving(true);
    try {
      await work();
      setProblems([]);
      props.onChanged();
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  const progressStatuses = [bid.progressStatus, ...bid.nextProgressStatuses];
  return (
    <RowActions>
      <FormDialog
        doneText={copy.bid.updated}
        isSaving={isSaving}
        isTriggerIconOnly
        note={lastModifiedText(formatShortMoment(bid.updatedAt))}
        onSubmit={async (form) =>
          run(async () => editBid(opportunity.id, bid.id, editRequest(form)))
        }
        problems={problems}
        route={dialogRoute('edit-bid', bid.id)}
        submitLabel={copy.action.save}
        title={copy.bid.edit}
        triggerIcon={PenIcon}
        triggerLabel={copy.action.edit}
      >
        <MoneyField
          defaultValue={centsToField(bid.amountInCents)}
          isRequired
          label={copy.bid.amount}
          name="amount"
        />
        <FieldRow>
          <SelectField
            defaultValue={bid.progressStatus}
            label={copy.bid.progressStatus}
            name="progressStatus"
            options={progressStatuses.map((progressStatus) => ({
              label: bidProgressStatusLabel(progressStatus),
              value: progressStatus,
            }))}
          />
          <SelectField
            defaultValue={bid.stageNumber == null ? '' : String(bid.stageNumber)}
            label={copy.auction.stage}
            name="stage"
            options={stageOptions}
          />
        </FieldRow>
        <FieldRow>
          <MoneyField
            defaultValue={bid.depositInCents == null ? '' : centsToField(bid.depositInCents)}
            label={copy.bid.deposit}
            name="deposit"
          />
          <SelectField
            defaultValue={bid.paymentMethod ?? ''}
            label={copy.bid.paymentMethod}
            name="paymentMethod"
            options={paymentOptions}
          />
        </FieldRow>
      </FormDialog>
      <AlertDialog
        isBusy={isSaving}
        onConfirm={async () => run(async () => undoBid(opportunity.id, bid.id))}
        text={copy.bid.removeText}
        title={copy.bid.remove}
        trigger={{ icon: TrashIcon, label: copy.action.remove }}
      />
    </RowActions>
  );
}

function editRequest(form: FormData): BidRequest {
  return { ...bidFrom(form), isConfirmed: true };
}

type BidRowActionsProps = {
  item: GroupBid;
  onChanged: () => void;
};
