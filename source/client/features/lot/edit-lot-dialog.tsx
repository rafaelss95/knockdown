import type { ReactNode } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router';
import type { LotOutlet } from '#source/client/features/lot/lot-screen';
import { editLot } from '#source/client/api/lots';
import { copy, editingSinceText, editLotTitle } from '#source/client/copy';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { NewLotFields, newLotFrom } from '#source/client/features/common/new-lot-form';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatShortMoment } from '#source/client/format';
import { lotPath } from '#source/client/paths';

const FIRST_HISTORY_KEY = 'default';

export function EditLotDialog(): ReactNode {
  const outlet = useOutletContext<LotOutlet>();
  const navigate = useNavigate();
  const location = useLocation();
  const action = useViewAction(outlet.onView);
  const { opportunity } = outlet.view;
  const leave = (): void => {
    if (location.key === FIRST_HISTORY_KEY) {
      void navigate(lotPath(opportunity.id), { replace: true });
      return;
    }
    void navigate(-1);
  };
  return (
    <FormDialog
      description={copy.editLotNote}
      doneText={copy.lotUpdated}
      isOpen
      isSaving={action.isSaving()}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          leave();
        }
      }}
      onSubmit={async (form) => action.run(async () => editLot(opportunity.id, newLotFrom(form)))}
      problems={action.problems()}
      route={null}
      submitLabel={copy.saveChanges}
      title={editLotTitle(opportunity.lot.sourceIdentifier)}
    >
      <NewLotFields groupId={opportunity.groupId} saved={opportunity.lot} />
      <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
        {editingSinceText(formatShortMoment(opportunity.updatedAt))}
      </Paragraph>
    </FormDialog>
  );
}
