import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { LotPageView } from '#source/contract/api';
import { editLot } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PenIcon } from '#source/client/design-system/icon';
import { newLotFrom } from '#source/client/features/common/new-lot-request';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatShortMoment } from '#source/client/format';
import { editLotTitle, lastModifiedText } from '#source/client/texts/sentences';

export const EDIT_LOT_ROUTE = 'edit-lot';
const NewLotFields = lazy(async () =>
  import('#source/client/features/common/new-lot-fields').then((module) => ({
    default: module.NewLotFields,
  })),
);

export function EditLotDialog(props: EditLotDialogProps): ReactNode {
  const action = useViewAction(props.onView);
  const { opportunity } = props.view;
  return (
    <FormDialog
      description={copy.lot.editNote}
      doneText={copy.lot.updated}
      isSaving={action.isSaving()}
      note={lastModifiedText(formatShortMoment(opportunity.updatedAt))}
      onSubmit={async (form) => action.run(async () => editLot(opportunity.id, newLotFrom(form)))}
      problems={action.problems()}
      route={EDIT_LOT_ROUTE}
      title={editLotTitle(opportunity.lot.sourceIdentifier)}
      triggerIcon={PenIcon}
      triggerLabel={copy.lot.edit}
      triggerLook={ButtonLook.SECONDARY}
      triggerSize={ButtonSize.SMALL}
    >
      <NewLotFields groupId={opportunity.groupId} lock={props.view.lock} saved={opportunity.lot} />
    </FormDialog>
  );
}

type EditLotDialogProps = { onView: (view: LotPageView) => void; view: LotPageView };
