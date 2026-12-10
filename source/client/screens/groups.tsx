import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { GroupsView } from '#source/contract/api.ts';
import { useAccount } from '#source/client/account.ts';
import { createGroup } from '#source/client/api/groups.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import { formText } from '#source/client/forms.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { TextField } from '#source/client/parts/fields.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { groupLotsPath } from '#source/client/paths.ts';

export function GroupsScreen(): ReactNode {
  usePageTitle(copy.groups);
  const account = useAccount();
  return (
    <>
      <PageHeader actions={<NewGroupDialog />} title={copy.groups} />
      <Loaded
        fallback={<ScreenSkeleton columnCount={1} rowCount={3} variant={SkeletonVariant.TABLE} />}
        loaded={account}
      >
        {(view) => <GroupList groups={view.groups} />}
      </Loaded>
    </>
  );
}

function GroupList(props: GroupListProps): ReactNode {
  return props.groups.length > 0 ? (
    <ul className="group-list">
      {props.groups.map((group) => (
        <li key={group.id}>
          <a className="group-link" href={groupLotsPath(group.id)}>
            <Icon kind={IconKind.USERS} />
            <span className="group-name">{group.name}</span>
            <Icon kind={IconKind.CHEVRON_RIGHT} />
          </a>
        </li>
      ))}
    </ul>
  ) : (
    <p className="empty">{copy.emptyGroups}</p>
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
      void navigate(groupLotsPath(created.group.id));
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
      isSaving={isSaving}
      onSubmit={submit}
      problems={problems}
      submitLabel={copy.createGroup}
      title={copy.createGroup}
      triggerIcon={IconKind.PLUS}
      triggerLabel={copy.createGroup}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.PRIMARY}
    >
      <TextField isRequired label={copy.groupName} name="name" />
    </FormDialog>
  );
}

type GroupListProps = {
  groups: GroupsView['groups'];
};
