import type { JSX } from "@solidjs/web";
import { useNavigate } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { GroupsView } from "#source/contract/api.ts";
import { createGroup, loadGroups } from "#source/client/api/groups.ts";
import { problemsOf } from "#source/client/api/transport.ts";
import { Badge, BadgeTone } from "#source/client/components/badge.tsx";
import { Button, ButtonTone } from "#source/client/components/button.tsx";
import { Dialog } from "#source/client/components/dialog.tsx";
import { Field } from "#source/client/components/field.tsx";
import { showToast, ToastTone } from "#source/client/components/toast.tsx";
import { copy, groupsLead } from "#source/client/copy.ts";
import { chooseCurrentGroup, currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import { formText, submittedForm } from "#source/client/forms.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { lotsPath } from "#source/client/paths.ts";

export function GroupsScreen(): JSX.Element {
  const navigate = useNavigate();
  const view = createMemo(async () => loadGroups());
  usePageTitle(() => copy.myGroups);
  const [isDialogOpen, setDialogOpen] = createSignal(false);
  const [inviteOpen, setInviteOpen] = createSignal(false);
  const current = createMemo(() => currentGroupId() ?? storedGroupId());
  const choose = (id: string): void => {
    chooseCurrentGroup(id);
    navigate(lotsPath());
  };
  return (
    <article class="page groups">
      <header class="groups-header">
        <div>
          <h1 class="page-title">{copy.myGroups}</h1>
          <p class="muted">{groupsLead(view().groups.length)}</p>
        </div>
        <div class="groups-actions">
          <Button onClick={() => setDialogOpen(true)}>{copy.newGroup}</Button>
          <Button onClick={() => setInviteOpen(true)} tone={ButtonTone.SECONDARY}>
            {copy.enterWithInvite}
          </Button>
        </div>
      </header>
      <Show when={view().groups.length > 0} fallback={<p class="empty">{copy.emptyGroups}</p>}>
        <ul class="groups-list">
          <For each={view().groups}>
            {(group) => (
              <li>
                <GroupCard
                  group={group}
                  isCurrent={group.id === current()}
                  onChoose={() => choose(group.id)}
                />
              </li>
            )}
          </For>
        </ul>
      </Show>
      <ul class="groups-list example">
        <li>
          <ExampleCard
            meta={copy.groupExampleMetaAdmin}
            name={copy.groupExampleAdmin}
            role={copy.groupRoleAdmin}
          />
        </li>
        <li>
          <ExampleCard
            meta={copy.groupExampleMetaMember}
            name={copy.groupExampleMember}
            role={copy.groupRoleMember}
          />
        </li>
      </ul>
      <CreateGroupDialog onClose={() => setDialogOpen(false)} open={isDialogOpen()} />
      <InviteDialog onClose={() => setInviteOpen(false)} open={inviteOpen()} />
    </article>
  );
}

function InviteDialog(props: InviteDialogProps): JSX.Element {
  return (
    <Dialog
      closeLabel={copy.close}
      onClose={props.onClose}
      open={props.open}
      title={copy.enterWithInvite}
    >
      <p>{copy.inviteText}</p>
      <p class="notice">{copy.inviteEmpty}</p>
      <div class="dialog-actions">
        <Button onClick={props.onClose} tone={ButtonTone.SECONDARY}>
          {copy.close}
        </Button>
      </div>
    </Dialog>
  );
}

function GroupCard(props: GroupCardProps): JSX.Element {
  return (
    <a
      aria-current={props.isCurrent ? "true" : undefined}
      class="card groups-card"
      data-current={props.isCurrent ? "true" : undefined}
      href={lotsPath()}
      onClick={(event) => {
        event.preventDefault();
        props.onChoose();
      }}
    >
      <span class="groups-name">{props.group.name}</span>
    </a>
  );
}

function ExampleCard(props: ExampleCardProps): JSX.Element {
  return (
    <article class="card groups-card">
      <div class="groups-card-top">
        <span class="groups-name">{props.name}</span>
        <Badge tone={BadgeTone.ROLE}>{props.role}</Badge>
      </div>
      <p class="muted">{props.meta}</p>
    </article>
  );
}

function CreateGroupDialog(props: CreateGroupDialogProps): JSX.Element {
  const navigate = useNavigate();
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const submit = async (event: SubmitEvent): Promise<void> => {
    const name = formText(submittedForm(event), "name");
    try {
      const created = await createGroup({ name });
      chooseCurrentGroup(created.group.id);
      showToast(ToastTone.SUCCESS, copy.groupCreated);
      navigate(lotsPath());
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  return (
    <Dialog closeLabel={copy.close} onClose={props.onClose} open={props.open} title={copy.newGroup}>
      <form onSubmit={submit}>
        <Field label={copy.groupName}>
          <input name="name" required type="text" />
        </Field>
        <ProblemList problems={problems()} />
        <div class="dialog-actions">
          <Button onClick={props.onClose} tone={ButtonTone.SECONDARY}>
            {copy.cancel}
          </Button>
          <Button isSubmit>{copy.newGroup}</Button>
        </div>
      </form>
    </Dialog>
  );
}

type ExampleCardProps = {
  meta: string;
  name: string;
  role: string;
};

type CreateGroupDialogProps = {
  onClose: () => void;
  open: boolean;
};

type GroupCardProps = {
  group: GroupsView["groups"][number];
  isCurrent: boolean;
  onChoose: () => void;
};

type InviteDialogProps = {
  onClose: () => void;
  open: boolean;
};
