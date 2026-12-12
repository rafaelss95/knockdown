import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { LotPageView } from '#source/contract/api';
import { editLot } from '#source/client/api/lots';
import { copy, editLotTitle, lastModifiedText } from '#source/client/copy';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PenIcon } from '#source/client/design-system/icon';
import { newLotFrom } from '#source/client/features/common/new-lot-request';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatShortMoment } from '#source/client/format';

export const EDIT_LOT_ROUTE = 'edit-lot';
const EditLotBody = lazy(async () =>
  import('#source/client/features/lot/edit-lot-body').then((module) => ({
    default: module.EditLotBody,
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
      submitLabel={copy.action.saveChanges}
      title={editLotTitle(opportunity.lot.sourceIdentifier)}
      triggerIcon={PenIcon}
      triggerLabel={copy.lot.edit}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.SECONDARY}
    >
      <EditLotBody opportunity={opportunity} />
    </FormDialog>
  );
}

type EditLotDialogProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
