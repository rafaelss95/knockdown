import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccount } from '#source/client/account.ts';
import { createGroup } from '#source/client/api/groups.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy, groupsSubtitleText } from '#source/client/copy.ts';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton.tsx';
import { Loaded } from '#source/client/features/common/loaded.tsx';
import { GroupList } from '#source/client/features/groups/group-list.tsx';
import { JoinDialog } from '#source/client/features/groups/join-dialog.tsx';
import { formText } from '#source/client/forms.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { membersPath } from '#source/client/paths.ts';

export function GroupsScreen(): ReactNode {
  usePageTitle(copy.myGroups);
  const account = useAccount();
  return (
    <>
      <PageHeader
        actions={
          <>
            <JoinDialog />
            <NewGroupDialog />
          </>
        }
        subtitle={account.view == null ? null : groupsSubtitleText(account.view.groups.length)}
        title={copy.myGroups}
      />
      <Loaded
        fallback={<ScreenSkeleton columnCount={1} rowCount={3} variant={SkeletonVariant.TABLE} />}
        loaded={account}
      >
        {(view) => <GroupList groups={view.groups} />}
      </Loaded>
    </>
  );
}

function NewGroupDialog(): ReactNode {
  const navigate = useNavigate();
  const account = useAccount();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const submit = async (form: FormData): Promise<boolean> => {
    setIsSaving(true);
    try {
      const created = await createGroup({ name: formText(form, 'name') });
      account.reload();
      void navigate(membersPath(created.group.id));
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
      description={copy.createGroupHelp}
      doneText={copy.groupCreated}
      isSaving={isSaving}
      onSubmit={submit}
      problems={problems}
      submitLabel={copy.save}
      title={copy.createGroup}
      triggerIcon={IconKind.PLUS}
      triggerLabel={copy.createGroup}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.PRIMARY}
    >
      <TextField
        isRequired
        label={copy.groupName}
        name="name"
        placeholder={copy.groupNamePlaceholder}
      />
    </FormDialog>
  );
}
