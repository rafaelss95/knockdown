import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { GroupsView } from '#source/contract/api';
import { renameMe } from '#source/client/api/people';
import { copy } from '#source/client/copy';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PenIcon } from '#source/client/design-system/icon';
import { useViewAction } from '#source/client/features/common/view-action';
import { formText } from '#source/client/forms';

const NameFields = lazy(async () => {
  const { NameFields: shown } = await import('#source/client/features/shell/name-fields');
  return { default: shown };
});

export function NameDialog(props: NameDialogProps): ReactNode {
  const action = useViewAction(props.onRenamed);
  return (
    <FormDialog
      doneText={copy.account.nameSaved}
      isSaving={action.isSaving()}
      isTriggerIconOnly
      onClose={props.onClosed}
      onSubmit={(form) =>
        action.run(async () => {
          const view = await renameMe({ displayName: formText(form, 'displayName') });
          return view.person;
        })
      }
      problems={action.problems()}
      route={props.route}
      title={copy.account.yourName}
      triggerIcon={PenIcon}
      triggerLabel={copy.action.edit}
    >
      <NameFields displayName={props.displayName} />
    </FormDialog>
  );
}

type NameDialogProps = {
  displayName: string;
  onClosed: () => void;
  onRenamed: (person: GroupsView['person']) => void;
  route: string;
};
