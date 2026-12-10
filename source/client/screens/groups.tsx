import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { GroupsView } from '#source/contract/api.ts';
import { useAccount } from '#source/client/account.ts';
import { createGroup } from '#source/client/api/groups.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { groupLotsPath } from '#source/client/paths.ts';

export function GroupsScreen(): ReactNode {
  usePageTitle(copy.groups);
  const account = useAccount();
  return (
    <>
      <h1>{copy.groups}</h1>
      <div className="stack">
        <Loaded
          fallback={<ScreenSkeleton columnCount={1} rowCount={3} variant={SkeletonVariant.TABLE} />}
          loaded={account}
        >
          {(view) => <GroupList groups={view.groups} />}
        </Loaded>
        <NewGroupForm />
      </div>
    </>
  );
}

function GroupList(props: GroupListProps): ReactNode {
  return props.groups.length > 0 ? (
    <ul className="stack">
      {props.groups.map((group) => (
        <li key={group.id}>
          <a className="lot-title" href={groupLotsPath(group.id)}>
            {group.name}
          </a>
        </li>
      ))}
    </ul>
  ) : (
    <p className="empty">{copy.emptyGroups}</p>
  );
}

function NewGroupForm(): ReactNode {
  const navigate = useNavigate();
  const account = useAccount();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const submit = async (event: FormSubmit): Promise<void> => {
    const name = formText(submittedForm(event), 'name');
    setIsSaving(true);
    try {
      const created = await createGroup({ name });
      account.reload();
      void navigate(groupLotsPath(created.group.id));
    } catch (error) {
      setProblems(problemsOf(error));
      setIsSaving(false);
    }
  };
  return (
    <form className="panel form" onSubmit={submit}>
      <label htmlFor="group-name">{copy.groupName}</label>
      <input id="group-name" name="name" required type="text" />
      <ProblemList problems={problems} />
      <button className="button" disabled={isSaving} type="submit">
        {copy.createGroup}
      </button>
    </form>
  );
}

type GroupListProps = {
  groups: GroupsView['groups'];
};
