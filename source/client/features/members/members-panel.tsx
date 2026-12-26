import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { ViewAction } from '#source/client/features/common/view-action';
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
import { copy } from '#source/client/copy';
import { RowActions } from '#source/client/design-system/action-group';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { Badge, BadgeLook } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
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
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { FormFields } from '#source/client/features/common/form-fields';
import { useViewAction } from '#source/client/features/common/view-action';
import { AdminAction } from '#source/client/features/members/admin-action';
import { formatLocalDay } from '#source/client/format';
import { formRequest } from '#source/client/forms';
import {
  bouncedInvitationText,
  cancelInvitationText,
  invitationSentText,
  inviteDescription,
  pendingInvitationsTitle,
  removeMemberText,
} from '#source/client/texts/group-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { ApiProblem } from '#source/contract/api-problem';
import { groupNameForm, memberForm } from '#source/contract/forms';
import { GroupRole } from '#source/domain/group';
import { InvitationDeliveryStatus } from '#source/domain/invitation';

const INVITATION_FAILED = 'invitation-failed';
const invitationProblemTexts = new Map<string, string>([[ApiProblem.FAILED, INVITATION_FAILED]]);

export function MembersPanel(props: SettingsPartProps): ReactNode {
  const notify = useNotify();
  const action = useViewAction<SettingsView>((view) => {
    if (props.view.isAdmin && !view.isAdmin) {
      notify(screenCopy.member.roleNowPartner);
    }
    props.onView(view);
  });
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.member.partners}>
      <ProblemList problems={action.problems()} />
      <DataView
        columns={memberColumns(props.view.isAdmin, {
          isBusy: action.isSaving(),
          remove: (member) => action.run(() => removeMember(props.groupId, member.id)),
          setRole: (member, role) => {
            action.run(() => changeRole(props.groupId, member.id, role)).catch(reportError);
          },
        })}
        name="members"
        rowKey={(member) => member.email}
        rows={props.view.details.members}
      />
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {copy.group.adminRule}
      </Paragraph>
    </Panel>
  );
}

export function EditGroupForm(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>(props.onView);
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() => renameGroup(props.groupId, formRequest(form, groupNameForm)));
  return (
    <FormDialog
      description={copy.group.editNote}
      doneText={copy.group.renamed}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      route={AdminAction.EDIT}
      title={copy.group.edit}
      triggerIcon={PenIcon}
      triggerLabel={copy.group.edit}
      triggerLook={ButtonLook.SECONDARY}
      triggerSize={ButtonSize.SMALL}
    >
      <FormFields
        defaultValues={{ name: props.view.details.group.name }}
        form={groupNameForm}
        texts={{ name: { hint: copy.group.nameHint, label: copy.group.nameLabel } }}
      />
    </FormDialog>
  );
}

export function InviteForm(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>(props.onView);
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() => inviteMember(props.groupId, formRequest(form, memberForm)));
  return (
    <FormDialog
      description={inviteDescription(props.view.details.group.name)}
      doneText={screenCopy.invitation.sent}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={invitationProblems(action.problems())}
      route={AdminAction.INVITE}
      submitLabel={screenCopy.invitation.send}
      title={screenCopy.invitation.byEmail}
      triggerIcon={MailPlusIcon}
      triggerLabel={screenCopy.invitation.byEmail}
      triggerLook={ButtonLook.PRIMARY}
      triggerSize={ButtonSize.SMALL}
    >
      <FormFields
        form={memberForm}
        texts={{
          email: {
            hint: screenCopy.invitation.hint,
            label: copy.account.email,
            placeholder: copy.account.emailPlaceholder,
          },
        }}
      />
    </FormDialog>
  );
}

function invitationProblems(problems: ReadonlyArray<string>): string[] {
  return problems.map((problem) => invitationProblem(problem));
}

function invitationProblem(problem: string): string {
  return invitationProblemTexts.get(problem) ?? problem;
}

function hasBounced(delivery: InvitationDeliveryStatus): boolean {
  switch (delivery) {
    case InvitationDeliveryStatus.DELIVERED:
      return false;
    case InvitationDeliveryStatus.FAILED:
      return true;
    case InvitationDeliveryStatus.UNSENT:
      return false;
  }
}

function RoleBadge(props: RoleBadgeProps): ReactNode {
  switch (props.role) {
    case GroupRole.ADMIN:
      return <Badge tone={Tone.ACCENT}>{screenCopy.member.adminRole}</Badge>;
    case GroupRole.PARTNER:
      return <Badge look={BadgeLook.OUTLINE}>{screenCopy.member.partnerRole}</Badge>;
  }
}

export function InvitationsPanel(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>(props.onView);
  const { invitations } = props.view;
  if (invitations.length === 0) {
    return null;
  }
  return (
    <Panel look={PanelLook.PLAIN} title={pendingInvitationsTitle(invitations.length)}>
      <ProblemList problems={action.problems()} />
      <List.Root look={ListLook.DIVIDED}>
        {invitations.map((invitation) => (
          <InvitationItem
            action={action}
            groupId={props.groupId}
            invitation={invitation}
            isAdmin={props.view.isAdmin}
            key={invitation.id}
          />
        ))}
      </List.Root>
    </Panel>
  );
}

function memberColumns(
  isAdmin: boolean,
  handlers: MemberHandlers,
): ReadonlyArray<DataColumn<GroupMember>> {
  const columns: DataColumn<GroupMember>[] = [
    {
      label: screenCopy.member.partners,
      value: (member) => <MemberName name={member.displayName} />,
    },
    { label: copy.account.email, value: (member) => member.email },
    {
      isCardBadge: true,
      label: screenCopy.member.role,
      value: (member) => <RoleBadge role={member.role} />,
    },
  ];
  if (isAdmin) {
    columns.push({
      isAction: true,
      label: screenCopy.member.actions,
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
        disabledReason={handlers.isBusy ? copy.action.wait : undefined}
        look={ButtonLook.SECONDARY}
        onClick={() => {
          handlers.setRole(member, isAdmin ? GroupRole.PARTNER : GroupRole.ADMIN);
        }}
        size={ButtonSize.SMALL}
      >
        {isAdmin ? screenCopy.member.makePartner : screenCopy.member.makeAdmin}
      </Button>
      <AlertDialog
        isBusy={handlers.isBusy}
        onConfirm={() => handlers.remove(member)}
        text={removeMemberText(member.displayName)}
        title={screenCopy.member.remove}
        trigger={{ icon: TrashIcon, label: copy.action.remove }}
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

function InvitationItem(props: InvitationItemProps): ReactNode {
  const { action, groupId, invitation, isAdmin } = props;
  return (
    <List.Item>
      {hasBounced(invitation.delivery) ? (
        <Callout icon={AlertIcon} tone={Tone.WARNING}>
          {bouncedInvitationText(invitation.email)}
        </Callout>
      ) : null}
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.MEDIUM}
        isWrapped
        justify={Justification.BETWEEN}
      >
        <Stack gap={Space.XXSMALL}>
          <Text weight={TextWeight.SEMIBOLD}>{invitation.email}</Text>
          <Text size={TextSize.SMALL} tone={Emphasis.FAINT}>
            {invitationSentText(formatLocalDay(invitation.createdAt))}
          </Text>
        </Stack>
        {isAdmin ? (
          <InvitationActions action={action} groupId={groupId} invitation={invitation} />
        ) : null}
      </Stack>
    </List.Item>
  );
}

function InvitationActions({ action, groupId, invitation }: InvitationActionsProps): ReactNode {
  return (
    <RowActions>
      <Button
        disabledReason={action.isSaving() ? copy.action.wait : undefined}
        icon={MailPlusIcon}
        look={ButtonLook.SECONDARY}
        onClick={() => action.run(() => resendInvitation(groupId, invitation.id))}
        size={ButtonSize.SMALL}
      >
        {screenCopy.invitation.resend}
      </Button>
      <AlertDialog
        isBusy={action.isSaving()}
        onConfirm={() => action.run(() => cancelInvitation(groupId, invitation.id))}
        text={cancelInvitationText(invitation.email)}
        title={screenCopy.invitation.cancel}
        trigger={{ icon: CloseIcon, label: screenCopy.invitation.cancel }}
      />
    </RowActions>
  );
}

type GroupMember = SettingsView['details']['members'][number];

type MemberNameProps = { name: string };

type RoleBadgeProps = { role: GroupRole };

export type SettingsPartProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};

type MemberActionsProps = { handlers: MemberHandlers; member: GroupMember };

type MemberHandlers = {
  isBusy: boolean;
  remove: (member: GroupMember) => Promise<boolean>;
  setRole: (member: GroupMember, role: GroupRole) => void;
};

type InvitationActionsProps = {
  action: ViewAction<SettingsView>;
  groupId: string;
  invitation: SettingsView['invitations'][number];
};

type InvitationItemProps = {
  action: ViewAction<SettingsView>;
  groupId: string;
  invitation: SettingsView['invitations'][number];
  isAdmin: boolean;
};
