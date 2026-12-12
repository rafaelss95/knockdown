import type { ReactNode } from 'react';
import { useState } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { SettingsView } from '#source/contract/api';
import { initialsOf } from '#source/client/account';
import {
  cancelInvitation,
  changeRole,
  inviteMember,
  removeMember,
  renameGroup,
  resendInvitation,
} from '#source/client/api/groups';
import {
  bouncedInvitationText,
  cancelInvitationText,
  copy,
  invitationSentText,
  inviteDescription,
  pendingInvitationsTitle,
  removeMemberText,
} from '#source/client/copy';
import { RowActions } from '#source/client/design-system/action-group';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { DataView } from '#source/client/design-system/data-view';
import { FormDialog } from '#source/client/design-system/form-dialog';
import {
  AlertIcon,
  CloseIcon,
  MailPlusIcon,
  PenIcon,
  TrashIcon,
} from '#source/client/design-system/icon';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { Tone } from '#source/client/design-system/tone';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { FormFields } from '#source/client/features/common/form-fields';
import { useViewAction } from '#source/client/features/common/view-action';
import { AdminAction } from '#source/client/features/members/admin-action';
import { formatLocalDay } from '#source/client/format';
import { formRequest } from '#source/client/forms';
import { ApiProblem } from '#source/contract/api';
import { groupNameForm, memberForm } from '#source/contract/forms';
import { GroupRole } from '#source/domain/group';
import { InvitationDeliveryStatus } from '#source/domain/invitation';

const INVITATION_FAILED = 'invitation-failed';

export function MembersPanel(props: SettingsPartProps): ReactNode {
  const notify = useNotify();
  const action = useViewAction<SettingsView>((view) => {
    if (props.view.isAdmin && !view.isAdmin) {
      notify(copy.roleNowPartner);
    }
    props.onView(view);
  });
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.partners}>
      <ProblemList problems={action.problems()} />
      <DataView
        columns={memberColumns(props.view.isAdmin, {
          isBusy: action.isSaving(),
          remove: async (member) => action.run(async () => removeMember(props.groupId, member.id)),
          setRole: (member, role) => {
            void action.run(async () => changeRole(props.groupId, member.id, role));
          },
        })}
        name="members"
        rowKey={(member) => member.email}
        rows={props.view.details.members}
      />
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.adminRule}
      </Paragraph>
    </Panel>
  );
}

export function EditGroupForm(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const [isOpen, setIsOpen] = useState(false);
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => renameGroup(props.groupId, formRequest(form, groupNameForm)));
  return (
    <FormDialog
      description={copy.editGroupNote}
      doneText={copy.groupRenamed}
      isOpen={isOpen}
      isSaving={action.isSaving()}
      onOpenChange={setIsOpen}
      onSubmit={submit}
      problems={action.problems()}
      route={AdminAction.EDIT}
      submitLabel={copy.save}
      title={copy.editGroup}
      triggerIcon={PenIcon}
      triggerLabel={copy.editGroup}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.SECONDARY}
    >
      <FormFields
        defaultValues={{ name: props.view.details.group.name }}
        form={groupNameForm}
        texts={{ name: { hint: copy.groupNameHint, label: copy.groupNameLabel } }}
      />
    </FormDialog>
  );
}

export function InviteForm(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const [isOpen, setIsOpen] = useState(false);
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => inviteMember(props.groupId, formRequest(form, memberForm)));
  return (
    <FormDialog
      description={inviteDescription(props.view.details.group.name)}
      doneText={copy.invitationSent}
      isOpen={isOpen}
      isSaving={action.isSaving()}
      onOpenChange={setIsOpen}
      onSubmit={submit}
      problems={invitationProblems(action.problems())}
      route={AdminAction.INVITE}
      submitLabel={copy.sendInvitation}
      title={copy.inviteByEmail}
      triggerIcon={MailPlusIcon}
      triggerLabel={copy.inviteByEmail}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.PRIMARY}
    >
      <FormFields
        form={memberForm}
        texts={{
          email: {
            hint: copy.invitationHint,
            label: copy.email,
            placeholder: copy.emailPlaceholder,
          },
        }}
      />
    </FormDialog>
  );
}

function invitationProblems(problems: readonly string[]): string[] {
  return problems.map((problem) => invitationProblem(problem));
}

function invitationProblem(problem: string): string {
  switch (problem) {
    case ApiProblem.FAILED:
      return INVITATION_FAILED;
  }
  return problem;
}

function hasBounced(delivery: InvitationDeliveryStatus): boolean {
  switch (delivery) {
    case InvitationDeliveryStatus.DELIVERED:
    case InvitationDeliveryStatus.UNSENT:
      return false;
    case InvitationDeliveryStatus.FAILED:
      return true;
  }
}

function RoleBadge(props: RoleBadgeProps): ReactNode {
  switch (props.role) {
    case GroupRole.ADMIN:
      return <Badge tone={BadgeTone.ACCENT}>{copy.adminRole}</Badge>;
    case GroupRole.PARTNER:
      return <Badge tone={BadgeTone.OUTLINE}>{copy.partnerRole}</Badge>;
  }
}

export function InvitationsPanel(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const { invitations } = props.view;
  if (invitations.length === 0) {
    return null;
  }
  return (
    <Panel look={PanelStyle.PLAIN} title={pendingInvitationsTitle(invitations.length)}>
      <ProblemList problems={action.problems()} />
      <List look={ListLook.DIVIDED}>
        {invitations.map((invitation) => (
          <ListItem key={invitation.id}>
            {hasBounced(invitation.delivery) ? (
              <Callout icon={AlertIcon} tone={Tone.WARNING}>
                {bouncedInvitationText(invitation.email)}
              </Callout>
            ) : null}
            <Stack
              align={Alignment.CENTER}
              direction={Direction.ROW}
              gap={Space.MEDIUM}
              justify={Justification.BETWEEN}
            >
              <Stack gap={Space.XXSMALL}>
                <Text weight={TextWeight.SEMIBOLD}>{invitation.email}</Text>
                <Text size={TextSize.SMALL} tone={TextTone.FAINT}>
                  {invitationSentText(formatLocalDay(invitation.createdAt))}
                </Text>
              </Stack>
              {props.view.isAdmin ? (
                <RowActions>
                  <Button
                    icon={MailPlusIcon}
                    isDisabled={action.isSaving()}
                    onClick={async () =>
                      action.run(async () => resendInvitation(props.groupId, invitation.id))
                    }
                    size={ButtonSize.SMALL}
                    tone={ButtonTone.SECONDARY}
                  >
                    {copy.resendInvitation}
                  </Button>
                  <AlertDialog
                    isBusy={action.isSaving()}
                    onConfirm={async () =>
                      action.run(async () => cancelInvitation(props.groupId, invitation.id))
                    }
                    text={cancelInvitationText(invitation.email)}
                    title={copy.cancelInvitation}
                    trigger={{ icon: CloseIcon, label: copy.cancelInvitation }}
                  />
                </RowActions>
              ) : null}
            </Stack>
          </ListItem>
        ))}
      </List>
    </Panel>
  );
}

function memberColumns(
  isAdmin: boolean,
  handlers: MemberHandlers,
): readonly DataColumn<GroupMember>[] {
  const columns: DataColumn<GroupMember>[] = [
    { label: copy.partners, value: (member) => <MemberName name={member.displayName} /> },
    { label: copy.email, value: (member) => member.email },
    {
      isCardBadge: true,
      label: copy.role,
      value: (member) => <RoleBadge role={member.role} />,
    },
  ];
  if (isAdmin) {
    columns.push({
      isAction: true,
      label: copy.memberActions,
      value: (member) => <MemberActions handlers={handlers} member={member} />,
    });
  }
  return columns;
}

function MemberActions(props: MemberActionsProps): ReactNode {
  const { handlers, member } = props;
  const isAdmin = member.role === GroupRole.ADMIN;
  return (
    <RowActions>
      <Button
        isDisabled={handlers.isBusy}
        onClick={() => handlers.setRole(member, isAdmin ? GroupRole.PARTNER : GroupRole.ADMIN)}
        size={ButtonSize.SMALL}
        tone={ButtonTone.SECONDARY}
      >
        {isAdmin ? copy.makePartner : copy.makeAdmin}
      </Button>
      <AlertDialog
        isBusy={handlers.isBusy}
        onConfirm={async () => handlers.remove(member)}
        text={removeMemberText(member.displayName)}
        title={copy.removeMember}
        trigger={{ icon: TrashIcon, label: copy.remove }}
      />
    </RowActions>
  );
}

function MemberName(props: MemberNameProps): ReactNode {
  return (
    <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
      <Avatar size={AvatarSize.SMALL} text={initialsOf(props.name)} />
      <Text>{props.name}</Text>
    </Stack>
  );
}

type GroupMember = SettingsView['details']['members'][number];

type MemberNameProps = {
  name: string;
};

type RoleBadgeProps = {
  role: GroupRole;
};

type SettingsPartProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};

type MemberActionsProps = {
  handlers: MemberHandlers;
  member: GroupMember;
};

type MemberHandlers = {
  isBusy: boolean;
  remove: (member: GroupMember) => Promise<boolean>;
  setRole: (member: GroupMember, role: GroupRole) => void;
};
