import type { ReactNode } from 'react';
import { useState } from 'react';
import type { InvitationsView } from '#source/contract/api';
import type { ReceivedInvitation } from '#source/contract/shared';
import { useAccount } from '#source/client/account';
import { acceptInvitation, declineInvitation, loadInvitations } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { CheckIcon, CloseIcon, MailPlusIcon } from '#source/client/design-system/icon';
import {
  Alignment,
  Direction,
  Justification,
  SmallScreenLayout,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { Loaded } from '#source/client/features/common/loaded';
import { formatLocalDay } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { useNavigate } from '#source/client/navigate';
import { membersPath } from '#source/client/paths';
import {
  joinedToastText,
  pendingInvitationsText,
  receivedInvitationText,
} from '#source/client/texts/group-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { JOIN_GROUP_ROUTE } from '#source/contract/app-addresses';

const INVITATIONS_KEY = 'invitations';

export function JoinDialog(): ReactNode {
  return (
    <Dialog
      description={screenCopy.invitation.joinNote}
      route={JOIN_GROUP_ROUTE}
      title={screenCopy.invitation.join}
      triggerIcon={MailPlusIcon}
      triggerLabel={screenCopy.invitation.join}
      triggerLook={ButtonLook.SECONDARY}
      triggerSize={ButtonSize.SMALL}
    >
      {(close) => <ReceivedInvitations onJoined={close} />}
    </Dialog>
  );
}

function ReceivedInvitations(props: ReceivedInvitationsProps): ReactNode {
  const loaded = useLoadedView(loadInvitations, INVITATIONS_KEY);
  return (
    <Loaded fallback={null} loaded={loaded}>
      {(view) => <InvitationList onJoined={props.onJoined} view={view} />}
    </Loaded>
  );
}

function InvitationList(props: InvitationListProps): ReactNode {
  const { answer, busyId, invitations, problems } = useInvitationAnswers(props);
  if (invitations.length === 0) {
    return (
      <>
        <ProblemList problems={problems} />
        <Paragraph tone={Emphasis.SOFT}>{screenCopy.invitation.empty}</Paragraph>
      </>
    );
  }
  return (
    <Stack gap={Space.MEDIUM}>
      <Paragraph tone={Emphasis.SOFT}>{pendingInvitationsText(invitations.length)}</Paragraph>
      <ProblemList problems={problems} />
      <List.Root look={ListLook.BOXED}>
        {invitations.map((invitation) => (
          <List.Item key={invitation.id}>
            <InvitationRow
              invitation={invitation}
              isBusy={busyId === invitation.id}
              onAnswer={(isAccepted) => answer(invitation.id, isAccepted)}
            />
          </List.Item>
        ))}
      </List.Root>
    </Stack>
  );
}

function useInvitationAnswers(props: InvitationListProps): InvitationAnswers {
  const navigate = useNavigate();
  const notify = useNotify();
  const account = useAccount();
  const [invitations, setInvitations] = useState(props.view.invitations);
  const [problems, setProblems] = useState<ReadonlyArray<string>>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const answer = async (invitationId: string, isAccepted: boolean): Promise<void> => {
    setBusyId(invitationId);
    try {
      if (isAccepted) {
        const joined = await acceptInvitation(invitationId);
        notify(joinedToastText(joined.groupName));
        account.reload();
        props.onJoined();
        navigate(membersPath(joined.groupId));
        return;
      }
      const view = await declineInvitation(invitationId);
      setInvitations(view.invitations);
      notify(screenCopy.invitation.declined);
      setProblems([]);
    } catch (error) {
      setProblems(problemsOf(error));
    } finally {
      setBusyId(null);
    }
  };
  return { answer, busyId, invitations, problems };
}

function InvitationRow(props: InvitationRowProps): ReactNode {
  const { invitation } = props;
  return (
    <Stack
      align={Alignment.CENTER}
      direction={Direction.ROW}
      gap={Space.MEDIUM}
      justify={Justification.BETWEEN}
      smallScreenLayout={SmallScreenLayout.COLUMN}
    >
      <Stack gap={Space.XXSMALL}>
        <Text weight={TextWeight.SEMIBOLD}>{invitation.groupName}</Text>
        <Text size={TextSize.SMALL} tone={Emphasis.FAINT}>
          {receivedInvitationText(
            invitation.inviterName,
            invitation.memberCount,
            formatLocalDay(invitation.createdAt),
          )}
        </Text>
      </Stack>
      <Stack direction={Direction.ROW} gap={Space.SMALL}>
        <Button
          disabledReason={props.isBusy ? copy.action.wait : undefined}
          icon={CloseIcon}
          look={ButtonLook.SECONDARY}
          onClick={() => props.onAnswer(false)}
          size={ButtonSize.SMALL}
        >
          {screenCopy.invitation.decline}
        </Button>
        <Button
          icon={CheckIcon}
          isBusy={props.isBusy}
          onClick={() => props.onAnswer(true)}
          size={ButtonSize.SMALL}
        >
          {screenCopy.invitation.accept}
        </Button>
      </Stack>
    </Stack>
  );
}

type InvitationAnswers = {
  answer: (invitationId: string, isAccepted: boolean) => Promise<void>;
  busyId: string | null;
  invitations: ReadonlyArray<ReceivedInvitation>;
  problems: ReadonlyArray<string>;
};

type InvitationListProps = { onJoined: () => void; view: InvitationsView };

type InvitationRowProps = {
  invitation: ReceivedInvitation;
  isBusy: boolean;
  onAnswer: (isAccepted: boolean) => Promise<void>;
};

type ReceivedInvitationsProps = { onJoined: () => void };
