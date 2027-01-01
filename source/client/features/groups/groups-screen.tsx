import type { ReactNode } from 'react';
import type { CreatedGroup } from '#source/contract/api';
import { useAccount } from '#source/client/account';
import { createGroup } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PlusIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { FormFields } from '#source/client/features/common/form-fields';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { useViewAction } from '#source/client/features/common/view-action';
import { GroupList } from '#source/client/features/groups/group-list';
import { JoinDialog } from '#source/client/features/groups/join-dialog';
import { formRequest } from '#source/client/forms';
import { useNavigate } from '#source/client/navigate';
import { usePageTitle } from '#source/client/page-title';
import { membersPath } from '#source/client/paths';
import { groupsSubtitleText } from '#source/client/texts/group-texts';
import { WindowName } from '#source/contract/app-addresses';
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
  const action = useViewAction<CreatedGroup>((created) => {
    account.reload();
    navigate(membersPath(created.group.id));
  });
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() => createGroup(formRequest(form, groupNameForm)));
  return (
    <FormDialog
      description={copy.group.createHelp}
      doneText={copy.group.created}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      route={WindowName.NEW_GROUP}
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
