import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import { useNavigate } from 'react-router';
import type { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { createLot } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PlusIcon } from '#source/client/design-system/icon';
import { linkEntryProblems, newLotFrom } from '#source/client/features/common/new-lot-request';
import { lotPath } from '#source/client/paths';

const NewLotFields = lazy(async () =>
  import('#source/client/features/common/new-lot-fields').then((module) => ({
    default: module.NewLotFields,
  })),
);

export function NewLotForm(props: NewLotFormProps): ReactNode {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLinkEntry, setIsLinkEntry] = useState(true);
  const submit = async (form: FormData): Promise<boolean> => {
    if (isLinkEntry) {
      setProblems(linkEntryProblems(form));
      return false;
    }
    setIsSaving(true);
    try {
      const created = await createLot(props.groupId, newLotFrom(form));
      void navigate(lotPath(created.opportunity.id));
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <FormDialog
      description={copy.addOpportunityHelp}
      doneText={copy.opportunityAdded}
      isSaving={isSaving}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setIsLinkEntry(true);
          setProblems([]);
        }
      }}
      onSubmit={submit}
      problems={problems}
      route="new-lot"
      submitLabel={copy.save}
      title={copy.addOpportunity}
      triggerIcon={PlusIcon}
      triggerLabel={copy.addOpportunity}
      triggerSize={props.triggerSize}
      triggerTone={props.triggerTone}
    >
      <NewLotFields groupId={props.groupId} onLinkEntryChange={setIsLinkEntry} />
    </FormDialog>
  );
}

type NewLotFormProps = {
  groupId: string;
  triggerSize?: ButtonSize | undefined;
  triggerTone?: ButtonTone | undefined;
};
