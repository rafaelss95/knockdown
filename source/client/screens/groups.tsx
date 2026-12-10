import type { JSX } from '@solidjs/web';
import { useNavigate } from '@solidjs/router';
import { createMemo, createSignal, For, Show } from 'solid-js';
import type { GroupsView } from '#source/contract/api.ts';
import { createGroup, loadGroups } from '#source/client/api/groups.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { groupLotsPath } from '#source/client/paths.ts';

export function GroupsScreen(): JSX.Element {
  usePageTitle(() => copy.groups);
  const view = createMemo(async () => loadGroups());
  return (
    <>
      <h1>{copy.groups}</h1>
      <div class="stack">
        <GroupList groups={view().groups} />
        <NewGroupForm />
      </div>
    </>
  );
}

function GroupList(props: GroupListProps): JSX.Element {
  return (
    <Show fallback={<p class="empty">{copy.emptyGroups}</p>} when={props.groups.length > 0}>
      <ul class="stack">
        <For each={props.groups}>
          {(group) => (
            <li>
              <a class="lot-title" href={groupLotsPath(group.id)}>
                {group.name}
              </a>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

function NewGroupForm(): JSX.Element {
  const navigate = useNavigate();
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const [isSaving, setSaving] = createSignal(false);
  const submit = async (event: SubmitEvent): Promise<void> => {
    const name = formText(submittedForm(event), 'name');
    setSaving(true);
    try {
      const created = await createGroup({ name });
      navigate(groupLotsPath(created.group.id));
    } catch (error) {
      setProblems(problemsOf(error));
      setSaving(false);
    }
  };
  return (
    <form class="panel form" onSubmit={submit}>
      <label for="group-name">{copy.groupName}</label>
      <input id="group-name" name="name" required type="text" />
      <ProblemList problems={problems()} />
      <button class="button" disabled={isSaving()} type="submit">
        {copy.createGroup}
      </button>
    </form>
  );
}

type GroupListProps = {
  groups: GroupsView['groups'];
};
