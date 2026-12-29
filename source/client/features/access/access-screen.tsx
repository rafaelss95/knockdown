import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { ViewAction } from '#source/client/features/common/view-action';
import type { AccessEmailsView } from '#source/contract/api';
import { allowEmail, blockEmail, loadAccessEmails } from '#source/client/api/access';
import { copy } from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Badge } from '#source/client/design-system/badge';
import { ButtonLook, ButtonSize } from '#source/client/design-system/button';
import { DataView } from '#source/client/design-system/data-view';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { MailPlusIcon, TrashIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { ProblemList } from '#source/client/design-system/problem-list';
import { Tone } from '#source/client/design-system/tone';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatLocalDate } from '#source/client/format';
import { formRequest } from '#source/client/forms';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { blockEmailText } from '#source/client/texts/group-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName } from '#source/contract/app-addresses';
import { memberForm } from '#source/contract/forms';

const AccessEmailFields = lazy(async () => {
  const { AccessEmailFields: shown } =
    await import('#source/client/features/access/access-email-fields');
  return { default: shown };
});

export function AccessScreen(): ReactNode {
  usePageTitle(copy.access.title);
  const loaded = useLoadedView(loadAccessEmails, 'access');
  const handleView = loaded.show;
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => <AccessContent onView={handleView} view={view} />}
    </LoadedScreen>
  );
}

function AccessContent(props: AccessPartProps): ReactNode {
  const action = useViewAction<AccessEmailsView>(props.onView);
  return (
    <>
      <PageHeader
        actions={<AllowForm onView={props.onView} view={props.view} />}
        subtitle={screenCopy.accessEmail.note}
        title={copy.access.title}
      />
      <ProblemList problems={action.problems()} />
      <DataView
        columns={emailColumns(action)}
        name="access"
        rowKey={(entry) => entry.email}
        rows={props.view.emails}
      />
    </>
  );
}

function AllowForm(props: AccessPartProps): ReactNode {
  const action = useViewAction<AccessEmailsView>(props.onView);
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() => allowEmail(formRequest(form, memberForm)));
  return (
    <FormDialog
      description={screenCopy.accessEmail.allowNote}
      doneText={screenCopy.accessEmail.allowed}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      route={DialogName.ALLOW_EMAIL}
      title={screenCopy.accessEmail.allow}
      triggerIcon={MailPlusIcon}
      triggerLabel={screenCopy.accessEmail.allow}
      triggerLook={ButtonLook.PRIMARY}
      triggerSize={ButtonSize.SMALL}
    >
      <AccessEmailFields />
    </FormDialog>
  );
}

function emailColumns(
  action: ViewAction<AccessEmailsView>,
): ReadonlyArray<DataColumn<AllowedEmail>> {
  return [
    { label: copy.account.email, value: (entry) => entry.email },
    {
      label: screenCopy.accessEmail.addedAt,
      value: (entry) =>
        entry.addedAt == null ? copy.common.emptyCell : formatLocalDate(entry.addedAt),
    },
    {
      label: screenCopy.accessEmail.addedBy,
      value: (entry) => entry.addedByName ?? copy.common.emptyCell,
    },
    {
      isAction: true,
      label: screenCopy.accessEmail.actions,
      value: (entry) => <EmailAction action={action} entry={entry} />,
    },
  ];
}

function EmailAction({ action, entry }: EmailActionProps): ReactNode {
  if (entry.isAdministrator) {
    return <Badge tone={Tone.ACCENT}>{screenCopy.accessEmail.administrator}</Badge>;
  }
  return (
    <AlertDialog
      isBusy={action.isSaving()}
      onConfirm={() => action.run(() => blockEmail({ email: entry.email }))}
      text={blockEmailText(entry.email)}
      title={screenCopy.accessEmail.block}
      trigger={{ icon: TrashIcon, label: copy.action.remove }}
    />
  );
}

type AccessPartProps = { onView: (view: AccessEmailsView) => void; view: AccessEmailsView };

type AllowedEmail = AccessEmailsView['emails'][number];

type EmailActionProps = { action: ViewAction<AccessEmailsView>; entry: AllowedEmail };
