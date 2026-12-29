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
import { lastModifiedText } from '#source/client/texts/sentences';
import { DialogName } from '#source/contract/app-addresses';

const NewLotFields = lazy(async () => {
  const { NewLotFields: shown } = await import('#source/client/features/common/new-lot-fields');
  return { default: shown };
});

export function EditLotDialog(props: EditLotDialogProps): ReactNode {
  const action = useViewAction(props.onView);
  const { opportunity } = props.view;
  return (
    <FormDialog
      description={copy.lot.editNote}
      doneText={copy.lot.updated}
      isSaving={action.isSaving()}
      note={lastModifiedText(formatShortMoment(opportunity.updatedAt))}
      onSubmit={(form) => action.run(() => editLot(opportunity.id, newLotFrom(form)))}
      problems={action.problems()}
      route={DialogName.EDIT_LOT}
      title={copy.lot.edit}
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
