import type { ReactNode } from 'react';
import type { BidRequest } from '#source/contract/api';
import type { GroupBid } from '#source/contract/shared';
import { useAccount } from '#source/client/account';
import { editBid, undoBid } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { RowActions } from '#source/client/design-system/action-group';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PenIcon, TrashIcon } from '#source/client/design-system/icon';
import { windowRoute } from '#source/client/design-system/window-route';
import { BidFields, DEFAULT_STAGE_COUNT } from '#source/client/features/common/bid-fields';
import { bidFrom } from '#source/client/features/common/bid-form';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatShortMoment } from '#source/client/format';
import { lastModifiedText } from '#source/client/texts/sentences';
import { WindowName } from '#source/contract/app-addresses';

export function BidRowActions(props: BidRowActionsProps): ReactNode {
  const account = useAccount();
  const action = useViewAction<unknown>(props.onChanged);
  const { bid, opportunity } = props.item;
  if (account.view?.person.id !== bid.createdBy) {
    return null;
  }
  return (
    <RowActions>
      <FormDialog
        doneText={copy.bid.updated}
        isSaving={action.isSaving()}
        isTriggerIconOnly
        note={lastModifiedText(formatShortMoment(bid.updatedAt))}
        onSubmit={(form) => action.run(() => editBid(opportunity.id, bid.id, editRequest(form)))}
        problems={action.problems()}
        route={windowRoute(WindowName.EDIT_BID, bid.id)}
        title={copy.bid.edit}
        triggerIcon={PenIcon}
        triggerLabel={copy.action.edit}
      >
        <BidFields
          amountInCents={bid.amountInCents}
          progressStatus={bid.progressStatus}
          progressStatuses={[bid.progressStatus, ...bid.nextProgressStatuses]}
          stageCount={DEFAULT_STAGE_COUNT}
          terms={bid}
        />
      </FormDialog>
      <AlertDialog
        isBusy={action.isSaving()}
        onConfirm={() => action.run(() => undoBid(opportunity.id, bid.id))}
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

type BidRowActionsProps = { item: GroupBid; onChanged: () => void };
