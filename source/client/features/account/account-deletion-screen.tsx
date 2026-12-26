import type { ReactNode } from 'react';
import { useState } from 'react';
import type { AccountDeletionView } from '#source/contract/api';
import { useAccount } from '#source/client/account';
import { deleteAccount, loadAccountDeletion } from '#source/client/api/people';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { ActionGroup } from '#source/client/design-system/action-group';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { AlertIcon, TrashIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { ProblemList } from '#source/client/design-system/problem-list';
import { Tone } from '#source/client/design-system/tone';
import { Paragraph } from '#source/client/design-system/typography';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { useLoadedView } from '#source/client/loaded-view';
import { leaveFor } from '#source/client/navigation';
import { usePageTitle } from '#source/client/page-title';
import { signOutPath } from '#source/client/paths';
import {
  blockingGroupsText,
  deletedPersonText,
  soloGroupsText,
} from '#source/client/texts/group-texts';
import { screenCopy } from '#source/client/texts/screen-copy';

export function AccountDeletionScreen(): ReactNode {
  usePageTitle(copy.account.deleteAccount);
  const loaded = useLoadedView(loadAccountDeletion, 'account-deletion');
  return (
    <>
      <PageHeader title={copy.account.deleteAccount} />
      <LoadedScreen loaded={loaded}>{(view) => <DeletionContent view={view} />}</LoadedScreen>
    </>
  );
}

function DeletionContent(props: DeletionContentProps): ReactNode {
  const account = useAccount();
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [problems, setProblems] = useState<ReadonlyArray<string>>([]);
  const confirm = async (): Promise<boolean> => {
    setIsDeleting(true);
    try {
      await deleteAccount({ keptName: deletedPersonText(account.view?.person.displayName ?? '') });
      leaveFor(signOutPath());
    } catch (error) {
      setProblems(problemsOf(error));
    } finally {
      setIsDeleting(false);
      setIsAsking(false);
    }
    return true;
  };
  return (
    <>
      <DeletionEffect view={props.view} />
      <ProblemList problems={problems} />
      <ActionGroup label={copy.account.deleteAccount}>
        <Button
          icon={TrashIcon}
          look={ButtonLook.DANGER}
          onClick={() => {
            setIsAsking(true);
          }}
        >
          {copy.account.deleteAccount}
        </Button>
      </ActionGroup>
      <AlertDialog
        isBusy={isDeleting}
        isOpen={isAsking}
        onCancel={() => {
          setIsAsking(false);
        }}
        onConfirm={confirm}
        text={screenCopy.accountDeletion.confirm}
        title={copy.account.deleteAccount}
      />
    </>
  );
}

function DeletionEffect(props: DeletionContentProps): ReactNode {
  return (
    <>
      <Paragraph>{screenCopy.accountDeletion.effect}</Paragraph>
      {props.view.blockingGroupNames.length === 0 ? null : (
        <Callout
          icon={AlertIcon}
          title={screenCopy.accountDeletion.blockedTitle}
          tone={Tone.WARNING}
        >
          {blockingGroupsText(props.view.blockingGroupNames)}
        </Callout>
      )}
      {props.view.soloGroupNames.length === 0 ? null : (
        <Paragraph>{soloGroupsText(props.view.soloGroupNames)}</Paragraph>
      )}
    </>
  );
}

type DeletionContentProps = { view: AccountDeletionView };
