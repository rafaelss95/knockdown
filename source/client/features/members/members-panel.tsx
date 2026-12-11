import type { ReactNode } from 'react';
import { useId } from 'react';
import type { DataColumn } from '#source/client/design-system/data-table.tsx';
import type { SettingsView } from '#source/contract/api.ts';
import { initialsOf } from '#source/client/account.ts';
import { addMember } from '#source/client/api/groups.ts';
import { copy } from '#source/client/copy.ts';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { DataTable } from '#source/client/design-system/data-table.tsx';
import { EmailField } from '#source/client/design-system/fields/email-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { useViewAction } from '#source/client/design-system/view-action.ts';
import { formText } from '#source/client/forms.ts';

export function MembersPanel(props: MembersPanelProps): ReactNode {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="panel">
      <h2 id={titleId}>{copy.partners}</h2>
      <DataTable
        columns={memberColumns(props.members[0]?.email ?? null)}
        name="members"
        rowKey={(member) => member.email}
        rows={props.members}
      />
      <p className="panel-note">
        {copy.adminRule} · {copy.exampleShort}
      </p>
    </section>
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

function memberColumns(adminEmail: string | null): readonly DataColumn<GroupMember>[] {
  return [
    { label: copy.partners, value: (member) => <MemberName name={member.displayName} /> },
    { label: copy.email, value: (member) => member.email },
    {
      isCardBadge: true,
      label: copy.role,
      value: (member) =>
        member.email === adminEmail ? (
          <span className="badge" data-example="true" data-tone="admin">
            {copy.adminRole}
          </span>
        ) : (
          <span className="badge" data-example="true" data-tone="role">
            {copy.partnerRole}
          </span>
        ),
    },
  ];
}

function MemberName(props: MemberNameProps): ReactNode {
  return (
    <span className="member-cell">
      <span className="person-mark">{initialsOf(props.name)}</span>
      {props.name}
    </span>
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
  members: readonly GroupMember[];
};
