import type { ReactNode } from 'react';
import { useState } from 'react';
import type { BidRequest } from '#source/contract/api.ts';
import type { GroupBid } from '#source/contract/shared.ts';
import { useAccount } from '#source/client/account.ts';
import { editBid, undoBid } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { bidStatusLabel, copy, paymentMethodLabel, stageLabel } from '#source/client/copy.ts';
import { RowActions } from '#source/client/design-system/action-group.tsx';
import { ConfirmDialog } from '#source/client/design-system/confirm-dialog.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { bidFrom } from '#source/client/features/lot/bids-panel.tsx';
import { centsToField } from '#source/client/format.ts';
import { nextStatuses, PaymentMethod } from '#source/domain/bid.ts';

const STAGE_CHOICE_COUNT = 2;
const stageOptions = [
  { label: copy.blankChoice, value: '' },
  ...Array.from({ length: STAGE_CHOICE_COUNT }, (_, index) => ({
    label: stageLabel(index + 1),
    value: String(index + 1),
  })),
];
const paymentOptions = [
  { label: copy.blankChoice, value: '' },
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
  const statuses = [bid.status, ...nextStatuses(bid.status)];
  return (
    <RowActions>
      <FormDialog
        isSaving={isSaving}
        isTriggerIconOnly
        onSubmit={async (form) =>
          run(async () => editBid(opportunity.id, bid.id, editRequest(form)))
        }
        problems={problems}
        submitLabel={copy.save}
        title={copy.editBid}
        triggerIcon={IconKind.PEN}
        triggerLabel={copy.edit}
      >
        <MoneyField
          defaultValue={centsToField(bid.amountInCents)}
          isRequired
          label={copy.bidAmount}
          name="amount"
        />
        <FieldRow>
          <SelectField
            defaultValue={bid.status}
            label={copy.bidStatus}
            name="status"
            options={statuses.map((status) => ({ label: bidStatusLabel(status), value: status }))}
          />
          <SelectField
            defaultValue={bid.stageNumber == null ? '' : String(bid.stageNumber)}
            label={copy.auctionStage}
            name="stage"
            options={stageOptions}
          />
        </FieldRow>
        <FieldRow>
          <MoneyField
            defaultValue={bid.depositInCents == null ? '' : centsToField(bid.depositInCents)}
            label={copy.deposit}
            name="deposit"
          />
          <SelectField
            defaultValue={bid.paymentMethod ?? ''}
            label={copy.paymentMethod}
            name="paymentMethod"
            options={paymentOptions}
          />
        </FieldRow>
      </FormDialog>
      <ConfirmDialog
        isBusy={isSaving}
        onConfirm={async () => run(async () => undoBid(opportunity.id, bid.id))}
        text={copy.removeBidText}
        title={copy.removeBid}
        triggerIcon={IconKind.TRASH}
        triggerLabel={copy.remove}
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
