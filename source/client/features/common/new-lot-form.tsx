import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import type { ButtonSize } from '#source/client/design-system/button';
import { createLot } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { ButtonLook } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PlusIcon } from '#source/client/design-system/icon';
import { linkEntryProblems, newLotFrom } from '#source/client/features/common/new-lot-request';
import { useNavigate } from '#source/client/navigate';
import { lotPath } from '#source/client/paths';
import { WindowName } from '#source/contract/app-addresses';

const NewLotFields = lazy(async () => {
  const { NewLotFields: shown } = await import('#source/client/features/common/new-lot-fields');
  return { default: shown };
});

export function NewLotForm(props: NewLotFormProps): ReactNode {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<ReadonlyArray<string>>([]);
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
      navigate(lotPath(created.opportunity.id));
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
      description={copy.lot.addHelp}
      doneText={copy.lot.added}
      isSaving={isSaving}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setIsLinkEntry(true);
          setProblems([]);
        }
      }}
      onSubmit={submit}
      problems={problems}
      route={WindowName.NEW_LOT}
      title={copy.lot.add}
      triggerIcon={PlusIcon}
      triggerLabel={copy.lot.add}
      triggerLook={ButtonLook.SECONDARY}
      triggerSize={props.triggerSize}
    >
      <NewLotFields groupId={props.groupId} onLinkEntryChange={setIsLinkEntry} />
    </FormDialog>
  );
}

type NewLotFormProps = { groupId: string; triggerSize?: ButtonSize | undefined };
