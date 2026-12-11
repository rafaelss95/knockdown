import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { LotPageView } from '#source/contract/api';
import { editLot } from '#source/client/api/lots';
import { copy, editingSinceText, editLotTitle } from '#source/client/copy';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PenIcon } from '#source/client/design-system/icon';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { newLotFrom } from '#source/client/features/common/new-lot-request';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatShortMoment } from '#source/client/format';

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
      description={copy.editLotNote}
      doneText={copy.lotUpdated}
      isSaving={action.isSaving()}
      onSubmit={async (form) => action.run(async () => editLot(opportunity.id, newLotFrom(form)))}
      problems={action.problems()}
      route={EDIT_LOT_ROUTE}
      submitLabel={copy.saveChanges}
      title={editLotTitle(opportunity.lot.sourceIdentifier)}
      triggerIcon={PenIcon}
      triggerLabel={copy.editLot}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.SECONDARY}
    >
      <NewLotFields groupId={opportunity.groupId} saved={opportunity.lot} />
      <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
        {editingSinceText(formatShortMoment(opportunity.updatedAt))}
      </Paragraph>
    </FormDialog>
  );
}

type EditLotDialogProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
