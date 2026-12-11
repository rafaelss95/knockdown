import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view.tsx';
import type { SettingsView } from '#source/contract/api.ts';
import { initialsOf } from '#source/client/account.ts';
import { addMember, renameGroup } from '#source/client/api/groups.ts';
import { copy } from '#source/client/copy.ts';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar.tsx';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { DataView } from '#source/client/design-system/data-view.tsx';
import { EmailField } from '#source/client/design-system/fields/email-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Paragraph, Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formText } from '#source/client/forms.ts';

export function MembersPanel(props: MembersPanelProps): ReactNode {
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.partners}>
      <DataView
        columns={memberColumns(props.adminId)}
        name="members"
        rowKey={(member) => member.email}
        rows={props.members}
      />
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.adminRule} · {copy.exampleShort}
      </Paragraph>
    </Panel>
  );
}

export function EditGroupForm(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => renameGroup(props.groupId, formText(form, 'name')));
  return (
    <FormDialog
      description={copy.editGroupNote}
      doneText={copy.groupRenamed}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      submitLabel={copy.save}
      title={copy.editGroup}
      triggerIcon={IconKind.PEN}
      triggerLabel={copy.editGroup}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.SECONDARY}
    >
      <TextField
        defaultValue={props.view.details.group.name}
        isRequired
        label={copy.groupNameLabel}
        name="name"
      />
    </FormDialog>
  );
}

export function InviteForm(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => addMember(props.groupId, { email: formText(form, 'email') }));
  return (
    <FormDialog
      doneText={copy.memberAdded}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      submitLabel={copy.save}
      title={copy.inviteByEmail}
      triggerIcon={IconKind.MAIL_PLUS}
      triggerLabel={copy.inviteByEmail}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.PRIMARY}
    >
      <EmailField isRequired label={copy.email} name="email" />
    </FormDialog>
  );
}

function memberColumns(adminId: string): readonly DataColumn<GroupMember>[] {
  return [
    { label: copy.partners, value: (member) => <MemberName name={member.displayName} /> },
    { label: copy.email, value: (member) => member.email },
    {
      isCardBadge: true,
      label: copy.role,
      value: (member) =>
        member.id === adminId ? (
          <Badge tone={BadgeTone.ACCENT}>{copy.adminRole}</Badge>
        ) : (
          <Badge tone={BadgeTone.OUTLINE}>{copy.partnerRole}</Badge>
        ),
    },
  ];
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

type SettingsPartProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};

type MembersPanelProps = {
  adminId: string;
  members: readonly GroupMember[];
};
