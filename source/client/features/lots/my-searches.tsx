import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { ListSearchView } from '#source/contract/api';
import type { ListFilter } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button } from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { PlusIcon, TrashIcon } from '#source/client/design-system/icon';
import { Menu, MenuTriggerLook } from '#source/client/design-system/menu';
import { TextField } from '#source/client/design-system/text-field';
import { useNotify } from '#source/client/design-system/toast';
import { Tone } from '#source/client/design-system/tone';
import { formText, submittedForm } from '#source/client/forms';
import { useListSearches } from '#source/client/saved-searches';
import { screenCopy } from '#source/client/texts/screen-copy';
import { removeSearchText } from '#source/client/texts/sentences';
import { DialogName } from '#source/contract/app-addresses';
import { listQuery } from '#source/contract/list-query';
import { TextKind, textLimits } from '#source/domain/field-limits';

export function MySearches(props: MySearchesProps): ReactNode {
  const entry = useSearchEntry(props);
  const { isBusy, isSaving, removing, searches, setIsSaving, setRemoving, submit } = entry;
  return (
    <>
      <SearchMenu
        listPath={props.listPath}
        onAdd={() => {
          setIsSaving(true);
        }}
        onRemove={setRemoving}
        searches={searches}
      />
      <SaveSearchDialog
        isBusy={isBusy}
        isOpen={isSaving}
        onOpenChange={setIsSaving}
        onSubmit={submit}
      />
      <AlertDialog
        isBusy={isBusy}
        isOpen={removing != null}
        onCancel={() => {
          setRemoving(null);
        }}
        onConfirm={async () => {
          if (removing != null && (await entry.remove(removing))) {
            setRemoving(null);
            return true;
          }
          return false;
        }}
        text={removeSearchText(removing?.name ?? '')}
        title={screenCopy.search.remove}
      />
    </>
  );
}

function SaveSearchDialog(props: SaveSearchDialogProps): ReactNode {
  return (
    <Dialog
      isCloseShown={false}
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      route={DialogName.SAVE_SEARCH}
      title={screenCopy.search.add}
    >
      <DialogForm.Root
        actions={
          <>
            <DialogForm.Cancel
              onClick={() => {
                props.onOpenChange(false);
              }}
            />
            <Button isBusy={props.isBusy} isSubmit>
              {copy.action.save}
            </Button>
          </>
        }
        onSubmit={props.onSubmit}
      >
        <TextField
          hint={screenCopy.search.hint}
          isRequired
          label={screenCopy.search.name}
          maximumLength={textLimits[TextKind.NAME].maximumLength}
          name="searchName"
        />
      </DialogForm.Root>
    </Dialog>
  );
}

function useSearchEntry(props: MySearchesProps): SearchEntry {
  const notify = useNotify();
  const listSearches = useListSearches(props.groupId);
  const [isSaving, setIsSaving] = useState(false);
  const [removing, setRemoving] = useState<ListSearchView | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const submit = async (event: FormSubmit): Promise<void> => {
    const name = formText(submittedForm(event), 'searchName').trim();
    if (name.length === 0) {
      return;
    }
    setIsBusy(true);
    const query = String(listQuery(props.filter));
    const isSaved = await listSearches.save({ name, query });
    setIsBusy(false);
    if (isSaved) {
      setIsSaving(false);
      notify(screenCopy.search.saved);
      return;
    }
    notify(screenCopy.search.saveFailed, Tone.DANGER);
  };
  const remove = async (search: ListSearchView): Promise<boolean> => {
    setIsBusy(true);
    const isRemoved = await listSearches.remove(search.id);
    setIsBusy(false);
    if (isRemoved) {
      notify(screenCopy.search.removed);
      return true;
    }
    notify(screenCopy.search.removeFailed, Tone.DANGER);
    return false;
  };
  return {
    isBusy,
    isSaving,
    remove,
    removing,
    searches: listSearches.searches,
    setIsSaving,
    setRemoving,
    submit,
  };
}

function SearchMenu({ listPath, onAdd, onRemove, searches }: SearchMenuProps): ReactNode {
  return (
    <Menu.Root label={screenCopy.search.title} look={MenuTriggerLook.CHIP}>
      {searches.length === 0 ? (
        <Menu.Note>{screenCopy.search.empty}</Menu.Note>
      ) : (
        searches.map((search) => (
          <Menu.Link
            href={listPath(new URLSearchParams(search.query))}
            key={search.id}
            secondaryAction={{
              icon: TrashIcon,
              label: copy.action.remove,
              onClick: () => {
                onRemove(search);
              },
            }}
          >
            {search.name}
          </Menu.Link>
        ))
      )}
      <Menu.Divider />
      <Menu.Action icon={PlusIcon} onClick={onAdd}>
        {screenCopy.search.add}
      </Menu.Action>
    </Menu.Root>
  );
}

type MySearchesProps = {
  filter: ListFilter;
  groupId: string;
  listPath: (query: URLSearchParams) => string;
};

type SaveSearchDialogProps = {
  isBusy: boolean;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (event: FormSubmit) => Promise<void>;
};

type SearchEntry = {
  isBusy: boolean;
  isSaving: boolean;
  remove: (search: ListSearchView) => Promise<boolean>;
  removing: ListSearchView | null;
  searches: ReadonlyArray<ListSearchView>;
  setIsSaving: (isSaving: boolean) => void;
  setRemoving: (search: ListSearchView | null) => void;
  submit: (event: FormSubmit) => Promise<void>;
};

type SearchMenuProps = {
  listPath: (query: URLSearchParams) => string;
  onAdd: () => void;
  onRemove: (search: ListSearchView) => void;
  searches: ReadonlyArray<ListSearchView>;
};
