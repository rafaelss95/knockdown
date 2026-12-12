import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccount } from '#source/client/account';
import { createGroup } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PlusIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { FormFields } from '#source/client/features/common/form-fields';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { GroupList } from '#source/client/features/groups/group-list';
import { JoinDialog } from '#source/client/features/groups/join-dialog';
import { formRequest } from '#source/client/forms';
import { usePageTitle } from '#source/client/page-title';
import { membersPath } from '#source/client/paths';
import { groupsSubtitleText } from '#source/client/texts/sentences';
import { groupNameForm } from '#source/contract/forms';

export function GroupsScreen(): ReactNode {
  usePageTitle(copy.group.title);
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
        title={copy.group.title}
      />
      <LoadedScreen loaded={account}>{(view) => <GroupList groups={view.groups} />}</LoadedScreen>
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
      description={copy.group.createHelp}
      doneText={copy.group.created}
      isSaving={isSaving}
      onSubmit={submit}
      problems={problems}
      route="new-group"
      title={copy.group.create}
      triggerIcon={PlusIcon}
      triggerLabel={copy.group.create}
      triggerLook={ButtonLook.PRIMARY}
      triggerSize={ButtonSize.SMALL}
    >
      <FormFields
        form={groupNameForm}
        texts={{ name: { label: copy.group.name, placeholder: copy.group.namePlaceholder } }}
      />
    </FormDialog>
  );
}
