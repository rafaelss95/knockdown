import type { ReactNode } from 'react';
import { useState } from 'react';
import type { BidRequest } from '#source/contract/api.ts';
import type { GroupBid } from '#source/contract/shared.ts';
import { useAccount } from '#source/client/account.ts';
import { editBid, undoBid } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { bidStatusLabel, copy, paymentMethodLabel, stageLabel } from '#source/client/copy.ts';
import { centsToField } from '#source/client/format.ts';
import { bidFrom } from '#source/client/parts/bids-panel.tsx';
import { ConfirmDialog } from '#source/client/parts/confirm-dialog.tsx';
import { SelectField, TextField, TextKind } from '#source/client/parts/fields.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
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
    <span className="row-actions">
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
        triggerLabel={copy.editBid}
      >
        <TextField
          defaultValue={centsToField(bid.amountInCents)}
          isRequired
          kind={TextKind.DECIMAL}
          label={copy.bidAmount}
          name="amount"
        />
        <div className="field-row">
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
        </div>
        <div className="field-row">
          <TextField
            defaultValue={bid.depositInCents == null ? '' : centsToField(bid.depositInCents)}
            kind={TextKind.DECIMAL}
            label={copy.deposit}
            name="deposit"
          />
          <SelectField
            defaultValue={bid.paymentMethod ?? ''}
            label={copy.paymentMethod}
            name="paymentMethod"
            options={paymentOptions}
          />
        </div>
      </FormDialog>
      <ConfirmDialog
        isBusy={isSaving}
        onConfirm={async () => run(async () => undoBid(opportunity.id, bid.id))}
        text={copy.removeBidText}
        title={copy.removeBid}
        triggerIcon={IconKind.TRASH}
        triggerLabel={copy.removeBid}
      />
    </span>
  );
}

function editRequest(form: FormData): BidRequest {
  return { ...bidFrom(form), isConfirmed: true };
}

type BidRowActionsProps = {
  item: GroupBid;
  onChanged: () => void;
};
