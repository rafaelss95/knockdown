import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import type { GroupsView } from '#source/contract/api';
import { renameMe } from '#source/client/api/people';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PenIcon } from '#source/client/design-system/icon';
import { formText } from '#source/client/forms';

const NameFields = lazy(async () =>
  import('#source/client/features/shell/name-fields').then((module) => ({
    default: module.NameFields,
  })),
);

export function NameDialog(props: NameDialogProps): ReactNode {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  return (
    <FormDialog
      doneText={copy.account.nameSaved}
      isSaving={isSaving}
      isTriggerIconOnly
      onClose={props.onClosed}
      onSubmit={async (form) => {
        setIsSaving(true);
        try {
          const view = await renameMe({ displayName: formText(form, 'displayName') });
          props.onRenamed(view.person);
          setProblems([]);
          return true;
        } catch (error) {
          setProblems(problemsOf(error));
          return false;
        } finally {
          setIsSaving(false);
        }
      }}
      problems={problems}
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
