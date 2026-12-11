import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccount } from '#source/client/account';
import { createGroup } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy, groupsSubtitleText } from '#source/client/copy';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PlusIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { FormFields } from '#source/client/features/common/form-fields';
import { Loaded } from '#source/client/features/common/loaded';
import { GroupList } from '#source/client/features/groups/group-list';
import { JoinDialog } from '#source/client/features/groups/join-dialog';
import { formRequest } from '#source/client/forms';
import { usePageTitle } from '#source/client/page-title';
import { membersPath } from '#source/client/paths';
import { groupNameForm } from '#source/contract/forms';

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
      const created = await createGroup(formRequest(form, groupNameForm));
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
      route="new-group"
      submitLabel={copy.save}
      title={copy.createGroup}
      triggerIcon={PlusIcon}
      triggerLabel={copy.createGroup}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.PRIMARY}
    >
      <FormFields
        form={groupNameForm}
        texts={{ name: { label: copy.groupName, placeholder: copy.groupNamePlaceholder } }}
      />
    </FormDialog>
  );
}
